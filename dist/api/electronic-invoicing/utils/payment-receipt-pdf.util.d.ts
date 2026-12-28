import { ParsedCfdi } from './cfdi-xml.parser';
import { PaymentComplementPdfPayment } from './payment-cfdi.util';
export interface PaymentReceiptPdfData {
    cfdi: ParsedCfdi;
    payments: PaymentComplementPdfPayment[];
    color: string;
    issuerName: string;
    issuerAddress: string;
    issuerContact: string | null;
    regimen: string;
    receiverAddress: string;
    formaPagoLabel: (code: string) => string;
    logo: string | null;
    qr: string | null;
    preview: boolean;
}
export declare function receiptDate(value: string): string;
export declare function timbreOriginalString(timbre: ParsedCfdi['timbre']): string;
export declare function buildPaymentReceiptDocument(data: PaymentReceiptPdfData): Record<string, any>;
