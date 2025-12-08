import { UsersService } from './users.service';
declare class PurchaseCreditsDto {
    amount: number;
}
declare class SimulatePaymentDto {
    amount: number;
    paymentMethod: string;
}
export declare class CreditsController {
    private readonly usersService;
    constructor(usersService: UsersService);
    getCredits(req: any): Promise<{
        tier: import("./entities/user.entity").UserTier;
        freeRequestsUsedToday: number;
        freeRequestsLimit: number;
        creditLimit: number;
        usedCredits: number;
        remainingCredits: number;
        hasApiKey: boolean;
    }>;
    purchaseCredits(req: any, body: PurchaseCreditsDto): Promise<{
        success: boolean;
        message: string;
        newCreditLimit: number;
        tier: string;
    }>;
    simulatePayment(req: any, body: SimulatePaymentDto): Promise<{
        success: boolean;
        paymentId: string;
        amount: number;
        newBalance: {
            creditLimit: number;
            usedCredits: number;
            remaining: number;
        };
    }>;
    getPricing(): Promise<{
        currency: string;
        models: {
            id: string;
            name: string;
            inputCostPer1M: number;
            outputCostPer1M: number;
            tier: string;
        }[];
        packages: {
            amount: number;
            description: string;
            popular: boolean;
        }[];
    }>;
}
export {};
