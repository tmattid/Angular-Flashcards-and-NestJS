import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { UserTier } from '../users/entities/user.entity';

export interface GenerateFlashcardsRequest {
  prompt: string;
  model_id?: string;
  system_prompt?: string;
  chat_history?: Array<{ role: string; content: string }>;
}

export interface FlashcardResponse {
  front: string;
  back: string;
}

export interface GenerateFlashcardsResponse {
  message: string;
  cards?: FlashcardResponse[];
  error?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cost?: number;
  };
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly defaultApiKey: string;
  private readonly freeModel: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    this.defaultApiKey = this.configService.get<string>('OPENROUTER_DEFAULT_KEY') || '';
    this.freeModel = this.configService.get<string>('FREE_MODEL') || 'google/gemini-2.0-flash-exp:free';
  }

  async generateFlashcards(
    userId: string,
    request: GenerateFlashcardsRequest,
  ): Promise<GenerateFlashcardsResponse> {
    // Check if user can make a request
    const canMake = await this.usersService.canMakeRequest(userId);
    if (!canMake.allowed) {
      throw new HttpException(
        {
          error: 'CREDITS_EXHAUSTED',
          message: canMake.reason,
          tier: canMake.tier,
        },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    // Determine which API key and model to use
    let apiKey: string;
    let model: string;

    if (canMake.tier === UserTier.PAID) {
      // Paid user - use their personal API key
      const userApiKey = await this.usersService.getUserApiKey(userId);
      if (!userApiKey) {
        throw new HttpException(
          'User API key not found',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
      apiKey = userApiKey.encryptedApiKey; // In production, decrypt this
      model = request.model_id || 'google/gemini-2.5-flash-lite-preview-06-17';
    } else {
      // Free user - use default key with free model only
      apiKey = this.defaultApiKey;
      model = this.freeModel; // Force free model for free users

      // Increment free usage counter
      const incremented = await this.usersService.incrementFreeUsage(userId);
      if (!incremented) {
        throw new HttpException(
          {
            error: 'FREE_LIMIT_REACHED',
            message: 'Daily free limit reached. Please upgrade to continue.',
          },
          HttpStatus.PAYMENT_REQUIRED,
        );
      }
    }

    // Build the messages array
    const messages = [
      {
        role: 'system',
        content: request.system_prompt || `You are a helpful AI assistant focused on education.
First, respond conversationally to the user's message.
Then, create educational flashcards based on the topic.
Return your response as JSON with this structure:
{
  "message": "Your conversational response here",
  "cards": [
    {"front": "Question/prompt", "back": "Answer/explanation"},
    ...
  ]
}`,
      },
      ...(request.chat_history || []),
      { role: 'user', content: request.prompt },
    ];

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': this.configService.get('FRONTEND_URL') || 'http://localhost:4200',
          'X-Title': 'Flashcards App',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 4000,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`OpenRouter API error: ${errorText}`);

        // Check for credit exhaustion (402)
        if (response.status === 402) {
          throw new HttpException(
            {
              error: 'CREDITS_EXHAUSTED',
              message: 'API credits exhausted. Please purchase more credits.',
            },
            HttpStatus.PAYMENT_REQUIRED,
          );
        }

        throw new HttpException(
          `AI request failed: ${errorText}`,
          HttpStatus.BAD_GATEWAY,
        );
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      // Parse the JSON response
      let parsed: GenerateFlashcardsResponse;
      try {
        parsed = JSON.parse(content);
      } catch {
        // If parsing fails, treat the whole content as a message
        parsed = { message: content, cards: [] };
      }

      // Add usage info
      if (data.usage) {
        parsed.usage = {
          prompt_tokens: data.usage.prompt_tokens,
          completion_tokens: data.usage.completion_tokens,
          total_tokens: data.usage.total_tokens,
        };
      }

      return parsed;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`AI generation error: ${error}`);
      throw new HttpException(
        'Failed to generate response',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async updateFlashcards(
    userId: string,
    request: { prompt: string; model_id?: string; context: any },
  ): Promise<any> {
    // Similar logic to generateFlashcards but for updates
    const canMake = await this.usersService.canMakeRequest(userId);
    if (!canMake.allowed) {
      throw new HttpException(
        {
          error: 'CREDITS_EXHAUSTED',
          message: canMake.reason,
        },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    // ... implementation similar to generateFlashcards
    // For now, delegate to generateFlashcards with modified prompt
    return this.generateFlashcards(userId, {
      prompt: `Update request: ${request.prompt}\n\nContext: ${JSON.stringify(request.context)}`,
      model_id: request.model_id,
    });
  }
}
