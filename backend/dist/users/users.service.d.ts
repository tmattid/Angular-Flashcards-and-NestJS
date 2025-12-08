import { Repository } from 'typeorm';
import { User, UserTier } from './entities/user.entity';
import { UserApiKey } from './entities/user-api-key.entity';
import { OpenRouterProvisioningService } from '../openrouter/openrouter-provisioning.service';
export declare class UsersService {
    private readonly userRepository;
    private readonly apiKeyRepository;
    private readonly openRouterProvisioning;
    constructor(userRepository: Repository<User>, apiKeyRepository: Repository<UserApiKey>, openRouterProvisioning: OpenRouterProvisioningService);
    findById(id: string): Promise<User | null>;
    findByEmail(email: string): Promise<User | null>;
    findOrCreateFromOAuth(profile: {
        email: string;
        firstName?: string;
        lastName?: string;
        picture?: string;
        providerId: string;
    }): Promise<User>;
    getUserApiKey(userId: string): Promise<UserApiKey | null>;
    createApiKeyForUser(userId: string, creditLimit: number): Promise<UserApiKey>;
    updateUserCredits(userId: string, newCreditLimit: number): Promise<UserApiKey>;
    incrementFreeUsage(userId: string): Promise<boolean>;
    canMakeRequest(userId: string): Promise<{
        allowed: boolean;
        reason?: string;
        tier: UserTier;
    }>;
    syncUsageFromOpenRouter(userId: string): Promise<void>;
}
