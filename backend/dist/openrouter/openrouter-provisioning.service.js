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
var OpenRouterProvisioningService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenRouterProvisioningService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
let OpenRouterProvisioningService = OpenRouterProvisioningService_1 = class OpenRouterProvisioningService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(OpenRouterProvisioningService_1.name);
        this.baseUrl = 'https://openrouter.ai/api/v1';
        this.provisioningKey = this.configService.get('OPENROUTER_PROVISIONING_KEY') || '';
        if (!this.provisioningKey) {
            this.logger.warn('OPENROUTER_PROVISIONING_KEY not set - API key provisioning will fail');
        }
    }
    async createKey(options) {
        try {
            const response = await fetch(`${this.baseUrl}/keys`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.provisioningKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: options.name,
                    limit: options.creditLimit,
                    limit_interval: options.limitInterval || null,
                }),
            });
            if (!response.ok) {
                const error = await response.text();
                this.logger.error(`Failed to create OpenRouter key: ${error}`);
                throw new common_1.HttpException(`Failed to create API key: ${error}`, common_1.HttpStatus.BAD_GATEWAY);
            }
            const data = await response.json();
            this.logger.log(`Created OpenRouter key: ${options.name}`);
            return {
                key: data.key,
                hash: data.hash || data.key_hash || data.id,
                name: options.name,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            this.logger.error(`OpenRouter API error: ${error}`);
            throw new common_1.HttpException('Failed to communicate with OpenRouter', common_1.HttpStatus.BAD_GATEWAY);
        }
    }
    async updateKey(keyHash, options) {
        try {
            const response = await fetch(`${this.baseUrl}/keys/${keyHash}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${this.provisioningKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    limit: options.creditLimit,
                    limit_interval: options.limitInterval,
                    disabled: options.disabled,
                }),
            });
            if (!response.ok) {
                const error = await response.text();
                this.logger.error(`Failed to update OpenRouter key: ${error}`);
                throw new common_1.HttpException(`Failed to update API key: ${error}`, common_1.HttpStatus.BAD_GATEWAY);
            }
            this.logger.log(`Updated OpenRouter key: ${keyHash}`);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            this.logger.error(`OpenRouter API error: ${error}`);
            throw new common_1.HttpException('Failed to communicate with OpenRouter', common_1.HttpStatus.BAD_GATEWAY);
        }
    }
    async deleteKey(keyHash) {
        try {
            const response = await fetch(`${this.baseUrl}/keys/${keyHash}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.provisioningKey}`,
                },
            });
            if (!response.ok) {
                const error = await response.text();
                this.logger.error(`Failed to delete OpenRouter key: ${error}`);
                throw new common_1.HttpException(`Failed to delete API key: ${error}`, common_1.HttpStatus.BAD_GATEWAY);
            }
            this.logger.log(`Deleted OpenRouter key: ${keyHash}`);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            this.logger.error(`OpenRouter API error: ${error}`);
            throw new common_1.HttpException('Failed to communicate with OpenRouter', common_1.HttpStatus.BAD_GATEWAY);
        }
    }
    async getKeyUsage(keyHash) {
        try {
            const response = await fetch(`${this.baseUrl}/keys/${keyHash}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.provisioningKey}`,
                },
            });
            if (!response.ok) {
                this.logger.warn(`Failed to get key usage: ${await response.text()}`);
                return null;
            }
            const data = await response.json();
            return {
                used: data.usage || 0,
                limit: data.limit || 0,
                remaining: (data.limit || 0) - (data.usage || 0),
            };
        }
        catch (error) {
            this.logger.error(`Failed to get key usage: ${error}`);
            return null;
        }
    }
    async listKeys() {
        try {
            const response = await fetch(`${this.baseUrl}/keys`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.provisioningKey}`,
                },
            });
            if (!response.ok) {
                throw new Error(await response.text());
            }
            const data = await response.json();
            return data.keys || data || [];
        }
        catch (error) {
            this.logger.error(`Failed to list keys: ${error}`);
            return [];
        }
    }
};
exports.OpenRouterProvisioningService = OpenRouterProvisioningService;
exports.OpenRouterProvisioningService = OpenRouterProvisioningService = OpenRouterProvisioningService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], OpenRouterProvisioningService);
//# sourceMappingURL=openrouter-provisioning.service.js.map