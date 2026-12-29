"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readCertificate = readCertificate;
exports.openCredential = openCredential;
const crypto_1 = require("crypto");
const subjectValue = (subject, name) => new RegExp(`^${name}=(.*)$`, 'im').exec(subject)?.[1].trim() ?? '';
const issuerName = (issuer) => issuer
    .split('\n')
    .map((part) => part.replace(/=(.*)$/, (_, value) => `=${value.replace(/([,+"\\<>;])/g, '\\$1')}`))
    .join(',');
function readCertificate(file) {
    let x509;
    try {
        x509 = new crypto_1.X509Certificate(file);
    }
    catch {
        throw new Error('El archivo .cer no es un certificado válido');
    }
    if (subjectValue(x509.subject, 'OU')) {
        throw new Error('Ese es el sello digital para facturar. Aquí se necesita la e.firma de la empresa');
    }
    const rfc = subjectValue(x509.subject, 'x500UniqueIdentifier').split('/')[0].trim().toUpperCase();
    if (!/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(rfc))
        throw new Error('El certificado no trae el RFC de la empresa');
    return {
        rfc,
        base64: x509.raw.toString('base64'),
        serial: BigInt(`0x${x509.serialNumber}`).toString(),
        issuer: issuerName(x509.issuer),
        expires_on: new Date(x509.validTo).toISOString().slice(0, 10),
        x509,
    };
}
function openCredential(certificate, privateKey, password) {
    const cer = readCertificate(certificate);
    let key;
    try {
        key = privateKey.includes('-----BEGIN')
            ? (0, crypto_1.createPrivateKey)({ key: privateKey, format: 'pem', passphrase: password })
            : (0, crypto_1.createPrivateKey)({ key: privateKey, format: 'der', type: 'pkcs8', passphrase: password });
    }
    catch {
        throw new Error('La contraseña no abre el archivo .key');
    }
    if (!cer.x509.checkPrivateKey(key))
        throw new Error('El .cer y el .key no son de la misma e.firma');
    return { ...cer, key };
}
//# sourceMappingURL=sat-credential.util.js.map