import type { ShippingDocumentStatus } from '../../../entities/logistics/shipping-document.entity';
import type { StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';
import { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
export interface ReturnDocument {
    id: string | null;
    sales_order_id: string;
    order_folio: string;
    customer_name: string;
    folio: string | null;
    kind: OrderDocumentKind | null;
    collects_cash: boolean;
    amount_due: number;
    expected: number;
    balance: number;
    amount_received: number | null;
    outcome: StopDeliveryStatus | null;
    status: ShippingDocumentStatus;
    notes: string | null;
    payment_id: string | null;
}
export interface DriverReturnBase {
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
    documents: ReturnDocument[];
}
export interface DriverReturnView extends DriverReturnBase {
    counts: Record<OrderDocumentKind, number>;
    received: number;
    missing: number;
    cash_expected: number;
    cash_received: number;
    blockers: string[];
}
export declare function expectedCash(input: {
    collects: boolean;
    outcome: StopDeliveryStatus | null;
    balance: number;
    dropped: number;
}): number;
export declare function summarizeReturn(base: DriverReturnBase): DriverReturnView;
export declare function closeBlockers(view: Pick<DriverReturnBase, 'documents'>): string[];
