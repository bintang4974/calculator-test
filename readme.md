# Beam Analysis Calculator

## What's Done

- Completed `BeamAnalysis.analyzer.simplySupported` in `js/beam-analysis.js`
- Completed `BeamAnalysis.analyzer.twoSpanUnequal` in `js/beam-analysis.js`
- Implemented `AnalysisPlotter.plot()` in `js/analysis-plotter.js` using **Chart.js**
- Updated `index.html` with input validation, UI improvements, and Chart.js CDN

---

## How It Works

### Simply Supported Beam

| | Formula |
|---|---|
| Shear Force | `V(x) = wL/2 − wx` |
| Bending Moment | `M(x) = (wx/2)(L − x)` |
| Deflection | `δ(x) = −wx(L³ − 2Lx² + x³) / (24·EI) · j2 · 1000` |

### Two Span Unequal Beam

Uses the **Three-Moment Theorem** to find the intermediate support moment:

```
M_B = −w(L1³ + L2³) / (8·(L1 + L2))
```

Reactions:
```
R_A = wL1/2 + M_B/L1
R_C = wL2/2 + M_B/L2
R_B = w(L1+L2) − R_A − R_C
```

Deflection uses the **Macaulay method** across both spans.

> Note: EI is converted from N·mm² → kN·m² by dividing by 10⁹. Deflection result is multiplied by `j2 × 1000` to get mm.

---

## How to Run

Open `index.html` directly in a browser — no server or build step needed.

```
candidate-test/
├── index.html
├── js/
│   ├── beam-analysis.js    ← formulas
│   └── analysis-plotter.js ← chart rendering (Chart.js)
└── excel/
    └── beam-analysis.xlsx  ← reference
```
