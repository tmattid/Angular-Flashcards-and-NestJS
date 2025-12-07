import { Controller, Post, Get, Body, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class PurchaseCreditsDto {
  @ApiProperty({ description: 'Amount in USD to add as credits', example: 5.0 })
  @IsNumber()
  @Min(1)
  amount: number;
}

class SimulatePaymentDto {
  @ApiProperty({ description: 'Amount paid', example: 5.0 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ description: 'Payment method (for simulation)', example: 'card' })
  paymentMethod: string;
}

@ApiTags('credits')
@Controller('credits')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CreditsController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Get current credit balance and usage' })
  async getCredits(@Request() req: any) {
    const user = await this.usersService.findById(req.user.id);
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    // Sync usage from OpenRouter
    if (user.apiKey) {
      await this.usersService.syncUsageFromOpenRouter(req.user.id);
    }

    return {
      tier: user.tier,
      // Free tier info
      freeRequestsUsedToday: user.freeRequestsUsedToday,
      freeRequestsLimit: parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10),
      // Paid tier info
      creditLimit: user.apiKey?.creditLimit || 0,
      usedCredits: user.apiKey?.usedCredits || 0,
      remainingCredits: user.apiKey
        ? Math.max(0, Number(user.apiKey.creditLimit) - Number(user.apiKey.usedCredits))
        : 0,
      hasApiKey: !!user.apiKey,
    };
  }

  @Post('purchase')
  @ApiOperation({ summary: 'Purchase credits (creates/updates API key)' })
  @ApiResponse({ status: 200, description: 'Credits purchased successfully' })
  async purchaseCredits(
    @Request() req: any,
    @Body() body: PurchaseCreditsDto,
  ) {
    // In production, this would integrate with Stripe/PayPal
    // For now, this is a direct credit addition
    const user = await this.usersService.findById(req.user.id);
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    // Calculate new credit limit
    const currentLimit = user.apiKey?.creditLimit || 0;
    const newLimit = Number(currentLimit) + body.amount;

    // Create or update API key with new credit limit
    const apiKey = await this.usersService.createApiKeyForUser(req.user.id, newLimit);

    return {
      success: true,
      message: `Added $${body.amount.toFixed(2)} credits to your account`,
      newCreditLimit: apiKey.creditLimit,
      tier: 'paid',
    };
  }

  @Post('simulate-payment')
  @ApiOperation({ summary: 'Simulate a payment (for testing)' })
  async simulatePayment(
    @Request() req: any,
    @Body() body: SimulatePaymentDto,
  ) {
    // This endpoint simulates what would happen after a successful Stripe payment
    // In production, this would be a webhook handler

    const user = await this.usersService.findById(req.user.id);
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    const currentLimit = user.apiKey?.creditLimit || 0;
    const newLimit = Number(currentLimit) + body.amount;

    const apiKey = await this.usersService.createApiKeyForUser(req.user.id, newLimit);

    return {
      success: true,
      paymentId: `sim_${Date.now()}`,
      amount: body.amount,
      newBalance: {
        creditLimit: apiKey.creditLimit,
        usedCredits: apiKey.usedCredits,
        remaining: Number(apiKey.creditLimit) - Number(apiKey.usedCredits),
      },
    };
  }

  @Get('pricing')
  @ApiOperation({ summary: 'Get pricing information for models' })
  async getPricing() {
    // Return pricing info so frontend can show cost estimates
    return {
      currency: 'USD',
      models: [
        {
          id: 'google/gemini-2.0-flash-exp:free',
          name: 'Gemini 2.0 Flash (Free)',
          inputCostPer1M: 0,
          outputCostPer1M: 0,
          tier: 'free',
        },
        {
          id: 'google/gemini-2.5-flash-lite-preview-06-17',
          name: 'Gemini 2.5 Flash Lite',
          inputCostPer1M: 0.075,
          outputCostPer1M: 0.30,
          tier: 'paid',
        },
        {
          id: 'openai/gpt-4o-mini',
          name: 'GPT-4o Mini',
          inputCostPer1M: 0.15,
          outputCostPer1M: 0.60,
          tier: 'paid',
        },
        {
          id: 'openai/gpt-4o',
          name: 'GPT-4o',
          inputCostPer1M: 2.50,
          outputCostPer1M: 10.00,
          tier: 'paid',
        },
        {
          id: 'anthropic/claude-3.5-sonnet',
          name: 'Claude 3.5 Sonnet',
          inputCostPer1M: 3.00,
          outputCostPer1M: 15.00,
          tier: 'paid',
        },
      ],
      packages: [
        { amount: 5, description: 'Starter - $5', popular: false },
        { amount: 10, description: 'Standard - $10', popular: true },
        { amount: 25, description: 'Pro - $25', popular: false },
        { amount: 50, description: 'Power User - $50', popular: false },
      ],
    };
  }
}
