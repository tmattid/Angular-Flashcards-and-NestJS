import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface CreateKeyOptions {
  name: string;
  creditLimit: number;
  limitInterval?: 'daily' | 'weekly' | 'monthly' | null;
}

interface CreateKeyResponse {
  key: string;      // The actual API key (only shown once!)
  hash: string;     // Key hash for future reference
  name: string;
}

interface UpdateKeyOptions {
  creditLimit?: number;
  limitInterval?: 'daily' | 'weekly' | 'monthly' | null;
  disabled?: boolean;
}

interface KeyUsageResponse {
  used: number;
  limit: number;
  remaining: number;
}

@Injectable()
export class OpenRouterProvisioningService {
  private readonly logger = new Logger(OpenRouterProvisioningService.name);
  private readonly provisioningKey: string;
  private readonly baseUrl = 'https://openrouter.ai/api/v1';

  constructor(private readonly configService: ConfigService) {
    this.provisioningKey = this.configService.get<string>('OPENROUTER_PROVISIONING_KEY') || '';
    if (!this.provisioningKey) {
      this.logger.warn('OPENROUTER_PROVISIONING_KEY not set - API key provisioning will fail');
    }
  }

  /**
   * Create a new API key for a user with specified credit limit
   */
  async createKey(options: CreateKeyOptions): Promise<CreateKeyResponse> {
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
        throw new HttpException(
          `Failed to create API key: ${error}`,
          HttpStatus.BAD_GATEWAY,
        );
      }

      const data = await response.json();

      this.logger.log(`Created OpenRouter key: ${options.name}`);

      return {
        key: data.key,         // The actual key - store securely!
        hash: data.hash || data.key_hash || data.id,  // Reference for future operations
        name: options.name,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`OpenRouter API error: ${error}`);
      throw new HttpException(
        'Failed to communicate with OpenRouter',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * Update an existing API key's settings
   */
  async updateKey(keyHash: string, options: UpdateKeyOptions): Promise<void> {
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
        throw new HttpException(
          `Failed to update API key: ${error}`,
          HttpStatus.BAD_GATEWAY,
        );
      }

      this.logger.log(`Updated OpenRouter key: ${keyHash}`);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`OpenRouter API error: ${error}`);
      throw new HttpException(
        'Failed to communicate with OpenRouter',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * Delete an API key
   */
  async deleteKey(keyHash: string): Promise<void> {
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
        throw new HttpException(
          `Failed to delete API key: ${error}`,
          HttpStatus.BAD_GATEWAY,
        );
      }

      this.logger.log(`Deleted OpenRouter key: ${keyHash}`);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`OpenRouter API error: ${error}`);
      throw new HttpException(
        'Failed to communicate with OpenRouter',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * Get usage information for a key
   */
  async getKeyUsage(keyHash: string): Promise<KeyUsageResponse | null> {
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
    } catch (error) {
      this.logger.error(`Failed to get key usage: ${error}`);
      return null;
    }
  }

  /**
   * List all keys (for admin purposes)
   */
  async listKeys(): Promise<any[]> {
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
    } catch (error) {
      this.logger.error(`Failed to list keys: ${error}`);
      return [];
    }
  }
}
