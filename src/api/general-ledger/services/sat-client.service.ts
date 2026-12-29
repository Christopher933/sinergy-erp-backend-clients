import { Injectable } from '@nestjs/common';
import axios from 'axios';
import type { SatCredential } from '../utils/sat-credential.util';
import {
  authMessage,
  DownloadQuery,
  packageMessage,
  readFault,
  readPackage,
  readRequest,
  readToken,
  readVerify,
  requestMessage,
  verifyMessage,
  VerifyResult,
} from '../utils/sat-messages.util';

const REQUESTS = 'https://cfdidescargamasivasolicitud.clouda.sat.gob.mx';
const PACKAGES = 'https://cfdidescargamasiva.clouda.sat.gob.mx';
const ACTION = 'http://DescargaMasivaTerceros.sat.gob.mx';

/** Un rechazo de la e.firma: no sirve reintentar hasta que la empresa la cambie. */
export class SatCredentialError extends Error {}

const CREDENTIAL_ERRORS: Record<string, string> = {
  '300': 'El SAT no reconoció la e.firma',
  '303': 'La e.firma no es del RFC de la empresa',
  '304': 'La e.firma está vencida o revocada',
  '305': 'El SAT rechazó el certificado de la e.firma',
};

/** Servicio de descarga masiva del SAT (v1.5): se pide un periodo, se espera y se bajan los paquetes. */
@Injectable()
export class SatClientService {
  async authenticate(credential: SatCredential): Promise<string> {
    const xml = await this.post(
      `${REQUESTS}/Autenticacion/Autenticacion.svc`,
      'http://DescargaMasivaTerceros.gob.mx/IAutenticacion/Autentica',
      authMessage(credential),
    );
    const token = readToken(xml);
    if (!token) throw new SatCredentialError('El SAT no aceptó la e.firma. Revisa que esté vigente');
    return token;
  }

  async request(credential: SatCredential, token: string, query: DownloadQuery) {
    const xml = await this.post(
      `${REQUESTS}/SolicitaDescargaService.svc`,
      `${ACTION}/ISolicitaDescargaService/SolicitaDescargaRecibidos`,
      requestMessage(credential, query),
      token,
    );
    const result = readRequest(xml);
    assertCredential(result.code);
    return result;
  }

  async verify(credential: SatCredential, token: string, requestId: string): Promise<VerifyResult> {
    const xml = await this.post(
      `${REQUESTS}/VerificaSolicitudDescargaService.svc`,
      `${ACTION}/IVerificaSolicitudDescargaService/VerificaSolicitudDescarga`,
      verifyMessage(credential, requestId),
      token,
    );
    const result = readVerify(xml);
    assertCredential(result.code);
    return result;
  }

  async package(credential: SatCredential, token: string, packageId: string): Promise<Buffer> {
    const xml = await this.post(
      `${PACKAGES}/DescargaMasivaService.svc`,
      `${ACTION}/IDescargaMasivaTercerosService/Descargar`,
      packageMessage(credential, packageId),
      token,
    );
    const result = readPackage(xml);
    assertCredential(result.code);
    if (!result.zip) throw new Error(result.message || 'El SAT no entregó el paquete');
    return result.zip;
  }

  private async post(url: string, action: string, body: string, token?: string): Promise<string> {
    const response = await axios.post<string>(url, body, {
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: action,
        ...(token ? { Authorization: `WRAP access_token="${token}"` } : {}),
      },
      responseType: 'text',
      timeout: 120_000,
      maxContentLength: 300 * 1024 * 1024,
      // Un error SOAP llega como 500 con su explicación.
      validateStatus: () => true,
    });
    const xml = String(response.data ?? '');
    if (response.status >= 400) {
      const fault = readFault(xml);
      if (!token && fault) throw new SatCredentialError('El SAT no aceptó la e.firma. Revisa que esté vigente');
      throw new Error(fault ? `El SAT respondió: ${fault}`.slice(0, 250) : `El servicio del SAT no está disponible (${response.status})`);
    }
    return xml;
  }
}

function assertCredential(code: string): void {
  if (CREDENTIAL_ERRORS[code]) throw new SatCredentialError(CREDENTIAL_ERRORS[code]);
}
