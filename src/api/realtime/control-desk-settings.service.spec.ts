import { CONTROL_DESK_SETTING_KEYS, normalizeControlDeskSettings } from './control-desk-settings.service';

describe('normalizeControlDeskSettings', () => {
  it('sin configuración todas las reglas quedan apagadas', () => {
    for (const raw of [undefined, null, '', '{}', 'no es json']) {
      const settings = normalizeControlDeskSettings(raw);
      expect(CONTROL_DESK_SETTING_KEYS.filter((key) => settings[key])).toEqual([]);
    }
  });

  it('Caja no recibe choferes si Facturación antes de salir está apagada', () => {
    expect(normalizeControlDeskSettings({ cash_return: true }).cash_return).toBe(false);
    expect(normalizeControlDeskSettings({ cash_return: true, billing_before_departure: true }).cash_return).toBe(true);
  });

  it('encender las reglas viejas no enciende las nuevas', () => {
    const settings = normalizeControlDeskSettings({ planner_shipments: true, redelivery_on_return: true });
    expect(settings.billing_before_departure).toBe(false);
    expect(settings.cash_return).toBe(false);
    expect(settings.credit_hold).toBe(false);
  });
});
