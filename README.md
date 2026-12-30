# LATTICE — Scientific Discovery Intelligence

**An autonomous materials innovation lab for Novalith Materials (fictional, $18B revenue, $950M R&D, 12 laboratories).**
Built with **HeartBeatAgents**. One self-contained HTML file, no backend, no external APIs, no credentials.

Open [`index.html`](index.html) in any modern browser — everything (data generation, surrogate models,
3D rendering, charts, simulation) runs locally, offline, in the page.

---

## The 30-second story

Novalith's next battery platform depends on finding the right chemistry inside a universe of
**10,000 plausible candidates — 93.6% of which have never been tested.** LATTICE turns that search
into a learning system: every prediction carries explicit uncertainty, every experiment is chosen for
its information gain, and every contradiction stays visible instead of being averaged away.

| | |
|---|---|
| Synthetic candidates | **10,000** across 12 material classes (layered oxides, spinels, DRX, olivines, sulfide/oxide/halide solid electrolytes, Si–C and Li-metal anodes, Na-ion chemistries) |
| Simulated historical experiments | **2,500** (2,500 runs → 2,500 outcome records; 640 candidates probed, 342 validated in ≥2 runs, 97 contested, 51 underperforming) |
| Fictional publications | **150** (clearly labelled synthetic; no real citations) |
| Measurement outcomes | Confirmed · Partially supported · Inconclusive · Refuted — failures are kept, never hidden |

## The eight interconnected views

| # | View | What an executive can do |
|---|---|---|
| 01 | **Discovery Command Center** | Research progress, priority candidates, experimental spend against the $950M budget, scientific confidence, portfolio value |
| 02 | **Materials Universe** | Explore 10,000 candidates in a rotatable 3D landscape; filter by energy, cycle life, fast charge, cost, sustainability; Pareto frontier; unexplored-region beacons; crystal-structure inspector; class benchmarks; uncertainty + evidence overlays |
| 03 | **Scientific Knowledge Graph** | Materials ↔ properties ↔ findings ↔ hypotheses ↔ experiments; contradiction (tension) detector; knowledge-gap list that jumps straight into the universe |
| 04 | **Virtual Materials Laboratory** | *Design the breakthrough*: set targets, budget, uncertainty tolerance and manufacturing line; move composition, dopant, coating, temperature and particle-size levers; see predicted properties, uncertainty bars, trade-offs and guardrails |
| 05 | **Hypothesis Intelligence** | Ranked testable hypotheses scored on plausibility, novelty, impact, test cost and evidence support; detail with predicted vs. contradicting evidence |
| 06 | **Experiment Optimizer** | Expected information gain per dollar, cost, days, strategic value; auto-built portfolio under budget; sends runs to the autonomous cycle |
| 07 | **Commercial Viability Intelligence** | Candidate × requirement gates (EV premium, grid storage, …), manufacturing readiness, raw-material criticality, cost, sustainability, risk-adjusted NPV |
| 08 | **Autonomous Discovery Center** | Closed loop: analyze evidence → find gap → form hypothesis → choose experiment → authorize spend → simulate outcome (including failures/inconclusive) → update posterior → replan. Head-to-head against conventional sequential experimentation |

## The signature experiences

**Navigate the materials universe (02).** 10,000 points in a WebGL scene (with a 2D fallback),
clustered by composition and performance. Points are visually separated into *predicted*,
*screened*, *validated*, *contested* and *underperforming* — the distinction between a promising
prediction and a validated finding is always on screen. Colour modes: material class, discovery
status, predicted potential, uncertainty. One click opens an evidence profile with a rendered
illustrative crystal structure, posterior metrics with ± uncertainty, simulated run history and
class-median radar benchmark.

**Design the breakthrough (04 + 06).** Define target properties, a validation budget, an
uncertainty tolerance and the manufacturing line you intend to run. The virtual lab solves the
surrogate for the best point in the design space and reports predicted performance against each
target, expected runs to reach the uncertainty limit, cost, and *which constraint is binding*.
If the brief is scientifically implausible (e.g. 520 Wh/kg in a Ni-rich layered oxide) it says so,
names the limit of the simulated envelope, and proposes the nearest feasible alternative — it never
invents an impossible result. Designs can be queued into the experiment optimizer and into the next
autonomous cycle.

