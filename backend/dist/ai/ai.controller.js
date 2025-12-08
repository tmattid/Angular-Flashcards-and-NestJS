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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const ai_service_1 = require("./ai.service");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const ai_dto_1 = require("./dto/ai.dto");
let AiController = class AiController {
    constructor(aiService) {
        this.aiService = aiService;
    }
    async generateFlashcards(req, body) {
        return this.aiService.generateFlashcards(req.user.id, body);
    }
    async updateFlashcards(req, body) {
        return this.aiService.updateFlashcards(req.user.id, body);
    }
};
exports.AiController = AiController;
__decorate([
    (0, common_1.Post)('generate-flashcards'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate flashcards from a prompt' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Flashcards generated successfully' }),
    (0, swagger_1.ApiResponse)({ status: 402, description: 'Credits exhausted' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, ai_dto_1.GenerateFlashcardsDto]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "generateFlashcards", null);
__decorate([
    (0, common_1.Post)('update-flashcards'),
    (0, swagger_1.ApiOperation)({ summary: 'Update existing flashcards with AI' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Flashcards updated successfully' }),
    (0, swagger_1.ApiResponse)({ status: 402, description: 'Credits exhausted' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, ai_dto_1.UpdateFlashcardsDto]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "updateFlashcards", null);
exports.AiController = AiController = __decorate([
    (0, swagger_1.ApiTags)('ai'),
    (0, common_1.Controller)('ai'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [ai_service_1.AiService])
], AiController);
//# sourceMappingURL=ai.controller.js.map