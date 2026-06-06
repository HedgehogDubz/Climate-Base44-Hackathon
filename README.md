# Aero.ai

**Clean-energy upgrades, prioritized where they protect people most.**

Aero.ai is an AI-powered clean-energy *triage* platform for New York City. It answers one core
question for building owners, homeowners, NYC agencies, and community organizations:

> **Given this building, portfolio, or neighborhood, what should be fixed first to reduce emissions,
> lower costs, and protect vulnerable communities?**

It prioritizes **climate justice first**, then surfaces practical **business / building-owner / homeowner ROI**
underneath — like *TurboTax + Google Maps + an AI climate consultant for building upgrades*.

---

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
```

Node 18+ required. Sample NYC buildings and a demo portfolio are seeded automatically on first load
(persisted in `localStorage`).

---

## What's inside

| Feature | Route | Notes |
|---|---|---|
| Landing page | `/` | Hero, value cards, three demo paths |
| Building Search | `/search` | Address / ZIP / borough / neighborhood / BBL; add buildings manually |
| Upload Analyzer | `/upload` | Auto-detects file category, AI-extracts fields w/ confidence + source + provenance |
| Aero Priority Dashboard | `/dashboard` | Score gauge, emissions, savings, charts, LL97 risk, model card |
| Fix First Plan | `/plan` | Ranked upgrades w/ cost/savings/CO₂e/payback/confidence/next step |
| Budget Simulator | `/budget` | Greedy knapsack packs the best package for any budget |
| Portfolio Mode | `/portfolio` | Upload a CSV → Top-10 + 6 ranked output sections |
| NYC Climate Map | `/map` | Leaflet map: HVI / EJ / canopy / air-quality layers + building markers |
| AI Copilot | `/copilot` | Plain-language Q&A that **cites the data behind every answer** |
| Report Generator | `/report` | 5 report types, print/export |

### The Aero Priority Score (0–100)
A climate-justice-weighted composite of: climate-justice impact, heat vulnerability, health/air quality,
emissions-reduction potential, utility savings, ROI/payback, feasibility, and model confidence.
Justice + heat + health carry **46%** of the weight; ROI + savings + emissions **44%**.

---

## Architecture

```
src/
  lib/
    datasets.js        Public dataset layer (LL84, PLUTO, HVI, canopy, EJ/health, NOAA, EPA, ACS)
    mlService.js       ML prediction contract — Aero Priority Score, emissions, confidence, SHAP-style importances
    recommendations.js Recommendation engine (20-measure catalog) + budget optimizer
    extraction.js      File-category auto-detect + AI-extraction simulation + real CSV parsing
    entities.js        Base44-compatible entity SDK (localStorage CRUD; swap for @base44/sdk)
    seed.js            Demo buildings + sample portfolio CSV
  components/          Design system (AeroScoreCard, RecommendationCard, badges, goal selector…)
  pages/               The 10 feature pages
  store/AppContext.jsx Global state (active building, goals, derived prediction + recommendations)
ml/
  train.py            13-step training pipeline (load→clean→join→engineer→train→eval→SHAP→save)
  serve.py            FastAPI service exposing the same prediction contract
  requirements.txt
```

### Data provenance, always labeled
Every value is tagged: **user-provided**, **AI-extracted**, **public dataset**, **estimated**, or **missing**.

### Database schema
The entity SDK implements all spec tables: `Users`, `Buildings`, `UploadedFiles`,
`ExtractedBuildingData`, `PublicDatasetMatches`, `MLPredictions`, `Recommendations`, `PortfolioAnalyses`.

---

## Base44 / backend portability

- **Entities** — `src/lib/entities.js` mirrors the Base44 entity API (`list/get/filter/create/bulkCreate/update/delete`).
  Replace the localStorage implementation with `@base44/sdk` and the pages don't change.
- **ML** — `src/lib/mlService.js` is a deterministic, fully-explainable model so the app works offline.
  `predictBuilding()` returns the integration contract; point it at `ml/serve.py` (`POST /predict`) to use a
  trained LightGBM model instead. The Aero Priority Score weights live in one place and match across both.

---

## ML training pipeline

```bash
pip install -r ml/requirements.txt
python ml/train.py --data ./data --out ./ml/artifacts
uvicorn ml.serve:app --port 8000
```

Predicts emissions intensity (tCO₂e/sf/yr), evaluated with **MAE / RMSE / R²** under 5-fold **spatial**
cross-validation (grouped by neighborhood to avoid leakage), with SHAP feature importances and a versioned model card.

**Public dataset sources:** NYC Open Data (LL84 Benchmarking, PLUTO), DOHMH (Heat Vulnerability Index,
Environment & Health Data Portal), NYC Parks (tree canopy / LiDAR), NOAA NCEI (weather normals),
EPA (eGRID + GHG emission factors), U.S. Census Bureau (ACS).

---

## Trust, safety & guardrails

Costs/savings/CO₂e are **estimated ranges, never exact claims**; confidence is shown on every estimate;
user data is separated from public-data estimates; no tenant-level private data is exposed; no medical
diagnoses or legal-compliance determinations are made; unfound buildings are reported honestly (no
fabricated dataset matches). Persistent disclaimer:

> *Aero.ai provides decision-support estimates based on uploaded information, public datasets, and machine-learning
> predictions. Results are not a substitute for professional engineering, legal, financial, or medical advice.*
