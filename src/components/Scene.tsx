import type { Lang } from '../i18n/strings';
import type { Inputs, Result } from '../model/sim';

export interface Comp {
  id: string; x: number; y: number; dx: number; dy: number;
  name: { hi: string; en: string }; role: { hi: string; en: string };
  live: (i: Inputs, r: Result) => string;
}
export const COMPONENTS: Comp[] = [
  { id: 'inlet', x: 70, y: 300, dx: -46, dy: 0, name: { hi: 'हवा प्रवेश', en: 'Atmosphere inlet' }, role: { hi: 'मंगल की पतली CO₂ हवा अंदर खींचता है।', en: 'Draws in thin Martian CO₂ air.' }, live: i => `${i.pressurePa} Pa · ${i.tempC}°C` },
  { id: 'filter', x: 150, y: 300, dx: -30, dy: -26, name: { hi: 'धूल फ़िल्टर', en: 'Dust filter' }, role: { hi: 'लाल धूल रोकता है ताकि सेल खराब न हों। धूल ज़्यादा = बहाव कम।', en: 'Stops red dust so cells survive. More dust = less flow.' }, live: i => `dust ${i.dust.toFixed(2)}` },
  { id: 'compressor', x: 235, y: 300, dx: -14, dy: 30, name: { hi: 'स्क्रॉल कंप्रेसर', en: 'Scroll compressor' }, role: { hi: 'पतली हवा को दबाकर स्टैक लायक दबाव बनाता है।', en: 'Compresses thin air to stack pressure.' }, live: i => `×${i.compressorRatio} · ${(i.pressurePa * i.compressorRatio / 1000).toFixed(0)} kPa` },
  { id: 'preheater', x: 320, y: 300, dx: 0, dy: -34, name: { hi: 'प्रीहीटर', en: 'Preheater' }, role: { hi: 'गैस को स्टैक तापमान की ओर गर्म करता है।', en: 'Warms gas toward stack temperature.' }, live: i => `${i.stackTempC}°C target` },
  { id: 'stack', x: 450, y: 285, dx: 0, dy: -52, name: { hi: 'इलेक्ट्रोलिसिस स्टैक (सिरेमिक सेल)', en: 'Electrolysis stack (ceramic cells)' }, role: { hi: 'दिल है मशीन का: ~800°C पर CO₂ टूटती है — O₂ एक तरफ, CO दूसरी तरफ।', en: 'The heart: at ~800°C CO₂ splits — O₂ one side, CO the other.' }, live: (i, r) => `${i.cellCount} cells · ${r.peakRateGh.toFixed(1)} g/h` },
  { id: 'insulation', x: 450, y: 385, dx: 0, dy: 44, name: { hi: 'इन्सुलेशन', en: 'Insulation' }, role: { hi: '800°C की गर्मी अंदर रखता है, बिजली बचाता है।', en: 'Keeps 800°C heat in, saving power.' }, live: i => i.on ? 'hot zone sealed' : 'cooling' },
  { id: 'o2out', x: 585, y: 250, dx: 26, dy: -34, name: { hi: 'O₂ निकास + शुद्धता सेंसर', en: 'O₂ outlet + purity sensor' }, role: { hi: 'बनी ऑक्सीजन की शुद्धता नापकर टैंक भेजता है।', en: 'Measures O₂ purity, sends it to the tank.' }, live: i => `${(i.purity * 100).toFixed(1)}% purity` },
  { id: 'tank', x: 700, y: 250, dx: 48, dy: -20, name: { hi: 'O₂ भंडारण टैंक', en: 'O₂ storage tank' }, role: { hi: 'ऑक्सीजन जमा करता है — साँस और रॉकेट ईंधन दोनों के लिए।', en: 'Stores oxygen — for breathing and rocket propellant.' }, live: (_i, r) => `${r.o2Kg.toFixed(3)} kg stored` },
  { id: 'covent', x: 585, y: 360, dx: 26, dy: 36, name: { hi: 'CO निकास (जहरीली, बाहर)', en: 'CO vent (toxic, outside)' }, role: { hi: 'कार्बन मोनोऑक्साइड बाहर फेंकता है — साँस की हवा से हमेशा अलग।', en: 'Vents carbon monoxide outside — always away from breathing air.' }, live: (_i, r) => `${r.coKg.toFixed(3)} kg CO` },
  { id: 'controller', x: 320, y: 130, dx: -20, dy: -44, name: { hi: 'कंट्रोलर बोर्ड (हार्ट चिप)', en: 'Controller board (heart chip)' }, role: { hi: 'दिमाग: सेंसर पढ़ता है, वाल्व और बिजली संभालता है, खराबी पर बंद करता है।', en: 'The brain: reads sensors, drives valves/power, shuts down on faults.' }, live: i => i.on ? 'RUNNING' : 'STANDBY' },
  { id: 'battery', x: 150, y: 130, dx: -40, dy: -30, name: { hi: 'बैटरी पैक', en: 'Battery pack' }, role: { hi: 'रात और आँधी में बिजली देता है जब सौर पैनल कम पड़ते हैं।', en: 'Supplies power at night and in storms.' }, live: i => `${i.powerW} W available` },
  { id: 'radiator', x: 700, y: 130, dx: 44, dy: -36, name: { hi: 'रेडिएटर', en: 'Radiator' }, role: { hi: 'फालतू गर्मी अंतरिक्ष में फेंकता है ताकि इलेक्ट्रॉनिक्स ठंडे रहें।', en: 'Rejects waste heat so electronics stay cool.' }, live: (_i, r) => `${r.heatRejectedKwh.toFixed(2)} kWh heat` },
  { id: 'valves', x: 235, y: 410, dx: -16, dy: 40, name: { hi: 'वाल्व + दबाव सेंसर', en: 'Valves + pressure sensors' }, role: { hi: 'हर पाइप का बहाव और दबाव नापकर नियंत्रित करते हैं।', en: 'Measure and control flow and pressure in every pipe.' }, live: i => `${(i.pressurePa * i.compressorRatio / 1000).toFixed(0)} kPa line` },
];

