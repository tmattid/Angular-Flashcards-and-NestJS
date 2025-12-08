"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const users_service_1 = require("../users/users.service");
const user_entity_1 = require("../users/entities/user.entity");
let AiService = AiService_1 = class AiService {
    constructor(configService, usersService) {
        this.configService = configService;
        this.usersService = usersService;
        this.logger = new common_1.Logger(AiService_1.name);
        this.defaultApiKey = this.configService.get('OPENROUTER_DEFAULT_KEY') || '';
        this.freeModel = this.configService.get('FREE_MODEL') || 'google/gemini-2.0-flash-exp:free';
    }
    async generateFlashcards(userId, request) {
        const canMake = await this.usersService.canMakeRequest(userId);
        if (!canMake.allowed) {
            throw new common_1.HttpException({
                error: 'CREDITS_EXHAUSTED',
                message: canMake.reason,
                tier: canMake.tier,
            }, common_1.HttpStatus.PAYMENT_REQUIRED);
        }
        let apiKey;
        let model;
        if (canMake.tier === user_entity_1.UserTier.PAID) {
            const userApiKey = await this.usersService.getUserApiKey(userId);
            if (!userApiKey) {
                throw new common_1.HttpException('User API key not found', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
            }
            apiKey = userApiKey.encryptedApiKey;
            model = request.model_id || 'google/gemini-2.5-flash-lite-preview-06-17';
        }
        else {
            apiKey = this.defaultApiKey;
            model = this.freeModel;
            const incremented = await this.usersService.incrementFreeUsage(userId);
            if (!incremented) {
                throw new common_1.HttpException({
                    error: 'FREE_LIMIT_REACHED',
                    message: 'Daily free limit reached. Please upgrade to continue.',
                }, common_1.HttpStatus.PAYMENT_REQUIRED);
            }
        }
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
                if (response.status === 402) {
                    throw new common_1.HttpException({
                        error: 'CREDITS_EXHAUSTED',
                        message: 'API credits exhausted. Please purchase more credits.',
                    }, common_1.HttpStatus.PAYMENT_REQUIRED);
                }
                throw new common_1.HttpException(`AI request failed: ${errorText}`, common_1.HttpStatus.BAD_GATEWAY);
            }
            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;
            let parsed;
            try {
                parsed = JSON.parse(content);
            }
            catch {
                parsed = { message: content, cards: [] };
            }
            if (data.usage) {
                parsed.usage = {
                    prompt_tokens: data.usage.prompt_tokens,
                    completion_tokens: data.usage.completion_tokens,
                    total_tokens: data.usage.total_tokens,
                };
            }
            return parsed;
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            this.logger.error(`AI generation error: ${error}`);
            throw new common_1.HttpException('Failed to generate response', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async updateFlashcards(userId, request) {
        const canMake = await this.usersService.canMakeRequest(userId);
        if (!canMake.allowed) {
            throw new common_1.HttpException({
                error: 'CREDITS_EXHAUSTED',
                message: canMake.reason,
            }, common_1.HttpStatus.PAYMENT_REQUIRED);
        }
        return this.generateFlashcards(userId, {
            prompt: `Update request: ${request.prompt}\n\nContext: ${JSON.stringify(request.context)}`,
            model_id: request.model_id,
        });
    }
};
exports.AiService = AiService;
exports.AiService = AiService = AiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        users_service_1.UsersService])
], AiService);
//# sourceMappingURL=ai.service.js.map