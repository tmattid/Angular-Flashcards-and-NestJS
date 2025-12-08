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
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateFlashcardsDto = exports.GenerateFlashcardsDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
class ChatMessageDto {
}
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ChatMessageDto.prototype, "role", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ChatMessageDto.prototype, "content", void 0);
class GenerateFlashcardsDto {
}
exports.GenerateFlashcardsDto = GenerateFlashcardsDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'The prompt to generate flashcards from' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GenerateFlashcardsDto.prototype, "prompt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Model ID to use (paid users only)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GenerateFlashcardsDto.prototype, "model_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Custom system prompt' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GenerateFlashcardsDto.prototype, "system_prompt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Chat history for context' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ChatMessageDto),
    __metadata("design:type", Array)
], GenerateFlashcardsDto.prototype, "chat_history", void 0);
class UpdateFlashcardsDto {
}
exports.UpdateFlashcardsDto = UpdateFlashcardsDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'The update instruction' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFlashcardsDto.prototype, "prompt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Model ID to use' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFlashcardsDto.prototype, "model_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current flashcard context' }),
    __metadata("design:type", Object)
], UpdateFlashcardsDto.prototype, "context", void 0);
//# sourceMappingURL=ai.dto.js.map