import { ReceivableDocument, ReceivableParty } from './receivables.util';
export interface ApplicationCompany {
    key: string;
    customer_id: number;
    name: string;
    rfc: string | null;
    branches: number;
    pending: number;
    pending_usd: number;
    overdue: number;
    invoices: number;
    remissions: number;
}
export type ApplicationKind = 'invoice' | 'remission';
export declare function isApplicationDocument(document: Pick<ReceivableDocument, 'invoice' | 'balance'>, kind: ApplicationKind): boolean;
export declare function previousMonthStart(day: string): string;
export declare function buildApplicationCompanies(documents: ReceivableDocument[], parties: Map<number, ReceivableParty>, today: string, search?: string, kind?: ApplicationKind): ApplicationCompany[];