function Shape({ id, on, hot }: { id: string; on: boolean; hot: boolean }) {
  const metal = '#3a4149', edge = '#9fb3c8';
  switch (id) {
    case 'inlet': return <g><path d="M-34 0 L18 -26 L18 26 Z" fill="#2b3138" stroke={edge} /><circle cx="24" cy="0" r="17" fill="none" stroke="#ffb454" strokeWidth="4" /></g>;
    case 'filter': return <g><rect x="-30" y="-34" width="60" height="68" rx="8" fill={metal} stroke={edge} />{[-18, -6, 6, 18].map(x => <line key={x} x1={x} y1="-30" x2={x} y2="30" stroke="#ffb454" strokeWidth="3" />)}</g>;
    case 'compressor': return <g><circle r="36" fill={metal} stroke={edge} /><path d="M0 0 m-24 0 a24 24 0 1 1 24 24 a16 16 0 1 0 -16 -16 a8 8 0 1 1 8 8" fill="none" stroke="#37d5e8" strokeWidth="4" /></g>;
    case 'preheater': return <g><rect x="-32" y="-26" width="64" height="52" rx="10" fill={metal} stroke={edge} /><path d="M-22 12 q7 -18 14 0 q7 18 14 0 q7 -18 14 0" fill="none" stroke={on ? '#ff7847' : '#5a646e'} strokeWidth="4" /></g>;
    case 'stack': return <g>{hot && <circle r="72" fill="url(#glow)" />}<rect x="-58" y="-52" width="116" height="104" rx="12" fill="#241d18" stroke={on ? '#ffb454' : edge} strokeWidth="3" />{[-38, -19, 0, 19, 38].map(y => <g key={y}><rect x="-48" y={y - 7} width="96" height="14" rx="4" fill={on ? '#ff9a3d' : '#4a4238'} stroke="#ffd9a0" /><line x1="-48" y1={y} x2="48" y2={y} stroke="#fff3df" strokeWidth="1.5" /></g>)}</g>;
    case 'insulation': return <g><rect x="-70" y="-18" width="140" height="36" rx="16" fill="#5b4a2f" stroke="#d9b36c" strokeDasharray="7 5" /></g>;
    case 'o2out': return <g><rect x="-34" y="-24" width="68" height="48" rx="10" fill="#12352a" stroke="#5ee08a" /><circle cx="0" cy="0" r="13" fill="none" stroke="#5ee08a" strokeWidth="3" /><text y="5" textAnchor="middle" fill="#b8ffd0" fontSize="13" fontWeight="700">O₂</text></g>;
    case 'tank': return <g><rect x="-30" y="-52" width="60" height="104" rx="28" fill="#173a2e" stroke="#5ee08a" strokeWidth="3" /><path d="M-30 -12 h60 M-30 16 h60" stroke="#5ee08a" opacity=".55" /><text y="6" textAnchor="middle" fill="#d8ffe4" fontSize="15" fontWeight="700">O₂</text></g>;
    case 'covent': return <g><path d="M-30 -14 h44 l22 14 -22 14 h-44 Z" fill="#3d2b16" stroke="#ffb454" /><text x="-4" y="5" textAnchor="middle" fill="#ffd9a0" fontSize="13" fontWeight="700">CO</text></g>;
    case 'controller': return <g><rect x="-62" y="-40" width="124" height="80" rx="8" fill="#0f2e22" stroke="#37d5e8" /><rect x="-24" y="-22" width="48" height="44" rx="5" fill="#123" stroke="#37d5e8" /><text y="4" textAnchor="middle" fill="#aef" fontSize="11" fontWeight="700">CPU</text>{[-48, -36, 36, 48].map(x => <rect key={x} x={x - 6} y="-30" width="12" height="16" fill="#1d4d3a" stroke="#5ee08a" />)}{[-44, -28, 28, 44].map(x => <circle key={x} cx={x} cy="26" r="4" fill={on ? '#5ee08a' : '#445'} />)}<path d="M-56 34 h112 M-24 22 v12 M24 22 v12" stroke="#37d5e8" fill="none" /></g>;
    case 'battery': return <g><rect x="-52" y="-30" width="104" height="60" rx="8" fill="#2b3138" stroke={edge} />{[-38, -14, 10].map(x => <rect key={x} x={x} y="-20" width="18" height="40" rx="4" fill={on ? '#37d5e8' : '#3d4a54'} />)}<path d="M40 -12 l-10 14 h9 l-7 14 18 -18 h-10 l8 -10Z" fill="#ffd34d" /></g>;
    case 'radiator': return <g><rect x="-58" y="-38" width="116" height="76" rx="6" fill="#232a31" stroke={edge} />{[-42, -26, -10, 6, 22, 38].map(x => <line key={x} x1={x} y1="-34" x2={x} y2="34" stroke="#ff7847" strokeWidth="3" opacity={on ? .9 : .3} />)}</g>;
    case 'valves': return <g><circle cx="-22" cy="0" r="17" fill={metal} stroke={edge} /><circle cx="24" cy="0" r="17" fill={metal} stroke={edge} /><path d="M-22 -17 v34 M-39 0 h34 M24 -17 v34 M7 0 h34" stroke="#ffb454" strokeWidth="3" /></g>;
    default: return <circle r="26" fill={metal} stroke={edge} />;
  }
}

