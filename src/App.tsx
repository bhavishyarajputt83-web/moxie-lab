import { useEffect, useMemo, useState } from 'react';
import Scene, { COMPONENTS } from './components/Scene';
import { STR, type Lang } from './i18n/strings';
import { DEFAULTS, PRESETS, simulate, toCsv, type Inputs } from './model/sim';

const fmt = (n: number, d = 2) => n.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="ctl">
      <span>{label} <b>{value}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
    </label>
  );
}

function Chart({ inputs, lang }: { inputs: Inputs; lang: Lang }) {
  const r = useMemo(() => simulate(inputs), [inputs]);
  const maxY = Math.max(0.001, r.o2Kg), maxX = Math.max(1, r.steps.length);
  const pts = r.steps.filter((_, k) => k % Math.ceil(r.steps.length / 120) === 0 || k === r.steps.length - 1)
    .map(s => `${40 + (s.hour / maxX) * 520},${190 - (s.o2CumulativeKg / maxY) * 160}`).join(' ');
  const t = STR[lang];
  return (
    <figure className="chart">
      <figcaption>{t.chartTitle}</figcaption>
      <svg viewBox="0 0 600 220" role="img" aria-label={`${t.chartTitle}: ${fmt(r.o2Kg, 3)} kg`}>
        <line x1="40" y1="190" x2="570" y2="190" stroke="#5a646e" /><line x1="40" y1="30" x2="40" y2="190" stroke="#5a646e" />
        <polyline points={pts} fill="none" stroke="#5ee08a" strokeWidth="3" />
        <text x="44" y="24" fill="#cfe3d4" fontSize="13">{fmt(maxY, 3)} kg</text>
        <text x="500" y="212" fill="#cfe3d4" fontSize="13">{maxX} h</text>
      </svg>
      <details><summary>{t.table}</summary>
        <table><thead><tr><th>{t.hour}</th><th>{t.rate}</th><th>{t.cum}</th></tr></thead>
          <tbody>{r.steps.filter((_, k) => k % Math.ceil(r.steps.length / 24) === 0).map(s => <tr key={s.hour}><td>{s.hour}</td><td>{fmt(s.o2RateGh, 1)}</td><td>{fmt(s.o2CumulativeKg, 4)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('moxie-lang') as Lang) || 'hi');
  const [inputs, setInputs] = useState<Inputs>(() => {
    try { const s = localStorage.getItem('moxie-scenario'); if (s) return { ...DEFAULTS, ...JSON.parse(s) }; } catch { /* ignore */ }
    return DEFAULTS;
  });
  const [explode, setExplode] = useState(0.35);
  const [tilt, setTilt] = useState(0);
  const [labels, setLabels] = useState(true);
  const [flow, setFlow] = useState(true);
  const [selected, setSelected] = useState('stack');
  const [saved, setSaved] = useState(false);
  const t = STR[lang];
  const result = useMemo(() => simulate(inputs), [inputs]);
  const comp = COMPONENTS.find(c => c.id === selected) ?? COMPONENTS[4];
  const set = (patch: Partial<Inputs>) => setInputs(prev => ({ ...prev, ...patch }));

  useEffect(() => { localStorage.setItem('moxie-lang', lang); document.documentElement.lang = lang; }, [lang]);

  const downloadCsv = () => {
    const blob = new Blob([toCsv(inputs, result)], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'moxie-lab-run.csv'; a.click();
    URL.revokeObjectURL(a.href);
  };
  const limitingLabel = result.limiting === 'feed' ? t.feed : result.limiting === 'power' ? t.powerLim : result.limiting === 'cells' ? t.cellsLim : t.offLim;
  const evidence: [string, string][] = [
    [t.measured, t.ev1], [t.measured, t.ev2], [t.measured, t.ev3], [t.earth, t.ev4], [t.assumption, t.ev5], [t.proposed, t.ev6],
  ];

  return (
    <main>
      <header>
        <div>
          <h1>{t.title}</h1>
          <p className="headline">{t.headline}</p>
          <p>{t.sub}</p>
        </div>
        <div className="lang" role="group" aria-label="Language">
          <button className={lang === 'hi' ? 'active' : ''} onClick={() => setLang('hi')}>हिंदी</button>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>English</button>
        </div>
      </header>
      <nav>
        <a href="#machine">{t.machine}</a><a href="#experiment">{t.experiment}</a><a href="#evidence">{t.evidence}</a><a href="#results">{t.results}</a>
      </nav>
      <p className="disclaimer" role="note">⚠ {t.disclaimer} {t.perSolNote}</p>

      <section id="machine" className="panel">
        <Scene lang={lang} inputs={inputs} result={result} explode={explode} tilt={tilt} labels={labels} flow={flow} selected={selected} onSelect={setSelected} />
        <p className="hint">{t.tapHint}</p>
        <div className="scene-ctl">
          <button className={inputs.on ? 'power on' : 'power'} onClick={() => set({ on: !inputs.on })} aria-pressed={inputs.on}>{inputs.on ? '● ' + t.on : '○ ' + t.off}</button>
          <Slider label={t.explode} value={explode} min={0} max={1} step={0.01} onChange={setExplode} />
          <Slider label={t.tilt} value={tilt} min={-14} max={14} step={1} onChange={setTilt} />
          <label className="check"><input type="checkbox" checked={labels} onChange={e => setLabels(e.target.checked)} /> {t.labels}</label>
          <label className="check"><input type="checkbox" checked={flow} onChange={e => setFlow(e.target.checked)} /> {t.flow}</label>
        </div>
        <article className="detail" aria-live="polite">
          <h2>{comp.name[lang]}</h2>
          <p><b>{t.role}:</b> {comp.role[lang]}</p>
          <p><b>{t.live}:</b> <span className="live">{comp.live(inputs, result)}</span></p>
        </article>
        <div className="stats">
          <div><span>{t.o2rate}</span><b>{fmt(result.peakRateGh, 1)} g/h</b></div>
          <div><span>{t.o2total}</span><b>{fmt(result.o2Kg, 3)} kg</b></div>
          <div><span>{t.o2persol}</span><b>{fmt(result.o2KgPerSol, 3)} kg</b></div>
          <div><span>{t.limiting}</span><b>{limitingLabel}</b></div>
          <div><span>{t.energy}</span><b>{fmt(result.energyKwh)} kWh</b></div>
          <div><span>{t.co}</span><b>{fmt(result.coKg, 3)} kg</b></div>
        </div>
        <p className={result.o2Kg > 0 ? 'verdict good' : 'verdict bad'}>{result.o2Kg > 0 ? t.verdictGood : t.verdictZero}</p>
      </section>

      <section id="experiment" className="panel">
        <h2>{t.presets}</h2>
        <div className="presets">
          {PRESETS.map(p => <button key={p.id} onClick={() => setInputs({ ...DEFAULTS, ...p.inputs })}>{t[p.id as 'historic' | 'scaled' | 'duststorm' | 'night']}</button>)}
        </div>
        <h2>{t.inputs}</h2>
        <div className="grid">
          <Slider label={t.pressure} value={inputs.pressurePa} min={300} max={1200} step={10} onChange={v => set({ pressurePa: v })} />
          <Slider label={t.temp} value={inputs.tempC} min={-110} max={10} step={1} onChange={v => set({ tempC: v })} />
          <Slider label={t.dust} value={inputs.dust} min={0} max={1} step={0.01} onChange={v => set({ dust: v })} />
          <Slider label={t.intake} value={inputs.intakeM3h} min={0} max={1200} step={1} onChange={v => set({ intakeM3h: v })} />
          <Slider label={t.ratio} value={inputs.compressorRatio} min={1} max={300} step={1} onChange={v => set({ compressorRatio: v })} />
          <Slider label={t.stackTemp} value={inputs.stackTempC} min={400} max={950} step={5} onChange={v => set({ stackTempC: v })} />
          <Slider label={t.cells} value={inputs.cellCount} min={1} max={400} step={1} onChange={v => set({ cellCount: v })} />
          <Slider label={t.area} value={inputs.cellAreaCm2} min={5} max={500} step={5} onChange={v => set({ cellAreaCm2: v })} />
          <Slider label={t.voltage} value={inputs.cellVoltage} min={0.6} max={1.6} step={0.01} onChange={v => set({ cellVoltage: v })} />
          <Slider label={t.power} value={inputs.powerW} min={0} max={20000} step={10} onChange={v => set({ powerW: v })} />
          <Slider label={t.duration} value={inputs.durationSols} min={1} max={90} step={1} onChange={v => set({ durationSols: v })} />
          <Slider label={t.efficiency} value={inputs.faradaicEff} min={0.3} max={1} step={0.01} onChange={v => set({ faradaicEff: v })} />
          <Slider label={t.conversion} value={inputs.conversionCap} min={0.05} max={0.95} step={0.01} onChange={v => set({ conversionCap: v })} />
          <Slider label={t.purity} value={inputs.purity} min={0.8} max={1} step={0.001} onChange={v => set({ purity: v })} />
        </div>
        <div className="actions">
          <button onClick={downloadCsv}>{t.csv}</button>
          <button onClick={() => { localStorage.setItem('moxie-scenario', JSON.stringify(inputs)); setSaved(true); setTimeout(() => setSaved(false), 2000); }}>{saved ? t.saved : t.save}</button>
          <button onClick={() => window.print()}>{t.print}</button>
        </div>
        <h3>{t.reaction}</h3>
        <p className="reaction">2CO₂ → 2CO + O₂</p>
        <p>{t.reactionNote}</p>
        <h3>{t.equations}</h3>
        <ul><li>{t.eq1}</li><li>{t.eq2}</li><li>{t.eq3}</li><li>{t.eq4}</li></ul>
      </section>

      <section id="results" className="panel">
        <h2>{t.results}</h2>
        <Chart inputs={inputs} lang={lang} />
        <div className="stats">
          <div><span>{t.co2}</span><b>{fmt(result.co2Kg, 3)} kg</b></div>
          <div><span>{t.avgpower}</span><b>{fmt(result.avgPowerW, 0)} W</b></div>
          <div><span>{t.heat}</span><b>{fmt(result.heatRejectedKwh)} kWh</b></div>
          <div><span>{t.purity}</span><b>{fmt(result.purity * 100, 1)}%</b></div>
        </div>
      </section>

      <section id="evidence" className="panel">
        <h2>{t.factsTitle}</h2>
        {evidence.map(([tag, text], k) => <article key={k} className="ev"><span className="tag">{tag}</span><p>{text}</p></article>)}
        <h3>{t.sources}</h3>
        <ul>
          <li><a href="https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/" target="_blank" rel="noreferrer">MIT — MOXIE on Perseverance</a></li>
          <li><a href="https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/" target="_blank" rel="noreferrer">NASA — Mars 2020 science instruments</a></li>
        </ul>
      </section>

      <section className="print-only">
        <h2>{t.title} — {t.results}</h2>
        <p>{t.disclaimer}</p>
        <p>{t.o2total}: {fmt(result.o2Kg, 3)} kg · {t.energy}: {fmt(result.energyKwh)} kWh · {t.limiting}: {limitingLabel}</p>
        <pre>{JSON.stringify(inputs, null, 2)}</pre>
      </section>
      <footer>MOXIE Lab · MIT · {lang === 'hi' ? 'शैक्षिक परियोजना' : 'Educational project'}</footer>
    </main>
  );
}
