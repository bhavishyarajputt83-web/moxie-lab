// Deterministic educational model of a MOXIE-like solid-oxide electrolysis
// unit converting Martian CO2 to O2:  2CO2 -> 2CO + O2
// All coefficients below are labelled assumptions, not engineering data.

export const FARADAY = 96485.33212; // C/mol e-
export const R_GAS = 8.314462618; // J/(mol K)
export const MOLAR_MASS = { co2: 44.009, co: 28.01, o2: 31.998 } as const; // g/mol
export const CO2_FRACTION = 0.95; // Mars atmosphere, approx (measured)
export const SOL_HOURS = 24.65;

export interface Inputs {
  on: boolean;
  pressurePa: number;      // Mars ambient pressure
  tempC: number;           // Mars ambient temperature
  dust: number;            // 0..1 dust loading
  intakeM3h: number;       // ambient intake volume flow
  compressorRatio: number; // pressure ratio
  stackTempC: number;      // electrolysis stack temperature
  cellCount: number;
  cellAreaCm2: number;
  cellVoltage: number;     // V per cell
  currentDensityCap: number; // A/cm2 assumption cap
  faradaicEff: number;     // 0..1 assumption
  conversionCap: number;   // max fraction of feed CO2 converted, assumption
  purity: number;          // 0..1 O2 purity assumption
  powerW: number;          // available electrical power (solar+battery)
  durationSols: number;
}

export const DEFAULTS: Inputs = {
  on: true, pressurePa: 600, tempC: -63, dust: 0.15, intakeM3h: 4.6,
  compressorRatio: 100, stackTempC: 800, cellCount: 10, cellAreaCm2: 100,
  cellVoltage: 1.0, currentDensityCap: 0.6, faradaicEff: 0.9,
  conversionCap: 0.55, purity: 0.98, powerW: 300, durationSols: 1,
};

export interface Preset { id: string; inputs: Partial<Inputs>; }
export const PRESETS: Preset[] = [
  { id: 'historic', inputs: { ...DEFAULTS } },
  { id: 'scaled', inputs: { pressurePa: 650, tempC: -55, dust: 0.1, intakeM3h: 900, compressorRatio: 120, stackTempC: 820, cellCount: 200, cellAreaCm2: 200, cellVoltage: 1.05, currentDensityCap: 0.8, faradaicEff: 0.92, conversionCap: 0.6, purity: 0.995, powerW: 12000, durationSols: 7 } },
  { id: 'duststorm', inputs: { ...DEFAULTS, dust: 0.92, powerW: 90, tempC: -40, durationSols: 3 } },
  { id: 'night', inputs: { ...DEFAULTS, dust: 0.05, powerW: 220, tempC: -85, durationSols: 1 } },
];

