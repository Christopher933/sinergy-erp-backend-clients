import { StreamableFile } from '@nestjs/common';
import { SalesOrderPdfService } from '../sales-orders/services/sales-order-pdf.service';
import { DocumentFormatsService } from './document-formats.service';
import { SaveDocumentFormatDto } from './dto/document-format.dto';
export declare class DocumentFormatsController {
    private readonly formats;
    private readonly orderPdf;
    constructor(formats: DocumentFormatsService, orderPdf: SalesOrderPdfService);
    list(req: any): Promise<{
        documents: import("./document-format.catalog").DocumentDefinition[];
        issuers: {
            id: string;
            name: string;
            rfc: string;
            has_logo: boolean;
            formats: {
                [k: string]: {
                    updated_at: any;
                    updated_by: any;
                    format: string;
                    options: import("./document-format.catalog").FormatOptions;
                };
            };
        }[];
    }>;
    save(id: string, document: string, dto: SaveDocumentFormatDto, req: any): Promise<{
        documents: import("./document-format.catalog").DocumentDefinition[];
        issuers: {
            id: string;
            name: string;
            rfc: string;
            has_logo: boolean;
            formats: {
                [k: string]: {
                    updated_at: any;
                    updated_by: any;
                    format: string;
                    options: import("./document-format.catalog").FormatOptions;
                };
            };
        }[];
    }>;
    preview(id: string, document: string, dto: SaveDocumentFormatDto, req: any): Promise<StreamableFile>;
}
