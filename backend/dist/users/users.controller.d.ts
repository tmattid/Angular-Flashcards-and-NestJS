import { UsersService } from './users.service';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    getProfile(req: any): Promise<{
        id: string | undefined;
        email: string | undefined;
        firstName: string | undefined;
        lastName: string | undefined;
        profilePicture: string | undefined;
        tier: import("./entities/user.entity").UserTier | undefined;
        hasApiKey: boolean;
        creditLimit: number;
        usedCredits: number;
        freeRequestsUsedToday: number;
    }>;
    getUsage(req: any): Promise<{
        error: string;
        tier?: undefined;
        canMakeRequest?: undefined;
        reason?: undefined;
        freeRequestsUsedToday?: undefined;
        freeRequestsLimit?: undefined;
        creditLimit?: undefined;
        usedCredits?: undefined;
        remainingCredits?: undefined;
    } | {
        tier: import("./entities/user.entity").UserTier;
        canMakeRequest: boolean;
        reason: string | undefined;
        freeRequestsUsedToday: number;
        freeRequestsLimit: number;
        creditLimit: number;
        usedCredits: number;
        remainingCredits: number;
        error?: undefined;
    }>;
}
