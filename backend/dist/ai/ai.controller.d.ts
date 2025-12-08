import { AiService } from './ai.service';
import { GenerateFlashcardsDto, UpdateFlashcardsDto } from './dto/ai.dto';
export declare class AiController {
    private readonly aiService;
    constructor(aiService: AiService);
    generateFlashcards(req: any, body: GenerateFlashcardsDto): Promise<import("./ai.service").GenerateFlashcardsResponse>;
    updateFlashcards(req: any, body: UpdateFlashcardsDto): Promise<any>;
}
