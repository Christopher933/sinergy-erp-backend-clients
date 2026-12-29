"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SatClientService = exports.SatCredentialError = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
const sat_messages_util_1 = require("../utils/sat-messages.util");
const REQUESTS = 'https://cfdidescargamasivasolicitud.clouda.sat.gob.mx';
const PACKAGES = 'https://cfdidescargamasiva.clouda.sat.gob.mx';
const ACTION = 'http://DescargaMasivaTerceros.sat.gob.mx';
class SatCredentialError extends Error {
}
exports.SatCredentialError = SatCredentialError;
const CREDENTIAL_ERRORS = {
    '300': 'El SAT no reconoció la e.firma',
    '303': 'La e.firma no es del RFC de la empresa',
    '304': 'La e.firma está vencida o revocada',
    '305': 'El SAT rechazó el certificado de la e.firma',
};
let SatClientService = class SatClientService {
    async authenticate(credential) {
        const xml = await this.post(`${REQUESTS}/Autenticacion/Autenticacion.svc`, 'http://DescargaMasivaTerceros.gob.mx/IAutenticacion/Autentica', (0, sat_messages_util_1.authMessage)(credential));
        const token = (0, sat_messages_util_1.readToken)(xml);
        if (!token)
            throw new SatCredentialError('El SAT no aceptó la e.firma. Revisa que esté vigente');
        return token;
    }
    async request(credential, token, query) {
        const xml = await this.post(`${REQUESTS}/SolicitaDescargaService.svc`, `${ACTION}/ISolicitaDescargaService/SolicitaDescargaRecibidos`, (0, sat_messages_util_1.requestMessage)(credential, query), token);
        const result = (0, sat_messages_util_1.readRequest)(xml);
        assertCredential(result.code);
        return result;
    }
    async verify(credential, token, requestId) {
        const xml = await this.post(`${REQUESTS}/VerificaSolicitudDescargaService.svc`, `${ACTION}/IVerificaSolicitudDescargaService/VerificaSolicitudDescarga`, (0, sat_messages_util_1.verifyMessage)(credential, requestId), token);
        const result = (0, sat_messages_util_1.readVerify)(xml);
        assertCredential(result.code);
        return result;
    }
    async package(credential, token, packageId) {
        const xml = await this.post(`${PACKAGES}/DescargaMasivaService.svc`, `${ACTION}/IDescargaMasivaTercerosService/Descargar`, (0, sat_messages_util_1.packageMessage)(credential, packageId), token);
        const result = (0, sat_messages_util_1.readPackage)(xml);
        assertCredential(result.code);
        if (!result.zip)
            throw new Error(result.message || 'El SAT no entregó el paquete');
        return result.zip;
    }
    async post(url, action, body, token) {
        const response = await axios_1.default.post(url, body, {
            headers: {
                'Content-Type': 'text/xml; charset=utf-8',
                SOAPAction: action,
                ...(token ? { Authorization: `WRAP access_token="${token}"` } : {}),
            },
            responseType: 'text',
            timeout: 120_000,
            maxContentLength: 300 * 1024 * 1024,
            validateStatus: () => true,
        });
        const xml = String(response.data ?? '');
        if (response.status >= 400) {
            const fault = (0, sat_messages_util_1.readFault)(xml);
            if (!token && fault)
                throw new SatCredentialError('El SAT no aceptó la e.firma. Revisa que esté vigente');
            throw new Error(fault ? `El SAT respondió: ${fault}`.slice(0, 250) : `El servicio del SAT no está disponible (${response.status})`);
        }
        return xml;
    }
};
exports.SatClientService = SatClientService;
exports.SatClientService = SatClientService = __decorate([
    (0, common_1.Injectable)()
], SatClientService);
function assertCredential(code) {
    if (CREDENTIAL_ERRORS[code])
        throw new SatCredentialError(CREDENTIAL_ERRORS[code]);
}
//# sourceMappingURL=sat-client.service.js.map