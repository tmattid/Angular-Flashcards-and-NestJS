import { User } from './user.entity';
export declare enum KeyLimitInterval {
    DAILY = "daily",
    WEEKLY = "weekly",
    MONTHLY = "monthly",
    NONE = "none"
}
export declare class UserApiKey {
    id: string;
    userId: string;
    user: User;
    openRouterKeyHash: string;
    encryptedApiKey: string;
    creditLimit: number;
    limitInterval: KeyLimitInterval;
    usedCredits: number;
    isActive: boolean;
    keyName: string;
    createdAt: Date;
    updatedAt: Date;
}
