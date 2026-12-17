import { DataSource } from 'typeorm';
import { AiClientService } from './ai-client.service';
import { AssistantAction, AssistantCaller, AssistantToolsService } from './assistant-tools.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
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
    private readonly whatsapp;
    private readonly logger;
    constructor(ai: AiClientService, tools: AssistantToolsService, dataSource: DataSource, whatsapp: WhatsappMessageService);
    sendWhatsapp(caller: AssistantCaller, input: {
        phone: string;
        customer_id?: string;
        save_phone?: string;
        message?: string;
    }, file?: Express.Multer.File): Promise<{
        status: string;
        phone: string;
        phone_saved: boolean;
    }>;
    ensureEnabled(tenantId: string): Promise<void>;
    private ensureAdmin;
    turn(caller: AssistantCaller, input: {
        message: string;
        history: CentralAssistantHistoryItem[];
    }, files?: Express.Multer.File[]): Promise<CentralAssistantTurnResult>;
    private systemPrompt;
}
