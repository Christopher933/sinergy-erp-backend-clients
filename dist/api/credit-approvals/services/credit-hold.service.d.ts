import { DataSource } from 'typeorm';
import { ReceivablesService } from '../../accounting/services/receivables.service';
import { CustomerCreditService } from '../../customers/services/customer-credit.service';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { ApproveCreditDto } from '../dto/credit-approval.dto';
export declare class CreditHoldService {
    private readonly dataSource;
    private readonly receivables;
    private readonly credits;
    private readonly rules;
    private readonly logger;
    constructor(dataSource: DataSource, receivables: ReceivablesService, credits: CustomerCreditService, rules: ControlDeskSettingsService);
    sync(tenantId: string, orderId: string): Promise<void>;
    private evaluate;
    private activeAgreement;
    refresh(tenantId: string): Promise<void>;
    sweep(): Promise<void>;
    count(tenantId: string): Promise<{
        pending: number;
    }>;
    list(tenantId: string): Promise<{
        orders: {
            reasons: import("../../../entities/customers/credit-hold.entity").CreditHoldReason[];
            by_agreement: boolean;
            order_total: number;
            overdue: number;
            debt: number;
            credit_limit: number | null;
        }[];
        agreements: {
            max_debt: number;
        }[];
    }>;
    approve(tenantId: string, userId: string, orderId: string, dto: ApproveCreditDto): Promise<{
        approved: number;
    }>;
    reject(tenantId: string, userId: string, orderId: string, note: string): Promise<void>;
    cancelAgreement(tenantId: string, userId: string, id: string): Promise<void>;
    private decide;
    private pendingHold;
}
