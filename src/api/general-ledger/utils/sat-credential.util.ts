import { createPrivateKey, KeyObject, X509Certificate } from 'crypto';

export interface SatCertificate {
  rfc: string;
  /** DER en base64, como viaja en los mensajes. */
  base64: string;
  /** Número de serie en decimal. */
  serial: string;
  issuer: string;
  /** AAAA-MM-DD. */
  expires_on: string;
  x509: X509Certificate;
}

export interface SatCredential extends SatCertificate {
  key: KeyObject;
}

const subjectValue = (subject: string, name: string): string =>
  new RegExp(`^${name}=(.*)$`, 'im').exec(subject)?.[1].trim() ?? '';

/** «CN=…,O=…» con los signos especiales escapados (RFC 4514). */
const issuerName = (issuer: string): string =>
  issuer
    .split('\n')
    .map((part) => part.replace(/=(.*)$/, (_, value: string) => `=${value.replace(/([,+"\\<>;])/g, '\\$1')}`))
    .join(',');

/** Lee el .cer y comprueba que sea una e.firma. El sello digital no sirve: el SAT no deja bajar facturas con él. */
export function readCertificate(file: Buffer): SatCertificate {
  let x509: X509Certificate;
  try {
    x509 = new X509Certificate(file);
  } catch {
    throw new Error('El archivo .cer no es un certificado válido');
  }
  // Solo los sellos digitales llevan unidad organizacional (la sucursal).
  if (subjectValue(x509.subject, 'OU')) {
    throw new Error('Ese es el sello digital para facturar. Aquí se necesita la e.firma de la empresa');
  }
  const rfc = subjectValue(x509.subject, 'x500UniqueIdentifier').split('/')[0].trim().toUpperCase();
  if (!/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(rfc)) throw new Error('El certificado no trae el RFC de la empresa');
  return {
    rfc,
    base64: x509.raw.toString('base64'),
    serial: BigInt(`0x${x509.serialNumber}`).toString(),
    issuer: issuerName(x509.issuer),
    expires_on: new Date(x509.validTo).toISOString().slice(0, 10),
    x509,
  };
}

/** Une certificado, llave y contraseña. Lanza un mensaje claro si no corresponden. */
export function openCredential(certificate: Buffer, privateKey: Buffer, password: string): SatCredential {
  const cer = readCertificate(certificate);
  let key: KeyObject;
  try {
    key = privateKey.includes('-----BEGIN')
      ? createPrivateKey({ key: privateKey, format: 'pem', passphrase: password })
      : createPrivateKey({ key: privateKey, format: 'der', type: 'pkcs8', passphrase: password });
  } catch {
    throw new Error('La contraseña no abre el archivo .key');
  }
  if (!cer.x509.checkPrivateKey(key)) throw new Error('El .cer y el .key no son de la misma e.firma');
  return { ...cer, key };
}
