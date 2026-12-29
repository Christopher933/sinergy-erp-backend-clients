"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readToken = exports.readFault = exports.packageMessage = exports.verifyMessage = exports.requestMessage = void 0;
exports.authMessage = authMessage;
exports.signedMessage = signedMessage;
exports.readRequest = readRequest;
exports.readVerify = readVerify;
exports.readPackage = readPackage;
const crypto_1 = require("crypto");
const sat_files_util_1 = require("./sat-files.util");
const WSS = 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss';
const DSIG = 'http://www.w3.org/2000/09/xmldsig#';
const C14N = 'http://www.w3.org/2001/10/xml-exc-c14n#';
const DES = 'http://DescargaMasivaTerceros.sat.gob.mx';
function authMessage(credential, now = new Date(), tokenId = `uuid-${(0, crypto_1.randomUUID)()}-1`) {
    const created = stamp(now);
    const expires = stamp(new Date(now.getTime() + 5 * 60_000));
    const times = `<u:Created>${created}</u:Created><u:Expires>${expires}</u:Expires></u:Timestamp>`;
    const keyInfo = `<KeyInfo><o:SecurityTokenReference><o:Reference URI="#${tokenId}" ValueType="${WSS}-x509-token-profile-1.0#X509v3"/>` +
        '</o:SecurityTokenReference></KeyInfo>';
    const signature = sign(credential, `<u:Timestamp xmlns:u="${WSS}-wssecurity-utility-1.0.xsd" u:Id="_0">${times}`, '#_0', keyInfo);
    return (`<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:u="${WSS}-wssecurity-utility-1.0.xsd"><s:Header>` +
        `<o:Security xmlns:o="${WSS}-wssecurity-secext-1.0.xsd" s:mustUnderstand="1"><u:Timestamp u:Id="_0">${times}` +
        `<o:BinarySecurityToken u:Id="${tokenId}" ValueType="${WSS}-x509-token-profile-1.0#X509v3" EncodingType="${WSS}-soap-message-security-1.0#Base64Binary">` +
        `${credential.base64}</o:BinarySecurityToken>${signature}</o:Security></s:Header>` +
        '<s:Body><Autentica xmlns="http://DescargaMasivaTerceros.gob.mx"/></s:Body></s:Envelope>');
}
const requestMessage = (credential, query) => signedMessage(credential, 'SolicitaDescargaRecibidos', 'solicitud', {
    EstadoComprobante: query.kind === 'invoices' ? 'Vigente' : 'Cancelado',
    FechaFinal: query.to,
    FechaInicial: query.from,
    RfcReceptor: credential.rfc,
    RfcSolicitante: credential.rfc,
    TipoSolicitud: query.kind === 'invoices' ? 'CFDI' : 'Metadata',
});
exports.requestMessage = requestMessage;
const verifyMessage = (credential, requestId) => signedMessage(credential, 'VerificaSolicitudDescarga', 'solicitud', {
    IdSolicitud: requestId,
    RfcSolicitante: credential.rfc,
});
exports.verifyMessage = verifyMessage;
const packageMessage = (credential, packageId) => signedMessage(credential, 'PeticionDescargaMasivaTercerosEntrada', 'peticionDescarga', {
    IdPaquete: packageId,
    RfcSolicitante: credential.rfc,
});
exports.packageMessage = packageMessage;
function signedMessage(credential, operation, node, values) {
    const attributes = Object.entries(values)
        .map(([name, value]) => ` ${name}="${(0, sat_files_util_1.escapeXml)(value)}"`)
        .join('');
    const signature = sign(credential, `<des:${operation} xmlns:des="${DES}"><des:${node}${attributes}></des:${node}></des:${operation}>`);
    return (`<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:des="${DES}" xmlns:xd="${DSIG}"><s:Header/><s:Body>` +
        `<des:${operation}><des:${node}${attributes}>${signature}</des:${node}></des:${operation}></s:Body></s:Envelope>`);
}
function sign(credential, content, uri = '', keyInfo = certificateInfo(credential)) {
    const digest = (0, crypto_1.createHash)('sha1').update(content).digest('base64');
    const info = `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>` +
        `<SignatureMethod Algorithm="${DSIG}rsa-sha1"></SignatureMethod>` +
        `<Reference URI="${uri}"><Transforms><Transform Algorithm="${C14N}"></Transform></Transforms>` +
        `<DigestMethod Algorithm="${DSIG}sha1"></DigestMethod><DigestValue>${digest}</DigestValue></Reference></SignedInfo>`;
    const value = (0, crypto_1.createSign)('RSA-SHA1').update(`<SignedInfo xmlns="${DSIG}">${info}`).sign(credential.key, 'base64');
    return `<Signature xmlns="${DSIG}"><SignedInfo>${info}<SignatureValue>${value}</SignatureValue>${keyInfo}</Signature>`;
}
const certificateInfo = (credential) => `<KeyInfo><X509Data><X509IssuerSerial><X509IssuerName>${(0, sat_files_util_1.escapeXml)(credential.issuer)}</X509IssuerName>` +
    `<X509SerialNumber>${credential.serial}</X509SerialNumber></X509IssuerSerial>` +
    `<X509Certificate>${credential.base64}</X509Certificate></X509Data></KeyInfo>`;
const stamp = (date) => date.toISOString();
const tag = (xml, name) => new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>`, 'i').exec(xml)?.[0] ?? '';
const attribute = (source, name) => new RegExp(`\\b${name}="([^"]*)"`).exec(source)?.[1] ?? '';
const texts = (xml, name) => [...xml.matchAll(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>/]*>([^<]*)<`, 'gi'))].map((match) => match[1].trim());
const readFault = (xml) => texts(xml, 'faultstring')[0] ?? null;
exports.readFault = readFault;
const readToken = (xml) => texts(xml, 'AutenticaResult')[0] ?? '';
exports.readToken = readToken;
function readRequest(xml) {
    const result = tag(xml, 'SolicitaDescargaRecibidosResult');
    return {
        id: attribute(result, 'IdSolicitud'),
        code: attribute(result, 'CodEstatus'),
        message: attribute(result, 'Mensaje'),
    };
}
function readVerify(xml) {
    const result = tag(xml, 'VerificaSolicitudDescargaResult');
    return {
        code: attribute(result, 'CodEstatus'),
        state: Number(attribute(result, 'EstadoSolicitud') || 0),
        state_code: attribute(result, 'CodigoEstadoSolicitud'),
        count: Number(attribute(result, 'NumeroCFDIs') || 0),
        packages: texts(xml, 'IdsPaquetes').filter(Boolean),
        message: attribute(result, 'Mensaje'),
    };
}
function readPackage(xml) {
    const header = tag(xml, 'respuesta');
    const start = xml.indexOf('<Paquete>');
    const end = start < 0 ? -1 : xml.indexOf('</Paquete>', start);
    const content = end < 0 ? '' : xml.slice(start + 9, end);
    return {
        code: attribute(header, 'CodEstatus'),
        message: attribute(header, 'Mensaje'),
        zip: content ? Buffer.from(content, 'base64') : null,
    };
}
//# sourceMappingURL=sat-messages.util.js.map