export interface Step {
  hour: number; o2RateGh: number; o2CumulativeKg: number; coCumulativeKg: number;
  co2ConsumedKg: number; powerUsedW: number; energyKwh: number;
  limiting: 'off' | 'feed' | 'power' | 'cells' | 'none';
}
export interface Result {
  steps: Step[]; o2Kg: number; o2KgPerSol: number; coKg: number; co2Kg: number;
  energyKwh: number; avgPowerW: number; peakRateGh: number; purity: number;
  feedMolH: number; heatRejectedKwh: number; limiting: Step['limiting'];
  massBalanceErrorKg: number; runtimeHours: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** CO2 feed in mol/h from ideal gas at Mars ambient conditions.
 *  Dust clogs/reduces effective intake (assumption: up to 60% loss). */
export function feedMolPerHour(i: Inputs): number {
  const tK = i.tempC + 273.15;
  const dustFactor = 1 - 0.6 * clamp01(i.dust);
  const molPerHour = (i.pressurePa * i.intakeM3h * dustFactor) / (R_GAS * tK);
  return molPerHour * CO2_FRACTION;
}

/** Auxiliary power (W): compressor + heater + controls. Assumptions. */
export function auxPowerW(i: Inputs): { compressor: number; heater: number; controls: number; total: number } {
  const dustFactor = 1 - 0.6 * clamp01(i.dust);
  // Isothermal compression work approx: P1*Vdot*ln(ratio)/efficiency
  const vDot = (i.intakeM3h * dustFactor) / 3600; // m3/s
  const compressor = (i.pressurePa * vDot * Math.log(Math.max(1, i.compressorRatio))) / 0.45;
  // Heater keeps stack hot; scales with stack size and temperature lift.
  const heater = i.on ? 6 * i.cellCount * Math.max(0, (i.stackTempC - 600) / 200) + 0.02 * i.cellCount * i.cellAreaCm2 : 0;
  const controls = i.on ? 12 : 2;
  return { compressor, heater, controls, total: compressor + heater + controls };
}

/** Max O2 mol/h from electrical power via Faraday's law.
 *  4 electrons per O2 molecule; energy per mol = 4*F*Vcell/efficiency. */
export function faradayMolPerHour(powerToStackW: number, cellVoltage: number, faradaicEff: number): number {
  if (powerToStackW <= 0 || cellVoltage <= 0) return 0;
  const joulesPerMol = (4 * FARADAY * cellVoltage) / Math.max(0.01, faradaicEff);
  return (powerToStackW * 3600) / joulesPerMol;
}

/** Max O2 mol/h from cell area / current-density cap (series stack:
 *  every cell produces, current is shared). */
export function cellCapMolPerHour(i: Inputs): number {
  const ampsPerCell = i.currentDensityCap * i.cellAreaCm2;
  const molPerSec = (i.cellCount * ampsPerCell * clamp01(i.faradaicEff)) / (4 * FARADAY);
  return molPerSec * 3600;
}

export function simulate(input: Inputs): Result {
  const i = { ...input, dust: clamp01(input.dust), faradaicEff: clamp01(input.faradaicEff), conversionCap: clamp01(input.conversionCap), purity: clamp01(input.purity) };
  const totalHours = Math.max(1, Math.round(i.durationSols * SOL_HOURS));
  const feed = feedMolPerHour(i);
  const aux = auxPowerW(i);
  const steps: Step[] = [];
  let o2Mol = 0, energyKwh = 0, peak = 0, runtime = 0;
  let lastLimiting: Step['limiting'] = 'off';

  for (let h = 1; h <= totalHours; h++) {
    let o2MolH = 0; let powerUsed = 0; let limiting: Step['limiting'] = 'off';
    if (i.on && i.powerW > 0) {
      const stackPower = Math.max(0, i.powerW - aux.total);
      const byFeed = (feed * i.conversionCap) / 2; // 2 CO2 -> 1 O2
      const byPower = faradayMolPerHour(stackPower, i.cellVoltage, i.faradaicEff);
      const byCells = cellCapMolPerHour(i);
      // Stack temperature factor: below ~650C solid oxide barely conducts (assumption ramp).
      const tempFactor = clamp01((i.stackTempC - 600) / 200);
      o2MolH = Math.min(byFeed, byPower, byCells) * tempFactor;
      limiting = o2MolH <= 0 ? 'power' : byFeed <= byPower && byFeed <= byCells ? 'feed' : byPower <= byCells ? 'power' : 'cells';
      const stackUsed = o2MolH > 0 ? (o2MolH * 4 * FARADAY * i.cellVoltage) / Math.max(0.01, i.faradaicEff) / 3600 : 0;
      powerUsed = Math.min(i.powerW, aux.total + stackUsed);
      if (o2MolH > 0) runtime++;
    } else if (i.on) { powerUsed = Math.min(i.powerW, aux.controls); limiting = 'power'; }
    o2Mol += o2MolH;
    energyKwh += powerUsed / 1000;
    const rateGh = o2MolH * MOLAR_MASS.o2;
    peak = Math.max(peak, rateGh);
    lastLimiting = limiting;
    steps.push({
      hour: h, o2RateGh: rateGh,
      o2CumulativeKg: (o2Mol * MOLAR_MASS.o2) / 1000,
      coCumulativeKg: (2 * o2Mol * MOLAR_MASS.co) / 1000,
      co2ConsumedKg: (2 * o2Mol * MOLAR_MASS.co2) / 1000,
      powerUsedW: powerUsed, energyKwh, limiting,
    });
  }
  const o2Kg = (o2Mol * MOLAR_MASS.o2) / 1000;
  const coKg = (2 * o2Mol * MOLAR_MASS.co) / 1000;
  const co2Kg = (2 * o2Mol * MOLAR_MASS.co2) / 1000;
  // Chemical energy stored approx 566 kJ per mol O2 (reaction enthalpy); rest is heat.
  const storedKwh = (o2Mol * 566) / 3600;
  return {
    steps, o2Kg, o2KgPerSol: o2Kg / Math.max(0.01, i.durationSols), coKg, co2Kg,
    energyKwh, avgPowerW: (energyKwh * 1000) / totalHours, peakRateGh: peak,
    purity: i.purity, feedMolH: feed,
    heatRejectedKwh: Math.max(0, energyKwh - storedKwh),
    limiting: lastLimiting,
    massBalanceErrorKg: Math.abs(co2Kg - o2Kg - coKg),
    runtimeHours: runtime,
  };
}

export function toCsv(i: Inputs, r: Result): string {
  const head = 'hour,o2_rate_g_per_h,o2_cumulative_kg,co_cumulative_kg,co2_consumed_kg,power_used_w,energy_kwh,limiting_factor';
  const rows = r.steps.map(s => [s.hour, s.o2RateGh.toFixed(3), s.o2CumulativeKg.toFixed(6), s.coCumulativeKg.toFixed(6), s.co2ConsumedKg.toFixed(6), s.powerUsedW.toFixed(1), s.energyKwh.toFixed(4), s.limiting].join(','));
  const meta = [`# MOXIE Lab export (educational simulation, not measured Mars data)`, `# inputs ${JSON.stringify(i)}`, `# o2_kg ${r.o2Kg.toFixed(4)} energy_kwh ${r.energyKwh.toFixed(3)}`];
  return [...meta, head, ...rows].join('\n');
}
