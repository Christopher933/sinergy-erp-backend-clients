import { ApproveCreditDto, RejectCreditDto } from '../dto/credit-approval.dto';
import { CreditHoldService } from '../services/credit-hold.service';
export declare class CreditApprovalController {
    private readonly holds;
    constructor(holds: CreditHoldService);
    list(req: any): Promise<{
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
    count(req: any): Promise<{
        pending: number;
    }>;
    approve(orderId: string, dto: ApproveCreditDto, req: any): Promise<{
        approved: number;
    }>;
    reject(orderId: string, dto: RejectCreditDto, req: any): Promise<void>;
    cancelAgreement(id: string, req: any): Promise<void>;
}
