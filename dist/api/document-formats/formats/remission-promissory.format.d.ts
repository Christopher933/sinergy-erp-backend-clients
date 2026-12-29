import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { FormatOptions } from '../document-format.catalog';
export interface RemissionFormatInput {
    order: SalesOrder;
    folio: string;
    logo: string | null;
    creditDays: number;
    options: FormatOptions;
}
export declare function buildRemissionPromissory(input: RemissionFormatInput): Record<string, unknown>;
