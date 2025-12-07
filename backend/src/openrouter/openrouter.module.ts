import { Module } from '@nestjs/common';
import { OpenRouterProvisioningService } from './openrouter-provisioning.service';

@Module({
  providers: [OpenRouterProvisioningService],
  exports: [OpenRouterProvisioningService],
})
export class OpenRouterModule {}
