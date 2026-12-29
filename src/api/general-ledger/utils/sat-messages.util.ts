import { createHash, createSign, randomUUID } from 'crypto';
import type { SatCredential } from './sat-credential.util';
import { escapeXml } from './sat-files.util';

/**
 * Mensajes del servicio de descarga masiva del SAT, versión 1.5.
 * Van firmados con XMLDSig (exc-c14n, SHA-1, como lo pide el SAT); por eso el XML se arma ya canónico y sin espacios.
 */
const WSS = 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss';
const DSIG = 'http://www.w3.org/2000/09/xmldsig#';
const C14N = 'http://www.w3.org/2001/10/xml-exc-c14n#';
const DES = 'http://DescargaMasivaTerceros.sat.gob.mx';

export interface DownloadQuery {
  kind: 'invoices' | 'cancelled';
  /** AAAA-MM-DDTHH:mm:ss, hora del centro. */
  from: string;
  to: string;
}

export function authMessage(credential: SatCredential, now = new Date(), tokenId = `uuid-${randomUUID()}-1`): string {
  const created = stamp(now);
  const expires = stamp(new Date(now.getTime() + 5 * 60_000));
  const times = `<u:Created>${created}</u:Created><u:Expires>${expires}</u:Expires></u:Timestamp>`;
  const keyInfo =
    `<KeyInfo><o:SecurityTokenReference><o:Reference URI="#${tokenId}" ValueType="${WSS}-x509-token-profile-1.0#X509v3"/>` +
    '</o:SecurityTokenReference></KeyInfo>';
  const signature = sign(
    credential,
    `<u:Timestamp xmlns:u="${WSS}-wssecurity-utility-1.0.xsd" u:Id="_0">${times}`,
    '#_0',
    keyInfo,
  );
  return (
    `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:u="${WSS}-wssecurity-utility-1.0.xsd"><s:Header>` +
    `<o:Security xmlns:o="${WSS}-wssecurity-secext-1.0.xsd" s:mustUnderstand="1"><u:Timestamp u:Id="_0">${times}` +
    `<o:BinarySecurityToken u:Id="${tokenId}" ValueType="${WSS}-x509-token-profile-1.0#X509v3" EncodingType="${WSS}-soap-message-security-1.0#Base64Binary">` +
    `${credential.base64}</o:BinarySecurityToken>${signature}</o:Security></s:Header>` +
    '<s:Body><Autentica xmlns="http://DescargaMasivaTerceros.gob.mx"/></s:Body></s:Envelope>'
  );
}

export const requestMessage = (credential: SatCredential, query: DownloadQuery): string =>
  signedMessage(credential, 'SolicitaDescargaRecibidos', 'solicitud', {
    // El SAT valida los atributos en orden alfabético.
    EstadoComprobante: query.kind === 'invoices' ? 'Vigente' : 'Cancelado',
    FechaFinal: query.to,
    FechaInicial: query.from,
    RfcReceptor: credential.rfc,
    RfcSolicitante: credential.rfc,
    TipoSolicitud: query.kind === 'invoices' ? 'CFDI' : 'Metadata',
  });

export const verifyMessage = (credential: SatCredential, requestId: string): string =>
  signedMessage(credential, 'VerificaSolicitudDescarga', 'solicitud', {
    IdSolicitud: requestId,
    RfcSolicitante: credential.rfc,
  });

export const packageMessage = (credential: SatCredential, packageId: string): string =>
  signedMessage(credential, 'PeticionDescargaMasivaTercerosEntrada', 'peticionDescarga', {
    IdPaquete: packageId,
    RfcSolicitante: credential.rfc,
  });

export function signedMessage(
  credential: SatCredential,
  operation: string,
  node: string,
  values: Record<string, string>,
): string {
  const attributes = Object.entries(values)
    .map(([name, value]) => ` ${name}="${escapeXml(value)}"`)
    .join('');
  const signature = sign(
    credential,
    `<des:${operation} xmlns:des="${DES}"><des:${node}${attributes}></des:${node}></des:${operation}>`,
  );
  return (
    `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:des="${DES}" xmlns:xd="${DSIG}"><s:Header/><s:Body>` +
    `<des:${operation}><des:${node}${attributes}>${signature}</des:${node}></des:${operation}></s:Body></s:Envelope>`
  );
}

function sign(credential: SatCredential, content: string, uri = '', keyInfo = certificateInfo(credential)): string {
  const digest = createHash('sha1').update(content).digest('base64');
  const info =
    `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>` +
    `<SignatureMethod Algorithm="${DSIG}rsa-sha1"></SignatureMethod>` +
    `<Reference URI="${uri}"><Transforms><Transform Algorithm="${C14N}"></Transform></Transforms>` +
    `<DigestMethod Algorithm="${DSIG}sha1"></DigestMethod><DigestValue>${digest}</DigestValue></Reference></SignedInfo>`;
  const value = createSign('RSA-SHA1').update(`<SignedInfo xmlns="${DSIG}">${info}`).sign(credential.key, 'base64');
  return `<Signature xmlns="${DSIG}"><SignedInfo>${info}<SignatureValue>${value}</SignatureValue>${keyInfo}</Signature>`;
}

const certificateInfo = (credential: SatCredential): string =>
  `<KeyInfo><X509Data><X509IssuerSerial><X509IssuerName>${escapeXml(credential.issuer)}</X509IssuerName>` +
  `<X509SerialNumber>${credential.serial}</X509SerialNumber></X509IssuerSerial>` +
  `<X509Certificate>${credential.base64}</X509Certificate></X509Data></KeyInfo>`;

const stamp = (date: Date): string => date.toISOString();

const tag = (xml: string, name: string): string => new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>`, 'i').exec(xml)?.[0] ?? '';
const attribute = (source: string, name: string): string => new RegExp(`\\b${name}="([^"]*)"`).exec(source)?.[1] ?? '';
const texts = (xml: string, name: string): string[] =>
  [...xml.matchAll(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>/]*>([^<]*)<`, 'gi'))].map((match) => match[1].trim());

export const readFault = (xml: string): string | null => texts(xml, 'faultstring')[0] ?? null;
export const readToken = (xml: string): string => texts(xml, 'AutenticaResult')[0] ?? '';

export function readRequest(xml: string): { id: string; code: string; message: string } {
  const result = tag(xml, 'SolicitaDescargaRecibidosResult');
  return {
    id: attribute(result, 'IdSolicitud'),
    code: attribute(result, 'CodEstatus'),
    message: attribute(result, 'Mensaje'),
  };
}

export interface VerifyResult {
  code: string;
  /** 1 aceptada · 2 en proceso · 3 lista · 4 error · 5 rechazada · 6 vencida. */
  state: number;
  state_code: string;
  count: number;
  packages: string[];
  message: string;
}

export function readVerify(xml: string): VerifyResult {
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

export function readPackage(xml: string): { code: string; message: string; zip: Buffer | null } {
  const header = tag(xml, 'respuesta');
  // Sin expresión regular: un paquete puede pesar decenas de MB.
  const start = xml.indexOf('<Paquete>');
  const end = start < 0 ? -1 : xml.indexOf('</Paquete>', start);
  const content = end < 0 ? '' : xml.slice(start + 9, end);
  return {
    code: attribute(header, 'CodEstatus'),
    message: attribute(header, 'Mensaje'),
    zip: content ? Buffer.from(content, 'base64') : null,
  };
}
