import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class ChatMessageDto {
  @ApiProperty()
  @IsString()
  role: string;

  @ApiProperty()
  @IsString()
  content: string;
}

export class GenerateFlashcardsDto {
  @ApiProperty({ description: 'The prompt to generate flashcards from' })
  @IsString()
  prompt: string;

  @ApiPropertyOptional({ description: 'Model ID to use (paid users only)' })
  @IsOptional()
  @IsString()
  model_id?: string;

  @ApiPropertyOptional({ description: 'Custom system prompt' })
  @IsOptional()
  @IsString()
  system_prompt?: string;

  @ApiPropertyOptional({ description: 'Chat history for context' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  chat_history?: ChatMessageDto[];
}

export class UpdateFlashcardsDto {
  @ApiProperty({ description: 'The update instruction' })
  @IsString()
  prompt: string;

  @ApiPropertyOptional({ description: 'Model ID to use' })
  @IsOptional()
  @IsString()
  model_id?: string;

  @ApiProperty({ description: 'Current flashcard context' })
  context: any;
}
