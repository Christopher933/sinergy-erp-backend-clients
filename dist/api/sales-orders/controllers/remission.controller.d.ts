import { InvoiceRemissionsDto } from '../dto/remission.dto';
import { RemissionService } from '../services/remission.service';
export declare class RemissionController {
    private readonly remissions;
    constructor(remissions: RemissionService);
    pdf(id: string, req: any, res: any): Promise<void>;
    invoice(dto: InvoiceRemissionsDto, req: any): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        uuid: string | null;
        total: number;
        orders: string[];
    }>;
}
