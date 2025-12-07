import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async validateOAuthUser(profile: {
    email: string;
    firstName?: string;
    lastName?: string;
    picture?: string;
    providerId: string;
  }): Promise<User> {
    return this.usersService.findOrCreateFromOAuth(profile);
  }

  async generateJwt(user: User): Promise<string> {
    const payload = {
      sub: user.id,
      email: user.email,
      tier: user.tier,
    };
    return this.jwtService.sign(payload);
  }

  async validateJwtPayload(payload: any): Promise<User | null> {
    return this.usersService.findById(payload.sub);
  }
}
