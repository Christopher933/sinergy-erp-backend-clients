import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThirdPartyConfig } from '../../entities/integrations/third-party-config.entity';
import { RBACModule } from '../rbac/rbac.module';
import { AiController } from './ai.controller';
import { AiSecretCipherService } from './services/ai-secret-cipher.service';
import { AiSettingsService } from './services/ai-settings.service';
import { AiClientService } from './services/ai-client.service';
import { DriverLicenseReaderService } from './services/driver-license-reader.service';
import { SalesOrderAssistantService } from './services/sales-order-assistant.service';

@Module({
  imports: [TypeOrmModule.forFeature([ThirdPartyConfig]), RBACModule],
  controllers: [AiController],
  providers: [AiSecretCipherService, AiSettingsService, AiClientService, DriverLicenseReaderService, SalesOrderAssistantService],
  exports: [AiClientService, AiSettingsService],
})
export class AiModule {}