**Autonomous scientific discovery (08).** Each cycle proposes a hypothesis, selects the run with the
best information-per-dollar, asks for authorization against the remaining budget, draws a simulated
outcome from the candidate's hidden synthetic ground truth (so failures and noise really occur), and
Bayesian-updates the posterior before re-ranking what to do next. The comparison panel reports cost
per supported signal, time per supported signal, experiments per signal, information per $1M and
discovery rate, against a deterministic conventional sequential-experimentation baseline.

## Scientific integrity

- **Everything is synthetic.** Candidates, experiments, publications, suppliers, prices and market
  figures are generated locally by a seeded generator; the seed is fixed, so the app is reproducible.
- **Fictional publications are labelled** (e.g. `NVL-P-001 · 2025`) and never presented as real
  literature. No real citation, company, product or discovery is claimed.
- **Units are consistent** — Wh/kg, mAh/g, V vs Li/Li⁺, cycles to 80% SOH, minutes for 10–80% charge,
  $/kWh, mS/cm, g/cm³, °C, mol%/wt%.
- **Physical constraints are enforced.** Energy density = specific capacity × average voltage × cell
  derating (pack factor per chemistry); capacity, voltage, density and synthesis temperatures stay
  inside class-specific physical ranges; composition levers are sanitised (e.g. Co + Ni ≤ 1 − 6%);
  explicit penalty terms apply above validated thresholds (Ni > 0.87, dopant saturation, coating
  thickness, particle size vs. rate capability).
- **Uncertainty is explicit.** Surrogate σ grows with distance from measured data and shrinks with
  simulated evidence; properties show ± bounds; hypotheses carry a Bayesian posterior over *true*
  effect size; inconclusive runs widen the posterior rather than being discarded.
- **Correlation ≠ hypothesis ≠ prediction ≠ validation.** The UI labels each state:
  `Predicted` (no evidence), `Screened` (1 run), `Validated` (consistent in ≥2 runs),
  `Contested` (conflicting runs), `Underperforming` (below prediction).
- **Surrogate, not first principles.** The predictive model is a transparent, inspectable
  feature-response surrogate (lever effect tables + penalties + noise). It is suitable for
  demonstrating a discovery workflow, not for claiming DFT accuracy.
- **Commercial numbers are illustrative.** 10-year DCF at 10% discount, $28M/GWh capex, 35% capex
  risk-weighting, technical probability of success from evidence confidence and requirement fit;
  NPV is a standalone option value and is not additive across a portfolio.

## Architecture

```
src/
  core.js              utilities, seeded PRNG, formatting, icon set
  model.js             12 material archetypes, 10,000 candidates, 2,500 experiments, 150 publications,
                       surrogate model, posteriors, commercial model
  graph.js             knowledge graph construction, contradictions, gaps, hypothesis generation
  structure.js         illustrative crystal/lattice renderer (canvas 2D)
  universe.js          WebGL point-cloud renderer (+ 2D fallback), camera, picking, projection
  knowledge.js         force-directed graph rendering and interaction
  charts.js            SVG chart primitives (Pareto, distributions, timelines, radar)
  ui.js, app.js        shell, routing, command palette search, drawer, executive brief
  views-*.js           the eight views
  styles-*.css         design system and responsive rules
  index.template.html  shell + boot screen
assets/                embedded Manrope / Instrument Serif woff2 subsets (base64 inlined at build)
build.py               inlines CSS + JS + fonts into dist/index.html and ./index.html
tools/                 Playwright end-to-end and audit scripts
docs/screenshots/      reference captures
```

`python3 build.py` regenerates `index.html` (≈600 KB, single file, zero network requests after load).
`index.html` is fully offline-capable — fonts, styles, scripts and data generation are all inline.

### Verification

`tools/e2e1.js` … `tools/e2e4.js` drive a real Chromium (Playwright) through every view: 3D
rotate/zoom/pick, filters, Pareto, inspector, knowledge-graph contradictions and gaps, lab levers,
guardrails and optimizer, hypothesis ranking, experiment portfolio optimisation, commercial
segmentation and NPV, autonomous cycles with failures, reset, and cross-view hand-offs.
`tools/audit.js` checks layout overflow, contrast, clipping and mobile widths; `tools/net.js`
asserts the page issues no external requests. All suites run green with zero console errors.

```bash
cd tools && npm i && node e2e1.js   # requires the same Chromium path/env used in the scripts
```

## Boundaries

LATTICE is a demonstration environment. It does not predict real materials, does not contain real
experimental data, and must not be used to make real investment or research decisions.

*Simulation environment · all scientific data are synthetic · Built with HeartBeatAgents.*
