"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const express = __importStar(require("express"));
const app_module_1 = require("./app.module");
require("dotenv/config");
const swagger_setup_1 = require("./config/swagger/swagger.setup");
const public_leads_config_1 = require("./api/public-leads/public-leads.config");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { rawBody: true });
    const httpServer = app.getHttpAdapter().getInstance();
    if (httpServer?.use) {
        httpServer.use((req, _res, next) => {
            const u = req.url ?? '';
            if (u.startsWith('/tenant/') && !u.startsWith('/api/')) {
                req.url = `/api${u}`;
            }
            if (u.startsWith('/iclock/')) {
                req.url = `/api${u}`;
            }
            next();
        });
        httpServer.use(['/api/iclock', '/iclock'], express.text({ type: () => true, limit: '5mb' }));
    }
    app.useGlobalPipes(new common_1.ValidationPipe({
        transform: true,
        transformOptions: {
            enableImplicitConversion: true,
        },
    }));
    const productionOrigins = [
        'https://divino.sinergydigital.mx',
    ];
    const localDevOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
    let selfInvoicePortalOrigin = null;
    try {
        const portalBase = process.env.SELF_INVOICE_PORTAL_BASE_URL?.trim();
        if (portalBase) {
            selfInvoicePortalOrigin = new URL(portalBase).origin;
        }
    }
    catch {
        selfInvoicePortalOrigin = null;
    }
    app.enableCors({
        origin: (origin, callback) => {
            if (!origin) {
                callback(null, true);
                return;
            }
            if (process.env.NODE_ENV !== 'production' && localDevOriginPattern.test(origin)) {
                callback(null, true);
                return;
            }
            if (productionOrigins.includes(origin) ||
                origin === selfInvoicePortalOrigin ||
                (0, public_leads_config_1.allPublicLeadOrigins)().includes(origin) ||
                /^https:\/\/([a-z0-9-]+\.)?sinergydigital\.mx$/.test(origin)) {
                callback(null, true);
                return;
            }
            callback(new Error(`Origin ${origin} not allowed by CORS`));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: [
            'Content-Type',
            'Authorization',
            'X-Requested-With',
            'Accept',
            'Origin',
            'X-Tenant-ID',
            'Cache-Control',
            'Pragma',
            'Expires',
        ],
        exposedHeaders: ['Authorization', 'Content-Disposition'],
        preflightContinue: false,
        optionsSuccessStatus: 204,
    });
    app.setGlobalPrefix('api');
    (0, swagger_setup_1.setupSwagger)(app);
    const port = Number(process.env.APP_PORT) || 3000;
    console.log(`[BOOTSTRAP] Starting server on port ${port}...`);
    await app.listen(port);
    console.log(`[BOOTSTRAP] Server is running on port ${port}`);
}
bootstrap().catch(err => {
    console.error('[BOOTSTRAP] Error starting server:', err);
    process.exit(1);
});
//# sourceMappingURL=main.js.map