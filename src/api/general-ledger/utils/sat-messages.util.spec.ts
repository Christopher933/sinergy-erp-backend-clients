import { createHash, generateKeyPairSync, verify } from 'crypto';
import type { SatCredential } from './sat-credential.util';
import { authMessage, readFault, readPackage, readRequest, readToken, readVerify, requestMessage } from './sat-messages.util';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const credential = {
  rfc: 'EKU9003173C9',
  base64: 'Q0VS',
  serial: '123',
  issuer: 'CN=AC & UAT,O=SAT',
  key: privateKey,
} as unknown as SatCredential;
const DSIG = 'http://www.w3.org/2000/09/xmldsig#';
const text = (xml: string, tag: string) => new RegExp(`<${tag}>([^<]*)<`).exec(xml)![1];

describe('mensajes del servicio de descarga del SAT', () => {
  it('pide los XML vigentes recibidos con los atributos en orden alfabético', () => {
    const xml = requestMessage(credential, { kind: 'invoices', from: '2026-12-01T00:00:00', to: '2026-12-31T23:59:59' });
    expect(xml).toContain(
      '<des:solicitud EstadoComprobante="Vigente" FechaFinal="2026-12-31T23:59:59" FechaInicial="2026-12-01T00:00:00" ' +
        'RfcReceptor="EKU9003173C9" RfcSolicitante="EKU9003173C9" TipoSolicitud="CFDI">',
    );
    expect(xml).toContain('<X509IssuerName>CN=AC &amp; UAT,O=SAT</X509IssuerName>');
  });

  it('firma el contenido canónico', () => {
    const xml = requestMessage(credential, { kind: 'cancelled', from: '2026-12-01T00:00:00', to: '2026-12-31T23:59:59' });
    const node = /<des:solicitud [^>]*>/.exec(xml)![0];
    const content =
      '<des:SolicitaDescargaRecibidos xmlns:des="http://DescargaMasivaTerceros.sat.gob.mx">' +
      `${node}</des:solicitud></des:SolicitaDescargaRecibidos>`;
    expect(text(xml, 'DigestValue')).toBe(createHash('sha1').update(content).digest('base64'));
    const info = /<SignedInfo>.*<\/SignedInfo>/.exec(xml)![0].replace('<SignedInfo>', `<SignedInfo xmlns="${DSIG}">`);
    expect(verify('RSA-SHA1', Buffer.from(info), publicKey, Buffer.from(text(xml, 'SignatureValue'), 'base64'))).toBe(true);
  });

  it('el permiso dura cinco minutos', () => {
    const xml = authMessage(credential, new Date('2026-12-29T10:00:00.000Z'), 'token');
    expect(xml).toContain('<u:Created>2026-12-29T10:00:00.000Z</u:Created><u:Expires>2026-12-29T10:05:00.000Z</u:Expires>');
  });

  it('lee las respuestas', () => {
    expect(readToken('<r><AutenticaResult>abc</AutenticaResult></r>')).toBe('abc');
    expect(readFault('<s:Fault><faultstring xml:lang="en">No</faultstring></s:Fault>')).toBe('No');
    expect(
      readRequest('<SolicitaDescargaRecibidosResult IdSolicitud="id-1" CodEstatus="5000" Mensaje="Solicitud Aceptada"/>'),
    ).toEqual({ id: 'id-1', code: '5000', message: 'Solicitud Aceptada' });
    expect(
      readVerify(
        '<VerificaSolicitudDescargaResult CodEstatus="5000" EstadoSolicitud="3" CodigoEstadoSolicitud="5000" NumeroCFDIs="2" Mensaje="ok">' +
          '<IdsPaquetes>a_01</IdsPaquetes><IdsPaquetes>a_02</IdsPaquetes></VerificaSolicitudDescargaResult>',
      ),
    ).toMatchObject({ state: 3, state_code: '5000', count: 2, packages: ['a_01', 'a_02'] });
    expect(readPackage('<h:respuesta CodEstatus="5000" Mensaje="ok"/><Paquete>aG9sYQ==</Paquete>').zip?.toString()).toBe('hola');
    expect(readPackage('<h:respuesta CodEstatus="5008" Mensaje="Máximo de descargas"/><Paquete/>').zip).toBeNull();
  });
});
