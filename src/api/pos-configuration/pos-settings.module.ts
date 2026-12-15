import { PosTicketSettings } from '../../entities/pos/pos-ticket-settings.entity';
import { PosTicketSettingsController } from './pos-ticket-settings.controller';
import { PosTicketSettingsService } from './services/pos-ticket-settings.service';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PosSettings } from '../../entities/pos/pos-settings.entity';
import { RBACModule } from '../rbac/rbac.module';
import { PosSettingsController } from './pos-settings.controller';
import { PosSettingsService } from './services/pos-settings.service';

/** Configuración › Punto de venta (por organización). */
@Module({
  imports: [TypeOrmModule.forFeature([PosSettings, PosTicketSettings]), RBACModule],
  controllers: [PosSettingsController, PosTicketSettingsController],
  providers: [PosSettingsService, PosTicketSettingsService],
  exports: [PosSettingsService],
})
export class PosSettingsModule {}