export default function Scene({ lang, inputs, result, explode, tilt, labels, flow, selected, onSelect }: {
  lang: Lang; inputs: Inputs; result: Result; explode: number; tilt: number;
  labels: boolean; flow: boolean; selected: string; onSelect: (id: string) => void;
}) {
  const hot = inputs.on && inputs.stackTempC > 650;
  return (
    <svg viewBox="0 0 900 560" className="scene" role="img" aria-label={lang === 'hi' ? 'मंगल ऑक्सीजन मशीन का खुला 3D मॉडल' : 'Exploded 3D model of Mars oxygen machine'}>
      <defs>
        <radialGradient id="glow"><stop offset="0%" stopColor="#ffb454" stopOpacity=".55" /><stop offset="100%" stopColor="#ffb454" stopOpacity="0" /></radialGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a120d" /><stop offset="62%" stopColor="#4a2417" /><stop offset="100%" stopColor="#7a3b22" /></linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a34d2a" /><stop offset="100%" stopColor="#5c2817" /></linearGradient>
      </defs>
      <rect width="900" height="560" fill="url(#sky)" />
      {Array.from({ length: 46 }, (_, k) => <circle key={k} cx={(k * 197) % 900} cy={(k * 83) % 210} r={k % 5 === 0 ? 2 : 1.1} fill="#ffe9d2" opacity=".65" />)}
      <circle cx="806" cy="66" r="24" fill="#f4c48a" opacity=".9" />
      <path d="M0 452 L150 420 L330 444 L520 414 L700 442 L900 418 L900 560 L0 560Z" fill="url(#ground)" />
      <path d="M0 492 L900 462 L900 486 L0 522Z" fill="#7c3a20" opacity=".8" />
      <path d="M0 528 L900 502 L900 560 L0 560Z" fill="#46200f" />
      {[[90, 470, 26], [790, 478, 34], [640, 500, 20], [250, 505, 18]].map(([x, y, s], k) => <path key={k} d={`M${x - s} ${y} L${x - s / 3} ${y - s * .7} L${x + s / 2} ${y - s * .45} L${x + s} ${y}Z`} fill="#6e3520" stroke="#8f4c2c" />)}
      {/* solar array */}
      <g transform="translate(96 392) skewY(-6)"><rect x="-58" y="-26" width="116" height="52" fill="#10283f" stroke="#37d5e8" />{[-38, -13, 12, 37].map(x => <line key={x} x1={x} y1="-26" x2={x} y2="26" stroke="#37d5e8" opacity=".6" />)}<line x1="-58" y1="0" x2="58" y2="0" stroke="#37d5e8" opacity=".6" /></g>
      <line x1="96" y1="418" x2="96" y2="452" stroke="#9fb3c8" strokeWidth="5" />
      {/* pipes */}
      <g stroke="#8fa6ba" strokeWidth="7" fill="none" strokeLinecap="round" opacity=".9">
        <path d="M92 300 H392" /><path d="M508 272 H548 V250 H664" /><path d="M508 318 H548 V360" />
        <path d="M320 170 V262" stroke="#37d5e8" strokeWidth="3" strokeDasharray="6 6" />
        <path d="M202 130 H252" stroke="#ffd34d" strokeWidth="3" strokeDasharray="6 6" />
        <path d="M382 118 H636" stroke="#ff7847" strokeWidth="3" strokeDasharray="6 6" />
      </g>
      {flow && inputs.on && (
        <g className="particles">
          {[0, 1, 2, 3].map(k => <circle key={'c' + k} r="5" fill="#ffb454"><animateMotion dur="3.2s" begin={`${k * 0.8}s`} repeatCount="indefinite" path="M60 300 H400" /></circle>)}
          {[0, 1, 2].map(k => <circle key={'o' + k} r="5" fill="#5ee08a"><animateMotion dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" path="M510 272 H548 V250 H690" /></circle>)}
          {[0, 1].map(k => <circle key={'v' + k} r="4.5" fill="#c9c9c9"><animateMotion dur="2s" begin={`${k}s`} repeatCount="indefinite" path="M510 318 H548 V360 H650" /></circle>)}
        </g>
      )}
      <g transform={`rotate(${tilt} 450 300)`}>
        {COMPONENTS.map(c => {
          const x = c.x + c.dx * explode, y = c.y + c.dy * explode;
          const sel = selected === c.id;
          return (
            <g key={c.id} transform={`translate(${x} ${y})`} className="comp" role="button" tabIndex={0}
              aria-label={`${c.name[lang]} — ${c.live(inputs, result)}`}
              onClick={() => onSelect(c.id)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(c.id); } }}>
              {sel && <circle r="76" fill="none" stroke="#ffd34d" strokeWidth="2.5" strokeDasharray="8 6" />}
              <Shape id={c.id} on={inputs.on} hot={hot} />
              {labels && <text y={c.id === 'stack' ? -86 : 58} textAnchor="middle" className="comp-label">{c.name[lang]}</text>}
            </g>
          );
        })}
      </g>
      <text x="24" y="40" fill="#ffd9a0" fontSize="17" fontWeight="700">CO₂ →</text>
      <text x="742" y="196" fill="#b8ffd0" fontSize="17" fontWeight="700">→ O₂</text>
      <text x="742" y="392" fill="#ddd" fontSize="15" fontWeight="700">CO ↑ {lang === 'hi' ? 'बाहर' : 'out'}</text>
      {inputs.dust > 0.55 && <rect width="900" height="560" fill="#c96a35" opacity={Math.min(0.34, inputs.dust * 0.36)} />}
    </svg>
  );
}
