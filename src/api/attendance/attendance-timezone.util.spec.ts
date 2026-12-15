import { ATTENDANCE_TIMEZONE_VALUES, deviceOffset, utcOffsetHours } from './attendance-timezone.util';

describe('attendance-timezone.util', () => {
  it('Tijuana cambia con el horario de verano', () => {
    expect(utcOffsetHours('America/Tijuana', new Date('2026-12-15T12:00:00Z'))).toBe(-8);
    expect(utcOffsetHours('America/Tijuana', new Date('2027-07-01T12:00:00Z'))).toBe(-7);
  });

  it('Centro y Sonora no tienen horario de verano', () => {
    expect(utcOffsetHours('America/Mexico_City', new Date('2027-07-01T12:00:00Z'))).toBe(-6);
    expect(utcOffsetHours('America/Hermosillo', new Date('2027-07-01T12:00:00Z'))).toBe(-7);
  });

  it('todas las zonas de la lista se pueden calcular', () => {
    for (const tz of ATTENDANCE_TIMEZONE_VALUES) expect(utcOffsetHours(tz)).not.toBeNull();
  });

  it('zona inválida usa el último desfase enviado', () => {
    expect(deviceOffset({ timezone: 'Nope/Zone', timezone_offset: -6 })).toBe(-6);
  });
});
