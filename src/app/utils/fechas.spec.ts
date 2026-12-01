import { FormControl } from '@angular/forms';
import { fechaNacimientoMaxima, mesLocal, hoyLocal, edadMinimaValidator } from './fechas';

describe('local dates', () => {
  it('uses the local day, not the UTC day', () => {
    // 23 Nov 2026 at 9:30 p.m. local time (in UTC it may already be the 24th)
    const night = new Date(2026, 10, 23, 21, 30);
    expect(hoyLocal(night)).toBe('2026-11-23');
    expect(mesLocal(night)).toBe('2026-11');
  });

  it('pads month and day with a zero', () => {
    expect(hoyLocal(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

// Minimum age to use Walletix (18, the same rule as the API)
describe('minimum age', () => {
  it('the latest birth date allowed is today minus 18 years', () => {
    expect(fechaNacimientoMaxima(18, new Date(2026, 10, 30))).toBe('2008-11-30');
  });

  it('on Feb 29 it goes back to Feb 28 when that year is not a leap year', () => {
    expect(fechaNacimientoMaxima(18, new Date(2028, 1, 29))).toBe('2010-02-28');
  });

  it('rejects someone younger than 18 and accepts someone who turns 18 today', () => {
    const validator = edadMinimaValidator(18);
    const limit = fechaNacimientoMaxima(18);
    const dayAfter = new Date(limit + 'T12:00:00');
    dayAfter.setDate(dayAfter.getDate() + 1);
    const tooYoung = `${dayAfter.getFullYear()}-${String(dayAfter.getMonth() + 1).padStart(2, '0')}-${String(dayAfter.getDate()).padStart(2, '0')}`;
    expect(validator(new FormControl(limit))).toBeNull();
    expect(validator(new FormControl(tooYoung))).toEqual({ minAge: 18 });
    expect(validator(new FormControl('2020-01-01'))).toEqual({ minAge: 18 });
    expect(validator(new FormControl(''))).toBeNull(); // "required" reports an empty field
  });
});
