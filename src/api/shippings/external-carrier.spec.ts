import { BadRequestException } from '@nestjs/common';
import { ShippingsService } from './shippings.service';
import { CartaPorteService } from './services/carta-porte.service';
import { DriverNoticesService } from './services/driver-notices.service';
import {
  ExternalCartaPorteService,
  assertCartaPorteXml,
  extractCfdiUuid,
} from './services/external-carta-porte.service';
import { TrucksService } from '../trucks/trucks.service';

/** Unidad externa (transportista contratado): sin carta porte propia, chofer opcional. */
describe('Unidad externa en envíos', () => {
  const service = Object.create(ShippingsService.prototype) as ShippingsService;
  const priv = service as unknown as {
    carrierFromTruck: (t: unknown) => unknown;
    resolveCrewDriver: (id: string | null, external: boolean, tenant: string) => Promise<unknown>;
    getDriver: (id: string) => Promise<unknown>;
  };

  it('unidad propia: el envío no lleva datos de transportista', () => {
    expect(priv.carrierFromTruck({ id: 't', name: 'Camión 1', is_external: false })).toEqual({
      is_external_carrier: false,
      external_carrier_name: null,
      external_carrier_rfc: null,
    });
  });

  it('unidad externa: copia nombre y RFC del transportista (acepta 1 de MySQL)', () => {
    expect(
      priv.carrierFromTruck({ name: 'Externo 1', is_external: 1, external_carrier_name: 'Fletes del Pacífico', external_carrier_rfc: 'FPA010101AB1' }),
    ).toEqual({ is_external_carrier: true, external_carrier_name: 'Fletes del Pacífico', external_carrier_rfc: 'FPA010101AB1' });
    expect(priv.carrierFromTruck({ name: 'Externo 1', is_external: true })).toMatchObject({ external_carrier_name: 'Externo 1' });
  });

  it('el chofer es obligatorio con unidad propia y opcional con externa', async () => {
    priv.getDriver = async (id: string) => ({ id });
    await expect(priv.resolveCrewDriver(null, false, 't')).rejects.toThrow('Selecciona un chofer');
    await expect(priv.resolveCrewDriver(null, true, 't')).resolves.toBeNull();
    await expect(priv.resolveCrewDriver('d-1', true, 't')).resolves.toEqual({ id: 'd-1' });
  });

  it('la carta porte no se timbra: la emite el transportista', async () => {
    const cartaPorte = Object.create(CartaPorteService.prototype) as CartaPorteService;
    (cartaPorte as unknown as { load: () => Promise<unknown> }).load = async () => ({
      id: 's-1',
      status: 'Creado',
      is_external_carrier: true,
    });
    await expect(cartaPorte.stamp('s-1', 't-1', 1000)).rejects.toThrow('transportista externo');
  });

  it('no avisa a nadie cuando el envío no tiene chofer', async () => {
    const save = jest.fn();
    const notices = new DriverNoticesService(
      { save, create: (v: unknown) => v } as never,
      { emitToTenant: jest.fn() } as never,
    );
    await notices.notify('t-1', { driverId: null, kind: 'trip_removed', message: 'x' } as never);
    expect(save).not.toHaveBeenCalled();
  });
});

describe('Unidad externa en el catálogo', () => {
  const trucks = Object.create(TrucksService.prototype) as TrucksService;
  const sanitize = (dto: Record<string, unknown>, current = false, name: string | null = null) => {
    (trucks as unknown as { sanitizeExternal: (d: unknown, c: boolean, n: string | null) => void }).sanitizeExternal(dto, current, name);
    return dto;
  };

  it('exige el nombre del transportista y normaliza el RFC', () => {
    expect(() => sanitize({ is_external: true, external_carrier_name: ' ' })).toThrow(BadRequestException);
    expect(sanitize({ is_external: true, external_carrier_name: ' Fletes X ', external_carrier_rfc: 'fpa010101ab1' })).toMatchObject({
      external_carrier_name: 'Fletes X',
      external_carrier_rfc: 'FPA010101AB1',
    });
    expect(() => sanitize({ is_external: true, external_carrier_name: 'Fletes X', external_carrier_rfc: 'ABC' })).toThrow('RFC');
  });

  it('al dejar de ser externa limpia los datos del transportista', () => {
    expect(sanitize({ is_external: false, external_carrier_name: 'Fletes X' }, true, 'Fletes X')).toMatchObject({
      external_carrier_name: null,
      external_carrier_rfc: null,
    });
  });
});

describe('Carta porte del transportista', () => {
  const XML =
    '<?xml version="1.0"?><cfdi:Comprobante xmlns:cfdi="x"><cfdi:Complemento><cartaporte31:CartaPorte Version="3.1"/>' +
    '<tfd:TimbreFiscalDigital Version="1.1" UUID="ab12cd34-0000-4000-8000-1234567890ef" FechaTimbrado="2026-12-28T10:00:00"/></cfdi:Complemento></cfdi:Comprobante>';

  it('lee el folio fiscal del timbre', () => {
    expect(extractCfdiUuid(XML)).toBe('AB12CD34-0000-4000-8000-1234567890EF');
    expect(extractCfdiUuid('<cfdi:Comprobante/>')).toBeNull();
  });

  it('rechaza un XML sin complemento Carta Porte', () => {
    expect(() => assertCartaPorteXml('<cfdi:Comprobante/>')).toThrow('Carta Porte');
    expect(() => assertCartaPorteXml('<factura/>')).toThrow('no es un CFDI');
    expect(() => assertCartaPorteXml(XML)).not.toThrow();
  });

  const build = (shipping: Record<string, unknown>) => {
    const update = jest.fn();
    const upload = jest.fn().mockResolvedValue('key/new');
    const svc = new ExternalCartaPorteService(
      { findOne: jest.fn().mockResolvedValue({ id: 's-1', tenant_id: 't-1', folio: 'F-1', ...shipping }), update } as never,
      { uploadEntityFile: upload, deleteFile: jest.fn().mockResolvedValue(undefined) } as never,
    );
    return { svc, update, upload };
  };
  const pdf = { buffer: Buffer.from('%PDF-1.7 ...'), size: 20, originalname: 'cp.pdf' } as Express.Multer.File;

  it('solo se sube en viajes con unidad externa', async () => {
    const { svc } = build({ is_external_carrier: false, status: 'Creado' });
    await expect(svc.upload('s-1', 't-1', 'u-1', { pdf })).rejects.toThrow('unidad externa');
  });

  it('guarda PDF y XML con el folio fiscal', async () => {
    const { svc, update, upload } = build({ is_external_carrier: true, status: 'En Ruta' });
    const xml = { buffer: Buffer.from(XML), size: XML.length, originalname: 'cp.xml' } as Express.Multer.File;
    await svc.upload('s-1', 't-1', 'u-1', { pdf, xml });
    expect(upload).toHaveBeenCalledTimes(2);
    expect(update.mock.calls[0][1]).toMatchObject({
      external_carta_porte_pdf: 'key/new',
      external_carta_porte_xml: 'key/new',
      external_carta_porte_uuid: 'AB12CD34-0000-4000-8000-1234567890EF',
      external_carta_porte_uploaded_by: 'u-1',
    });
  });

  it('rechaza un PDF que no es PDF', async () => {
    const { svc } = build({ is_external_carrier: true, status: 'Creado' });
    const fake = { buffer: Buffer.from('hola'), size: 4, originalname: 'x.pdf' } as Express.Multer.File;
    await expect(svc.upload('s-1', 't-1', 'u-1', { pdf: fake })).rejects.toThrow('PDF no es válido');
  });
});
