import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GenerateFlashcardsDto, UpdateFlashcardsDto } from './dto/ai.dto';

@ApiTags('ai')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-flashcards')
  @ApiOperation({ summary: 'Generate flashcards from a prompt' })
  @ApiResponse({ status: 200, description: 'Flashcards generated successfully' })
  @ApiResponse({ status: 402, description: 'Credits exhausted' })
  async generateFlashcards(
    @Request() req: any,
    @Body() body: GenerateFlashcardsDto,
  ) {
    return this.aiService.generateFlashcards(req.user.id, body);
  }

  @Post('update-flashcards')
  @ApiOperation({ summary: 'Update existing flashcards with AI' })
  @ApiResponse({ status: 200, description: 'Flashcards updated successfully' })
  @ApiResponse({ status: 402, description: 'Credits exhausted' })
  async updateFlashcards(
    @Request() req: any,
    @Body() body: UpdateFlashcardsDto,
  ) {
    return this.aiService.updateFlashcards(req.user.id, body);
  }
}
