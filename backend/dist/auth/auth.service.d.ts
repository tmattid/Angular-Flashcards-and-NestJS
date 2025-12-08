import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
export declare class AuthService {
    private readonly usersService;
    private readonly jwtService;
    constructor(usersService: UsersService, jwtService: JwtService);
    validateOAuthUser(profile: {
        email: string;
        firstName?: string;
        lastName?: string;
        picture?: string;
        providerId: string;
    }): Promise<User>;
    generateJwt(user: User): Promise<string>;
    validateJwtPayload(payload: any): Promise<User | null>;
}
