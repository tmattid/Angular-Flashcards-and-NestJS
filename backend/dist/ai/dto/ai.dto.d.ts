declare class ChatMessageDto {
    role: string;
    content: string;
}
export declare class GenerateFlashcardsDto {
    prompt: string;
    model_id?: string;
    system_prompt?: string;
    chat_history?: ChatMessageDto[];
}
export declare class UpdateFlashcardsDto {
    prompt: string;
    model_id?: string;
    context: any;
}
export {};
