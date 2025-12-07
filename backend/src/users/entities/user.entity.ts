import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
} from 'typeorm';
import { UserApiKey } from './user-api-key.entity';

export enum UserTier {
  FREE = 'free',
  PAID = 'paid',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ nullable: true })
  profilePicture: string;

  @Column({ default: 'google' })
  provider: string;

  @Column({ nullable: true })
  providerId: string;

  @Column({ type: 'enum', enum: UserTier, default: UserTier.FREE })
  tier: UserTier;

  @Column({ default: 0 })
  freeRequestsUsedToday: number;

  @Column({ type: 'date', nullable: true })
  freeRequestsResetDate: Date;

  @OneToOne(() => UserApiKey, (apiKey) => apiKey.user, { nullable: true })
  apiKey: UserApiKey;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
