import { S3Service } from '../../../common/services/s3.service';
import { CartaPorteService } from './carta-porte.service';
export declare class CartaPortePdfService {
    private readonly cartaPorte;
    private readonly s3Service;
    private readonly logger;
    private readonly brandText;
    private readonly sectionBg;
    private readonly panelBg;
    private readonly borderColor;
    private readonly fonts;
    constructor(cartaPorte: CartaPorteService, s3Service: S3Service);
    generate(id: string, tenantId: string): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    private render;
    private tripDocuments;
    private sectionBar;
    private box;
    private pairs;
    private seal;
    private meta;
    private tableLayout;
    private getLogoImage;
}
