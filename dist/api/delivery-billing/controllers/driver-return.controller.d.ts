import { CheckShippingDocumentDto, CloseDriverReturnDto, QueryDriverReturnsDto } from '../dto/delivery-billing.dto';
import { DriverReturnService } from '../services/driver-return.service';
export declare class DriverReturnController {
    private readonly service;
    constructor(service: DriverReturnService);
    list(query: QueryDriverReturnsDto, req: any): Promise<import("../utils/driver-return.util").DriverReturnView[]>;
    report(query: QueryDriverReturnsDto, req: any, res: any): Promise<void>;
    findOne(id: string, req: any): Promise<import("../utils/driver-return.util").DriverReturnView>;
    receipt(id: string, req: any, res: any): Promise<void>;
    start(id: string, req: any): Promise<import("../utils/driver-return.util").DriverReturnView>;
    check(id: string, documentId: string, dto: CheckShippingDocumentDto, req: any): Promise<import("../utils/driver-return.util").DriverReturnView>;
    close(id: string, dto: CloseDriverReturnDto, req: any): Promise<{
        warnings: string[];
        counts: Record<import("../../../entities/sales-orders/order-document.entity").OrderDocumentKind, number>;
        received: number;
        missing: number;
        cash_expected: number;
        cash_received: number;
        blockers: string[];
        id: string;
        folio: string | null;
        date: string;
        status: string;
        driver_name: string | null;
        unit: string | null;
        branch_name: string | null;
        route: string | null;
        started_at: string | null;
        closed_at: string | null;
        cashier_name: string | null;
        notes: string | null;
        returned_at: string | null;
        goods_done: number;
        goods_reviewed: boolean;
        documents: import("../utils/driver-return.util").ReturnDocument[];
    }>;
}
