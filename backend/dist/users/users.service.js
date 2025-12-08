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
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("./entities/user.entity");
const user_api_key_entity_1 = require("./entities/user-api-key.entity");
const openrouter_provisioning_service_1 = require("../openrouter/openrouter-provisioning.service");
let UsersService = class UsersService {
    constructor(userRepository, apiKeyRepository, openRouterProvisioning) {
        this.userRepository = userRepository;
        this.apiKeyRepository = apiKeyRepository;
        this.openRouterProvisioning = openRouterProvisioning;
    }
    async findById(id) {
        return this.userRepository.findOne({
            where: { id },
            relations: ['apiKey'],
        });
    }
    async findByEmail(email) {
        return this.userRepository.findOne({
            where: { email },
            relations: ['apiKey'],
        });
    }
    async findOrCreateFromOAuth(profile) {
        let user = await this.findByEmail(profile.email);
        if (!user) {
            user = this.userRepository.create({
                email: profile.email,
                firstName: profile.firstName,
                lastName: profile.lastName,
                profilePicture: profile.picture,
                providerId: profile.providerId,
                provider: 'google',
                tier: user_entity_1.UserTier.FREE,
                freeRequestsUsedToday: 0,
            });
            user = await this.userRepository.save(user);
        }
        return user;
    }
    async getUserApiKey(userId) {
        return this.apiKeyRepository.findOne({
            where: { userId, isActive: true },
        });
    }
    async createApiKeyForUser(userId, creditLimit) {
        const user = await this.findById(userId);
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const existingKey = await this.getUserApiKey(userId);
        if (existingKey) {
            return this.updateUserCredits(userId, creditLimit);
        }
        const keyData = await this.openRouterProvisioning.createKey({
            name: `user-${userId}`,
            creditLimit,
        });
        const apiKey = this.apiKeyRepository.create({
            userId,
            openRouterKeyHash: keyData.hash,
            encryptedApiKey: keyData.key,
            creditLimit,
            keyName: keyData.name,
            isActive: true,
        });
        await this.apiKeyRepository.save(apiKey);
        user.tier = user_entity_1.UserTier.PAID;
        await this.userRepository.save(user);
        return apiKey;
    }
    async updateUserCredits(userId, newCreditLimit) {
        const apiKey = await this.getUserApiKey(userId);
        if (!apiKey) {
            return this.createApiKeyForUser(userId, newCreditLimit);
        }
        await this.openRouterProvisioning.updateKey(apiKey.openRouterKeyHash, {
            creditLimit: newCreditLimit,
        });
        apiKey.creditLimit = newCreditLimit;
        return this.apiKeyRepository.save(apiKey);
    }
    async incrementFreeUsage(userId) {
        const user = await this.findById(userId);
        if (!user)
            return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (!user.freeRequestsResetDate || new Date(user.freeRequestsResetDate) < today) {
            user.freeRequestsUsedToday = 0;
            user.freeRequestsResetDate = today;
        }
        const maxFreeRequests = parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10);
        if (user.freeRequestsUsedToday >= maxFreeRequests) {
            return false;
        }
        user.freeRequestsUsedToday += 1;
        await this.userRepository.save(user);
        return true;
    }
    async canMakeRequest(userId) {
        const user = await this.findById(userId);
        if (!user) {
            return { allowed: false, reason: 'User not found', tier: user_entity_1.UserTier.FREE };
        }
        if (user.tier === user_entity_1.UserTier.PAID && user.apiKey?.isActive) {
            if (user.apiKey.usedCredits >= user.apiKey.creditLimit) {
                return { allowed: false, reason: 'Credits exhausted. Please purchase more.', tier: user.tier };
            }
            return { allowed: true, tier: user.tier };
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (!user.freeRequestsResetDate || new Date(user.freeRequestsResetDate) < today) {
            return { allowed: true, tier: user_entity_1.UserTier.FREE };
        }
        const maxFreeRequests = parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10);
        if (user.freeRequestsUsedToday >= maxFreeRequests) {
            return {
                allowed: false,
                reason: `Daily free limit (${maxFreeRequests} requests) reached. Upgrade to continue.`,
                tier: user_entity_1.UserTier.FREE,
            };
        }
        return { allowed: true, tier: user_entity_1.UserTier.FREE };
    }
    async syncUsageFromOpenRouter(userId) {
        const apiKey = await this.getUserApiKey(userId);
        if (!apiKey)
            return;
        const usage = await this.openRouterProvisioning.getKeyUsage(apiKey.openRouterKeyHash);
        if (usage) {
            apiKey.usedCredits = usage.used;
            await this.apiKeyRepository.save(apiKey);
        }
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(user_api_key_entity_1.UserApiKey)),
    __param(2, (0, common_1.Inject)((0, common_1.forwardRef)(() => openrouter_provisioning_service_1.OpenRouterProvisioningService))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        openrouter_provisioning_service_1.OpenRouterProvisioningService])
], UsersService);
//# sourceMappingURL=users.service.js.map