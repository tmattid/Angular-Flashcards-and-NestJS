import { Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserTier } from './entities/user.entity';
import { UserApiKey } from './entities/user-api-key.entity';
import { OpenRouterProvisioningService } from '../openrouter/openrouter-provisioning.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserApiKey)
    private readonly apiKeyRepository: Repository<UserApiKey>,
    @Inject(forwardRef(() => OpenRouterProvisioningService))
    private readonly openRouterProvisioning: OpenRouterProvisioningService,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      relations: ['apiKey'],
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: ['apiKey'],
    });
  }

  async findOrCreateFromOAuth(profile: {
    email: string;
    firstName?: string;
    lastName?: string;
    picture?: string;
    providerId: string;
  }): Promise<User> {
    let user = await this.findByEmail(profile.email);

    if (!user) {
      user = this.userRepository.create({
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        profilePicture: profile.picture,
        providerId: profile.providerId,
        provider: 'google',
        tier: UserTier.FREE,
        freeRequestsUsedToday: 0,
      });
      user = await this.userRepository.save(user);
    }

    return user;
  }

  async getUserApiKey(userId: string): Promise<UserApiKey | null> {
    return this.apiKeyRepository.findOne({
      where: { userId, isActive: true },
    });
  }

  async createApiKeyForUser(userId: string, creditLimit: number): Promise<UserApiKey> {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user already has an active key
    const existingKey = await this.getUserApiKey(userId);
    if (existingKey) {
      // Update the existing key's credit limit instead
      return this.updateUserCredits(userId, creditLimit);
    }

    // Create new key via OpenRouter
    const keyData = await this.openRouterProvisioning.createKey({
      name: `user-${userId}`,
      creditLimit,
    });

    const apiKey = this.apiKeyRepository.create({
      userId,
      openRouterKeyHash: keyData.hash,
      encryptedApiKey: keyData.key, // In production, encrypt this!
      creditLimit,
      keyName: keyData.name,
      isActive: true,
    });

    await this.apiKeyRepository.save(apiKey);

    // Upgrade user to paid tier
    user.tier = UserTier.PAID;
    await this.userRepository.save(user);

    return apiKey;
  }

  async updateUserCredits(userId: string, newCreditLimit: number): Promise<UserApiKey> {
    const apiKey = await this.getUserApiKey(userId);
    if (!apiKey) {
      // Create new key if none exists
      return this.createApiKeyForUser(userId, newCreditLimit);
    }

    // Update on OpenRouter
    await this.openRouterProvisioning.updateKey(apiKey.openRouterKeyHash, {
      creditLimit: newCreditLimit,
    });

    // Update local record
    apiKey.creditLimit = newCreditLimit;
    return this.apiKeyRepository.save(apiKey);
  }

  async incrementFreeUsage(userId: string): Promise<boolean> {
    const user = await this.findById(userId);
    if (!user) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Reset counter if it's a new day
    if (!user.freeRequestsResetDate || new Date(user.freeRequestsResetDate) < today) {
      user.freeRequestsUsedToday = 0;
      user.freeRequestsResetDate = today;
    }

    const maxFreeRequests = parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10);
    if (user.freeRequestsUsedToday >= maxFreeRequests) {
      return false; // Limit reached
    }

    user.freeRequestsUsedToday += 1;
    await this.userRepository.save(user);
    return true;
  }

  async canMakeRequest(userId: string): Promise<{ allowed: boolean; reason?: string; tier: UserTier }> {
    const user = await this.findById(userId);
    if (!user) {
      return { allowed: false, reason: 'User not found', tier: UserTier.FREE };
    }

    // Paid users with API keys
    if (user.tier === UserTier.PAID && user.apiKey?.isActive) {
      // Check if they have credits remaining (OpenRouter will also enforce this)
      if (user.apiKey.usedCredits >= user.apiKey.creditLimit) {
        return { allowed: false, reason: 'Credits exhausted. Please purchase more.', tier: user.tier };
      }
      return { allowed: true, tier: user.tier };
    }

    // Free users - check daily limit
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!user.freeRequestsResetDate || new Date(user.freeRequestsResetDate) < today) {
      // New day, reset counter
      return { allowed: true, tier: UserTier.FREE };
    }

    const maxFreeRequests = parseInt(process.env.FREE_REQUESTS_PER_DAY || '20', 10);
    if (user.freeRequestsUsedToday >= maxFreeRequests) {
      return {
        allowed: false,
        reason: `Daily free limit (${maxFreeRequests} requests) reached. Upgrade to continue.`,
        tier: UserTier.FREE,
      };
    }

    return { allowed: true, tier: UserTier.FREE };
  }

  async syncUsageFromOpenRouter(userId: string): Promise<void> {
    const apiKey = await this.getUserApiKey(userId);
    if (!apiKey) return;

    const usage = await this.openRouterProvisioning.getKeyUsage(apiKey.openRouterKeyHash);
    if (usage) {
      apiKey.usedCredits = usage.used;
      await this.apiKeyRepository.save(apiKey);
    }
  }
}
