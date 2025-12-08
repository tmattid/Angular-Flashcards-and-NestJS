import { ConfigService } from '@nestjs/config';
interface CreateKeyOptions {
    name: string;
    creditLimit: number;
    limitInterval?: 'daily' | 'weekly' | 'monthly' | null;
}
interface CreateKeyResponse {
    key: string;
    hash: string;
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
export declare class OpenRouterProvisioningService {
    private readonly configService;
    private readonly logger;
    private readonly provisioningKey;
    private readonly baseUrl;
    constructor(configService: ConfigService);
    createKey(options: CreateKeyOptions): Promise<CreateKeyResponse>;
    updateKey(keyHash: string, options: UpdateKeyOptions): Promise<void>;
    deleteKey(keyHash: string): Promise<void>;
    getKeyUsage(keyHash: string): Promise<KeyUsageResponse | null>;
    listKeys(): Promise<any[]>;
}
export {};
