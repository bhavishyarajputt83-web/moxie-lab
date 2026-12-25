# MOXIE Lab — मंगल ऑक्सीजन मशीन | Mars Oxygen Machine

Interactive 3D exploded model + deterministic educational simulation of a MOXIE-like solid-oxide electrolysis machine converting Martian CO₂ to O₂: **2CO₂ → 2CO + O₂** (toxic CO isolated outside).

**Hindi default, full English toggle.** No login, backend, or API keys. Educational only — not measured Mars data, not engineering guidance. Historic MOXIE facts (~300 W, peak 12 g O₂/h, ≥98% purity, 122 g total) are labelled separately from the hypothetical scaled habitat unit.

## Run
```bash
npm install
npm run dev      # local preview
npm test         # vitest
npm run build    # production build -> dist/
npm run preview  # preview the build
```

## What's inside
- Layered SVG exploded cutaway: inlet, dust filter, scroll compressor, preheater, ceramic electrolysis stack (~800 °C heat glow), insulation, O₂ outlet + purity sensor, storage tank, CO vent, controller board (heart chip), battery, radiator, valves/pressure sensors. Exploded-view + tilt sliders, clickable/keyboard-focusable components with live values, animated CO₂→O₂/CO gas flow (reduced-motion respected).
- Deterministic hourly simulation: ideal-gas feed, dust losses, compressor/heater/control auxiliary loads, Faraday-law production cap (4 e⁻ per O₂), cell-area/current-density cap, conversion cap, temperature factor, mass balance CO₂ = O₂ + CO checked every step.
- Presets: Historic MOXIE, Scaled habitat unit (hypothetical), Dust storm, Night battery.
- Accessible SVG chart + data table, CSV export, localStorage scenario save, print report.

## Model math (assumptions labelled in-app)
- Feed mol/h = P·V̇·(1−0.6·dust)/(R·T) × 0.95
- Faraday limit mol/h = power·3600·efficiency/(4·F·V_cell)
- Production = min(feed·conversion/2, Faraday limit, cell capacity) × temperature factor
- Limitations: lumped educational model; no CFD, degradation, seal leakage detail, or real control loops. Coefficients are illustrative assumptions.

## Sources
- MIT: https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/
- NASA Mars 2020 instruments: https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/

## GitHub Pages
Push to `main`, then Settings → Pages → Source: **GitHub Actions**. The included workflow builds and deploys. CI runs typecheck, tests, and build on every push/PR.

MIT © Bhavishya Rajput
