import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserApiKey } from './entities/user-api-key.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { CreditsController } from './credits.controller';
import { OpenRouterModule } from '../openrouter/openrouter.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserApiKey]),
    forwardRef(() => OpenRouterModule),
  ],
  providers: [UsersService],
  controllers: [UsersController, CreditsController],
  exports: [UsersService],
})
export class UsersModule {}
