import { Repository } from 'typeorm';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { S3Service } from '../../../common/services/s3.service';
export type ExternalCartaPorteKind = 'pdf' | 'xml';
export interface ExternalCartaPorteFiles {
    pdf?: Express.Multer.File;
    xml?: Express.Multer.File;
}
export declare function extractCfdiUuid(xml: string): string | null;
export declare function isPdfFile(file: Pick<Express.Multer.File, 'buffer' | 'originalname'>): boolean;
export declare function assertCartaPorteXml(xml: string): void;
export declare class ExternalCartaPorteService {
    private readonly repo;
    private readonly s3;
    constructor(repo: Repository<Shipping>, s3: S3Service);
    upload(id: string, tenantId: string, userId: string, files: ExternalCartaPorteFiles): Promise<Shipping>;
    downloadUrl(id: string, tenantId: string, kind: ExternalCartaPorteKind): Promise<{
        url: string;
    }>;
    remove(id: string, tenantId: string, kind: ExternalCartaPorteKind): Promise<Shipping>;
    private keyOf;
    private put;
    private load;
}
