import { DataSource } from 'typeorm';
import { AiClientService } from './ai-client.service';
import { AssistantAction, AssistantCaller, AssistantToolsService } from './assistant-tools.service';
export declare const AI_ASSISTANT_SUBMODULE = "ai_assistant";
export interface CentralAssistantHistoryItem {
    role: 'user' | 'assistant';
    text: string;
}
export interface CentralAssistantTurnResult {
    reply: string;
    actions: AssistantAction[];
    tools_used: string[];
}
export declare class CentralAssistantService {
    private readonly ai;
    private readonly tools;
    private readonly dataSource;
    private readonly logger;
    constructor(ai: AiClientService, tools: AssistantToolsService, dataSource: DataSource);
    ensureEnabled(tenantId: string): Promise<void>;
    private ensureAdmin;
    turn(caller: AssistantCaller, input: {
        message: string;
        history: CentralAssistantHistoryItem[];
    }, files?: Express.Multer.File[]): Promise<CentralAssistantTurnResult>;
    private systemPrompt;
}
