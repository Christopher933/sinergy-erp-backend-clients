import type { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
import type { DriverReturnView } from './driver-return.util';
type Definition = Record<string, any>;
export declare function sheetDay(day: string | null | undefined): string;
export interface DriverSheetInput {
    folio: string | null;
    date: string;
    driver_name: string | null;
    unit: string | null;
    route: string | null;
    branch_name: string | null;
    rows: Array<{
        order: string;
        customer: string;
        folio: string;
        kind: OrderDocumentKind;
        cash: number;
    }>;
}
export declare function documentSummary(kinds: OrderDocumentKind[]): string;
export declare function buildDriverSheet(input: DriverSheetInput): Definition;
export declare function buildReturnReceipt(view: DriverReturnView): Definition;
export declare function buildDriversReport(views: DriverReturnView[], range: {
    date_from?: string;
    date_to?: string;
}): Definition;
export declare function renderSheet(definition: Definition): Promise<Buffer>;
export {};
