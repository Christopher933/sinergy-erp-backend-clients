import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';

/**
 * Cifra la llave de IA de cada organización (aes-256-gcm con ENCRYPTION_KEY).
 * Mismo formato que EncryptionService de integraciones (iv:authTag:data), pero la clave se lee
 * al usarla: si falta, falla solo esta función y no el arranque del servidor.
 */
@Injectable()
export class AiSecretCipherService {
  private readonly algorithm = 'aes-256-gcm';

  encrypt(plain: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.key(), iv);
    const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${encrypted.toString('hex')}`;
  }

  decrypt(value: string): string {
    const parts = String(value || '').split(':');
    if (parts.length !== 3) {
      throw new InternalServerErrorException('No se pudo leer la llave de IA guardada. Vuelve a escribirla.');
    }
    try {
      const decipher = crypto.createDecipheriv(this.algorithm, this.key(), Buffer.from(parts[0], 'hex'));
      decipher.setAuthTag(Buffer.from(parts[1], 'hex'));
      return Buffer.concat([decipher.update(Buffer.from(parts[2], 'hex')), decipher.final()]).toString('utf8');
    } catch {
      throw new InternalServerErrorException('No se pudo leer la llave de IA guardada. Vuelve a escribirla.');
    }
  }

  private key(): Buffer {
    const key = Buffer.from(process.env.ENCRYPTION_KEY ?? '', 'hex');
    if (key.length !== 32) {
      throw new InternalServerErrorException('El servidor no tiene configurado el cifrado de llaves.');
    }
    return key;
  }
}
