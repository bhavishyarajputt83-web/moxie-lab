import { describe, expect, it } from 'vitest';
import { DEFAULTS, PRESETS, cellCapMolPerHour, faradayMolPerHour, feedMolPerHour, simulate, toCsv } from '../src/model/sim';
import { STR } from '../src/i18n/strings';

describe('MOXIE model', () => {
  it('conserves mass: CO2 = O2 + CO', () => {
    const r = simulate({ ...DEFAULTS, durationSols: 7 });
    expect(r.massBalanceErrorKg).toBeLessThan(1e-9);
    expect(r.o2Kg).toBeGreaterThan(0);
  });
  it('zero power => zero production', () => {
    expect(simulate({ ...DEFAULTS, powerW: 0 }).o2Kg).toBe(0);
    expect(simulate({ ...DEFAULTS, on: false }).o2Kg).toBe(0);
  });
  it('feed cap respected', () => {
    const i = { ...DEFAULTS, powerW: 100000, cellCount: 400, cellAreaCm2: 500 };
    const r = simulate(i);
    const maxMolH = (feedMolPerHour(i) * i.conversionCap) / 2;
    expect(r.peakRateGh).toBeLessThanOrEqual(maxMolH * 31.998 + 1e-9);
  });
  it('Faraday conversion: 4 electrons per O2', () => {
    // 4*F coulombs at 1V, 100% eff, for 1 hour => power = 4F/3600 W gives 1 mol/h
    const p = (4 * 96485.33212) / 3600;
    expect(faradayMolPerHour(p, 1, 1)).toBeCloseTo(1, 6);
    expect(cellCapMolPerHour(DEFAULTS)).toBeGreaterThan(0);
  });
  it('dust reduces feed and production', () => {
    const clean = simulate({ ...DEFAULTS, dust: 0 });
    const dusty = simulate({ ...DEFAULTS, dust: 0.95 });
    expect(feedMolPerHour({ ...DEFAULTS, dust: 0.95 })).toBeLessThan(feedMolPerHour({ ...DEFAULTS, dust: 0 }));
    expect(dusty.o2Kg).toBeLessThan(clean.o2Kg);
  });
  it('deterministic repeatability', () => {
    const a = simulate(PRESETS[1].inputs as typeof DEFAULTS);
    const b = simulate(PRESETS[1].inputs as typeof DEFAULTS);
    expect(a).toEqual(b);
  });
  it('historic preset near historic peak ~12 g/h', () => {
    const r = simulate({ ...DEFAULTS, ...PRESETS[0].inputs });
    expect(r.peakRateGh).toBeGreaterThan(6);
    expect(r.peakRateGh).toBeLessThan(20);
  });
  it('scaled preset produces far more (hypothetical)', () => {
    const r = simulate({ ...DEFAULTS, ...PRESETS[1].inputs });
    expect(r.o2KgPerSol).toBeGreaterThan(5);
  });
  it('cold stack produces nothing', () => {
    expect(simulate({ ...DEFAULTS, stackTempC: 500 }).o2Kg).toBe(0);
  });
  it('CSV export has units header and rows', () => {
    const csv = toCsv(DEFAULTS, simulate(DEFAULTS));
    expect(csv).toContain('o2_rate_g_per_h');
    expect(csv.split('\n').length).toBeGreaterThan(20);
  });
  it('i18n parity Hindi/English', () => {
    expect(Object.keys(STR.hi).sort()).toEqual(Object.keys(STR.en).sort());
    for (const v of Object.values(STR.hi)) expect(v.length).toBeGreaterThan(0);
  });
});
