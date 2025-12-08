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
exports.CreditsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const users_service_1 = require("./users.service");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const class_validator_1 = require("class-validator");
const swagger_2 = require("@nestjs/swagger");
class PurchaseCreditsDto {
}
__decorate([
    (0, swagger_2.ApiProperty)({ description: 'Amount in USD to add as credits', example: 5.0 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], PurchaseCreditsDto.prototype, "amount", void 0);
class SimulatePaymentDto {
}
__decorate([
    (0, swagger_2.ApiProperty)({ description: 'Amount paid', example: 5.0 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SimulatePaymentDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_2.ApiProperty)({ description: 'Payment method (for simulation)', example: 'card' }),
    __metadata("design:type", String)
], SimulatePaymentDto.prototype, "paymentMethod", void 0);
let CreditsController = class CreditsController {
    constructor(usersService) {
        this.usersService = usersService;
    }
    async getCredits(req) {
        const user = await this.usersService.findById(req.user.id);
        if (!user) {
            throw new common_1.HttpException('User not found', common_1.HttpStatus.NOT_FOUND);
        }
        if (user.apiKey) {
            await this.usersService.syncUsageFromOpenRouter(req.user.id);
        }
        return {
            tier: user.tier,
            freeRequestsUsedToday: user.freeRequestsUsedToday,
            freeRequestsLimit: parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10),
            creditLimit: user.apiKey?.creditLimit || 0,
            usedCredits: user.apiKey?.usedCredits || 0,
            remainingCredits: user.apiKey
                ? Math.max(0, Number(user.apiKey.creditLimit) - Number(user.apiKey.usedCredits))
                : 0,
            hasApiKey: !!user.apiKey,
        };
    }
    async purchaseCredits(req, body) {
        const user = await this.usersService.findById(req.user.id);
        if (!user) {
            throw new common_1.HttpException('User not found', common_1.HttpStatus.NOT_FOUND);
        }
        const currentLimit = user.apiKey?.creditLimit || 0;
        const newLimit = Number(currentLimit) + body.amount;
        const apiKey = await this.usersService.createApiKeyForUser(req.user.id, newLimit);
        return {
            success: true,
            message: `Added $${body.amount.toFixed(2)} credits to your account`,
            newCreditLimit: apiKey.creditLimit,
            tier: 'paid',
        };
    }
    async simulatePayment(req, body) {
        const user = await this.usersService.findById(req.user.id);
        if (!user) {
            throw new common_1.HttpException('User not found', common_1.HttpStatus.NOT_FOUND);
        }
        const currentLimit = user.apiKey?.creditLimit || 0;
        const newLimit = Number(currentLimit) + body.amount;
        const apiKey = await this.usersService.createApiKeyForUser(req.user.id, newLimit);
        return {
            success: true,
            paymentId: `sim_${Date.now()}`,
            amount: body.amount,
            newBalance: {
                creditLimit: apiKey.creditLimit,
                usedCredits: apiKey.usedCredits,
                remaining: Number(apiKey.creditLimit) - Number(apiKey.usedCredits),
            },
        };
    }
    async getPricing() {
        return {
            currency: 'USD',
            models: [
                {
                    id: 'google/gemini-2.0-flash-exp:free',
                    name: 'Gemini 2.0 Flash (Free)',
                    inputCostPer1M: 0,
                    outputCostPer1M: 0,
                    tier: 'free',
                },
                {
                    id: 'google/gemini-2.5-flash-lite-preview-06-17',
                    name: 'Gemini 2.5 Flash Lite',
                    inputCostPer1M: 0.075,
                    outputCostPer1M: 0.30,
                    tier: 'paid',
                },
                {
                    id: 'openai/gpt-4o-mini',
                    name: 'GPT-4o Mini',
                    inputCostPer1M: 0.15,
                    outputCostPer1M: 0.60,
                    tier: 'paid',
                },
                {
                    id: 'openai/gpt-4o',
                    name: 'GPT-4o',
                    inputCostPer1M: 2.50,
                    outputCostPer1M: 10.00,
                    tier: 'paid',
                },
                {
                    id: 'anthropic/claude-3.5-sonnet',
                    name: 'Claude 3.5 Sonnet',
                    inputCostPer1M: 3.00,
                    outputCostPer1M: 15.00,
                    tier: 'paid',
                },
            ],
            packages: [
                { amount: 5, description: 'Starter - $5', popular: false },
                { amount: 10, description: 'Standard - $10', popular: true },
                { amount: 25, description: 'Pro - $25', popular: false },
                { amount: 50, description: 'Power User - $50', popular: false },
            ],
        };
    }
};
exports.CreditsController = CreditsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get current credit balance and usage' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "getCredits", null);
__decorate([
    (0, common_1.Post)('purchase'),
    (0, swagger_1.ApiOperation)({ summary: 'Purchase credits (creates/updates API key)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Credits purchased successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, PurchaseCreditsDto]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "purchaseCredits", null);
__decorate([
    (0, common_1.Post)('simulate-payment'),
    (0, swagger_1.ApiOperation)({ summary: 'Simulate a payment (for testing)' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, SimulatePaymentDto]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "simulatePayment", null);
__decorate([
    (0, common_1.Get)('pricing'),
    (0, swagger_1.ApiOperation)({ summary: 'Get pricing information for models' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "getPricing", null);
exports.CreditsController = CreditsController = __decorate([
    (0, swagger_1.ApiTags)('credits'),
    (0, common_1.Controller)('credits'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [users_service_1.UsersService])
], CreditsController);
//# sourceMappingURL=credits.controller.js.map