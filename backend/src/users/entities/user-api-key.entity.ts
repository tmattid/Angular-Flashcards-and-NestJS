import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum KeyLimitInterval {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  NONE = 'none',
}

@Entity('user_api_keys')
export class UserApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @OneToOne(() => User, (user) => user.apiKey)
  @JoinColumn({ name: 'userId' })
  user: User;

  // OpenRouter key hash - NOT the actual key (we never store it)
  @Column({ unique: true })
  openRouterKeyHash: string;

  // The actual key is only shown once when created, then stored encrypted or hashed
  // For this implementation, we'll store it encrypted so we can use it
  @Column()
  encryptedApiKey: string;

  // Credit limit in USD (e.g., 5.00 = $5)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  creditLimit: number;

  // How often the limit resets
  @Column({ type: 'enum', enum: KeyLimitInterval, default: KeyLimitInterval.NONE })
  limitInterval: KeyLimitInterval;

  // Track how much has been used (synced from OpenRouter periodically)
  @Column({ type: 'decimal', precision: 10, scale: 4, default: 0 })
  usedCredits: number;

  @Column({ default: true })
  isActive: boolean;

  // OpenRouter key name for reference
  @Column({ nullable: true })
  keyName: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
