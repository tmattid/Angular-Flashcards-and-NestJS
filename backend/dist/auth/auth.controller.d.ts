import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
export declare class AuthController {
    private readonly authService;
    private readonly configService;
    constructor(authService: AuthService, configService: ConfigService);
    googleAuth(redirect?: string): Promise<void>;
    googleAuthCallback(req: any, res: any): Promise<void>;
    getProfile(req: any): Promise<{
        id: any;
        email: any;
        firstName: any;
        lastName: any;
        profilePicture: any;
        provider: any;
        tier: any;
        createdAt: any;
        updatedAt: any;
    }>;
}
