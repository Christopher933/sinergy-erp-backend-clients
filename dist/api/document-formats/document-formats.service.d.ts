import { DataSource } from 'typeorm';
import { S3Service } from '../../common/services/s3.service';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { FormatOptions } from './document-format.catalog';
import { SaveDocumentFormatDto } from './dto/document-format.dto';
export interface ResolvedFormat {
    format: string;
    options: FormatOptions;
}
export declare class DocumentFormatsService {
    private readonly dataSource;
    private readonly s3;
    private readonly logger;
    constructor(dataSource: DataSource, s3: S3Service);
    list(tenantId: string): Promise<{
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
                    options: FormatOptions;
                };
            };
        }[];
    }>;
    resolve(tenantId: string, fiscalConfigurationId: string, document: string): Promise<ResolvedFormat>;
    save(tenantId: string, userId: string, fiscalConfigurationId: string, document: string, dto: SaveDocumentFormatDto): Promise<{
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
                    options: FormatOptions;
                };
            };
        }[];
    }>;
    preview(tenantId: string, fiscalConfigurationId: string, document: string, dto: SaveDocumentFormatDto): Promise<{
        order: SalesOrder;
        buffer: Buffer<ArrayBufferLike> | null;
    }>;
    remission(tenantId: string, order: SalesOrder, folio: string, chosen?: ResolvedFormat): Promise<Buffer | null>;
    private normalize;
    private requested;
    private issuer;
    private creditDays;
    private logo;
}
