import { BillingBranch } from '../../../entities/billing/billing-branch.entity';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
export declare function sampleOrder(fiscal: FiscalConfiguration, branch: BillingBranch | null): SalesOrder;
