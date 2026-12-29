import { Module } from '@nestjs/common';
import { ReceivablesService } from '../accounting/services/receivables.service';
import { CustomersModule } from '../customers/customers.module';
import { RBACModule } from '../rbac/rbac.module';
import { CreditApprovalController } from './controllers/credit-approval.controller';
import { CreditHoldService } from './services/credit-hold.service';

/** Bloqueo y autorización de crédito. Lo usa el alta de órdenes; no importa SalesOrdersModule. */
@Module({
  imports: [RBACModule, CustomersModule],
  controllers: [CreditApprovalController],
  providers: [CreditHoldService, ReceivablesService],
  exports: [CreditHoldService],
})
export class CreditApprovalsModule {}
