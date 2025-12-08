import { UserApiKey } from './user-api-key.entity';
export declare enum UserTier {
    FREE = "free",
    PAID = "paid"
}
export declare class User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    profilePicture: string;
    provider: string;
    providerId: string;
    tier: UserTier;
    freeRequestsUsedToday: number;
    freeRequestsResetDate: Date;
    apiKey: UserApiKey;
    createdAt: Date;
    updatedAt: Date;
}
