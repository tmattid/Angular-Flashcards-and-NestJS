import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
export interface GenerateFlashcardsRequest {
    prompt: string;
    model_id?: string;
    system_prompt?: string;
    chat_history?: Array<{
        role: string;
        content: string;
    }>;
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
export declare class AiService {
    private readonly configService;
    private readonly usersService;
    private readonly logger;
    private readonly defaultApiKey;
    private readonly freeModel;
    constructor(configService: ConfigService, usersService: UsersService);
    generateFlashcards(userId: string, request: GenerateFlashcardsRequest): Promise<GenerateFlashcardsResponse>;
    updateFlashcards(userId: string, request: {
        prompt: string;
        model_id?: string;
        context: any;
    }): Promise<any>;
}
