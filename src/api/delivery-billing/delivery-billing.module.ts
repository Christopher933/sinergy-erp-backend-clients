import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Module as ModuleEntity, TenantModule } from '../../entities/rbac';
import { AuthModule } from '../auth/auth.module';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { ElectronicInvoicingModule } from '../electronic-invoicing/electronic-invoicing.module';
import { PosShiftsModule } from '../pos-shifts/pos-shifts.module';
import { RBACModule } from '../rbac/rbac.module';
import { SalesOrdersModule } from '../sales-orders/sales-orders.module';
import { ShippingsModule } from '../shippings/shippings.module';
import { UnitReturnsModule } from '../unit-returns/unit-returns.module';
import { DeliveryBillingController } from './controllers/delivery-billing.controller';
import { DriverReturnController } from './controllers/driver-return.controller';
import { DeliveryBillingService } from './services/delivery-billing.service';
import { DriverReturnService } from './services/driver-return.service';

/** Facturación antes de salir y recepción del chofer en Caja. Mapa del proceso: docs/PROCESS_DELIVERY_PIPELINE.md */
@Module({
  imports: [
    TypeOrmModule.forFeature([TenantModule, ModuleEntity]),
    AuthModule,
    RBACModule,
    SalesOrdersModule,
    ShippingsModule,
    UnitReturnsModule,
    PosShiftsModule,
    ElectronicInvoicingModule,
  ],
  controllers: [DeliveryBillingController, DriverReturnController],
  providers: [DeliveryBillingService, DriverReturnService, TenantModuleValidationGuard],
})
export class DeliveryBillingModule {}
