import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@Request() req: any) {
    const user = await this.usersService.findById(req.user.id);
    return {
      id: user?.id,
      email: user?.email,
      firstName: user?.firstName,
      lastName: user?.lastName,
      profilePicture: user?.profilePicture,
      tier: user?.tier,
      hasApiKey: !!user?.apiKey,
      creditLimit: user?.apiKey?.creditLimit || 0,
      usedCredits: user?.apiKey?.usedCredits || 0,
      freeRequestsUsedToday: user?.freeRequestsUsedToday || 0,
    };
  }

  @Get('usage')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current usage stats' })
  async getUsage(@Request() req: any) {
    const user = await this.usersService.findById(req.user.id);
    if (!user) {
      return { error: 'User not found' };
    }

    // Sync usage from OpenRouter if user has API key
    if (user.apiKey) {
      await this.usersService.syncUsageFromOpenRouter(req.user.id);
    }

    const canMake = await this.usersService.canMakeRequest(req.user.id);

    return {
      tier: user.tier,
      canMakeRequest: canMake.allowed,
      reason: canMake.reason,
      // Free tier stats
      freeRequestsUsedToday: user.freeRequestsUsedToday,
      freeRequestsLimit: parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10),
      // Paid tier stats
      creditLimit: user.apiKey?.creditLimit || 0,
      usedCredits: user.apiKey?.usedCredits || 0,
      remainingCredits: user.apiKey
        ? Number(user.apiKey.creditLimit) - Number(user.apiKey.usedCredits)
        : 0,
    };
  }
}
