import { DataSource } from 'typeorm';
import { LedgerEntriesService } from './ledger-entries.service';
export declare function periodsToGenerate(today: string): string[];
export declare class LedgerAutomationService {
    private readonly dataSource;
    private readonly entries;
    private readonly logger;
    constructor(dataSource: DataSource, entries: LedgerEntriesService);
    nightly(): Promise<void>;
    run(today: string): Promise<void>;
    private skip;
}
