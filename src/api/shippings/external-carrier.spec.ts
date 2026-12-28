import { BadRequestException } from '@nestjs/common';
import { ShippingsService } from './shippings.service';
import { CartaPorteService } from './services/carta-porte.service';
import { DriverNoticesService } from './services/driver-notices.service';

/** Envíos con transportista externo: sin unidad ni chofer, sin carta porte propia. */
describe('Transportista externo en envíos', () => {
  const service = Object.create(ShippingsService.prototype) as ShippingsService;
  const fields = (dto: Record<string, unknown>) =>
    (service as unknown as { externalCarrierFields: (d: unknown) => unknown }).externalCarrierFields(dto);

  it('sin la bandera, el envío es con unidad propia y limpia los datos del transportista', () => {
    expect(fields({ external_carrier_name: 'Fletes X' })).toEqual({
      is_external_carrier: false,
      external_carrier_name: null,
      external_carrier_rfc: null,
    });
  });

  it('con la bandera guarda nombre y RFC normalizado', () => {
    expect(
      fields({ is_external_carrier: true, external_carrier_name: '  Fletes del Pacífico ', external_carrier_rfc: 'fpa010101ab1' }),
    ).toEqual({
      is_external_carrier: true,
      external_carrier_name: 'Fletes del Pacífico',
      external_carrier_rfc: 'FPA010101AB1',
    });
  });

  it('el RFC es opcional', () => {
    expect(fields({ is_external_carrier: true, external_carrier_name: 'Fletes X', external_carrier_rfc: '' })).toMatchObject({
      external_carrier_rfc: null,
    });
  });

  it('exige el nombre y un RFC válido si viene', () => {
    expect(() => fields({ is_external_carrier: true, external_carrier_name: ' ' })).toThrow(BadRequestException);
    expect(() =>
      fields({ is_external_carrier: true, external_carrier_name: 'Fletes X', external_carrier_rfc: 'ABC' }),
    ).toThrow('RFC del transportista');
  });

  it('la carta porte se rechaza: la emite el transportista', async () => {
    const cartaPorte = Object.create(CartaPorteService.prototype) as CartaPorteService;
    (cartaPorte as unknown as { load: () => Promise<unknown> }).load = async () => ({
      id: 's-1',
      status: 'Creado',
      is_external_carrier: true,
      driver: null,
      truck: null,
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
