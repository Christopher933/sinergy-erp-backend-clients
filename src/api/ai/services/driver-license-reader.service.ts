import { BadRequestException, Injectable } from '@nestjs/common';
import { AiClientService, AiImageMediaType } from './ai-client.service';
import {
  DRIVER_LICENSE_INSTRUCTIONS,
  DRIVER_LICENSE_SCHEMA,
  DriverLicenseRaw,
  DriverLicenseReading,
  normalizeDriverLicense,
} from '../utils/driver-license.util';

const IMAGE_TYPES: AiImageMediaType[] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
/** Límite de imagen del proveedor (5 MB). La pantalla ya la reduce antes de subirla. */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Logística › Agregar chofer: lee la foto de la licencia (no se guarda la imagen). */
@Injectable()
export class DriverLicenseReaderService {
  constructor(private readonly ai: AiClientService) {}

  async read(tenantId: string, file: Express.Multer.File | undefined): Promise<DriverLicenseReading> {
    if (!file?.buffer?.length) throw new BadRequestException('Sube la foto de la licencia');
    const mediaType = String(file.mimetype || '').toLowerCase() as AiImageMediaType;
    if (!IMAGE_TYPES.includes(mediaType)) {
      throw new BadRequestException('La licencia debe ser una foto JPG, PNG o WEBP');
    }
    if (file.buffer.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('La foto pesa más de 5 MB. Toma otra con menos resolución.');
    }
    const raw = await this.ai.extractFromImage<DriverLicenseRaw>(tenantId, {
      imageBase64: file.buffer.toString('base64'),
      mediaType,
      instructions: DRIVER_LICENSE_INSTRUCTIONS,
      schema: DRIVER_LICENSE_SCHEMA,
    });
    return normalizeDriverLicense(raw);
  }
}
