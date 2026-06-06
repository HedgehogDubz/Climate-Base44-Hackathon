// =============================================================================
// Aero.ai — Recommendation Engine + Budget Optimizer
// -----------------------------------------------------------------------------
// Turns a building's energy profile + ML prediction + the user's goals into a
// ranked "Fix First Plan", and packs the best set of upgrades into a budget.
// =============================================================================

import { roundNum as round, clampNum as clamp } from "./mlService.js";

// Goal catalog — what the user can optimize for.
export const GOALS = [
  { id: "emissions", label: "Lower emissions", icon: "Leaf" },
  { id: "bills", label: "Lower bills", icon: "DollarSign" },
  { id: "health", label: "Improve health & air quality", icon: "HeartPulse" },
  { id: "equity", label: "Protect underserved communities", icon: "Users" },
  { id: "heat", label: "Reduce heat risk", icon: "ThermometerSun" },
  { id: "roi", label: "Improve ROI", icon: "TrendingUp" },
  { id: "regulations", label: "Prepare for regulations", icon: "Scale" },
  { id: "all", label: "All of the above", icon: "Sparkles" },
];

// -----------------------------------------------------------------------------
// Upgrade catalog. Each entry models its effect as fractions of the building's
// energy/emissions/cost, plus a cost model ($/sf or flat). `tags` map to goals.
// `condition(b, p)` gates applicability.
// -----------------------------------------------------------------------------
const CATALOG = [
  { type: "Weatherization + air sealing", cat: "envelope", costPerSf: 3.5, energyFrac: 0.09, emFrac: 0.08, difficulty: "Low", justice: "high", health: 0.3, heat: 0.5, tags: ["bills", "emissions", "equity", "heat"], next: "Schedule a blower-door test with a BPI-certified contractor." },
  { type: "Window sealing & repair", cat: "envelope", costPerSf: 2.2, energyFrac: 0.05, emFrac: 0.04, difficulty: "Low", justice: "high", health: 0.2, heat: 0.4, tags: ["bills", "emissions", "heat"], next: "Inventory drafty windows; prioritize north/west exposures." },
  { type: "Attic / roof insulation", cat: "envelope", costPerSf: 2.8, energyFrac: 0.07, emFrac: 0.06, difficulty: "Low", justice: "medium", health: 0.2, heat: 0.6, tags: ["bills", "emissions", "heat"], next: "Verify current R-value; target R-49 at roof." },
  { type: "LED lighting retrofit", cat: "electric", costPerSf: 1.6, energyFrac: 0.06, emFrac: 0.05, difficulty: "Low", justice: "medium", health: 0.1, heat: 0.1, tags: ["bills", "emissions", "roi"], next: "Audit fixtures; bundle with utility instant-rebate program." },
  { type: "Smart thermostats & controls", cat: "controls", costPerSf: 0.9, energyFrac: 0.05, emFrac: 0.05, difficulty: "Low", justice: "medium", health: 0.1, heat: 0.3, tags: ["bills", "emissions", "roi"], next: "Pilot on one riser/floor before full rollout." },
  { type: "Building controls optimization (retro-commissioning)", cat: "controls", costPerSf: 1.4, energyFrac: 0.08, emFrac: 0.07, difficulty: "Medium", justice: "medium", health: 0.2, heat: 0.3, tags: ["bills", "emissions", "regulations", "roi"], next: "Engage an RCx provider for a system-level tune-up." },
  { type: "Heat pump conversion (electrification)", cat: "hvac", costPerSf: 16, energyFrac: 0.32, emFrac: 0.45, difficulty: "High", justice: "high", health: 0.7, heat: 0.7, tags: ["emissions", "health", "regulations", "equity"], next: "Commission a feasibility + electrical-capacity study.", condition: (b, p) => p.profile.split.gas > 0 || p.profile.split.oil > 0 },
  { type: "High-efficiency boiler replacement", cat: "hvac", costPerSf: 7, energyFrac: 0.14, emFrac: 0.12, difficulty: "Medium", justice: "medium", health: 0.4, heat: 0.2, tags: ["emissions", "bills", "regulations"], next: "Get boiler age/efficiency from your operator; size correctly.", condition: (b, p) => p.profile.split.gas > 0 || p.profile.split.oil > 0 },
  { type: "Fuel-oil to clean heat conversion", cat: "hvac", costPerSf: 9, energyFrac: 0.18, emFrac: 0.28, difficulty: "High", justice: "high", health: 0.8, heat: 0.2, tags: ["emissions", "health", "equity", "regulations"], next: "Plan #4/#6 oil phase-out ahead of NYC deadlines.", condition: (b, p) => p.profile.split.oil > 0 },
  { type: "Rooftop solar PV", cat: "generation", costPerSf: 6, energyFrac: 0.12, emFrac: 0.1, difficulty: "Medium", justice: "medium", health: 0.1, heat: 0.2, tags: ["emissions", "bills", "roi"], next: "Run a rooftop solar-access study; check structural capacity." },
  { type: "Community solar enrollment", cat: "generation", flat: 0, energyFrac: 0.0, emFrac: 0.06, difficulty: "Low", justice: "high", health: 0.0, heat: 0.0, tags: ["emissions", "equity", "bills"], next: "Enroll tenants in a NYSERDA community-solar subscription." },
  { type: "Cool (reflective) roof", cat: "envelope", costPerSf: 1.8, energyFrac: 0.03, emFrac: 0.03, difficulty: "Low", justice: "high", health: 0.3, heat: 0.9, tags: ["heat", "health", "equity", "emissions"], next: "Apply a CRRC-rated reflective coating at next roof cycle." },
  { type: "Green roof", cat: "envelope", costPerSf: 22, energyFrac: 0.04, emFrac: 0.03, difficulty: "High", justice: "high", health: 0.4, heat: 0.95, tags: ["heat", "health", "equity"], next: "Assess structural load capacity for a green-roof assembly." },
  { type: "Ventilation & indoor air-quality upgrade", cat: "hvac", costPerSf: 4, energyFrac: 0.02, emFrac: 0.02, difficulty: "Medium", justice: "high", health: 0.9, heat: 0.2, tags: ["health", "equity"], next: "Add MERV-13 filtration + balanced ventilation." },
  { type: "Battery storage", cat: "generation", costPerSf: 5, energyFrac: 0.02, emFrac: 0.04, difficulty: "High", justice: "medium", health: 0.1, heat: 0.3, tags: ["emissions", "roi"], next: "Size storage to shave peak demand charges." },
  { type: "Demand-response participation", cat: "controls", flat: 0, energyFrac: 0.02, emFrac: 0.03, difficulty: "Low", justice: "medium", health: 0.1, heat: 0.2, tags: ["bills", "emissions", "roi"], next: "Enroll in Con Edison / NYISO demand-response program." },
  { type: "EV charging readiness", cat: "electric", costPerSf: 1.2, energyFrac: 0.0, emFrac: 0.01, difficulty: "Medium", justice: "low", health: 0.2, heat: 0.0, tags: ["regulations"], next: "Run panel make-ready conduit during next electrical work." },
  { type: "Refrigerant leak inspection", cat: "hvac", flat: 4500, energyFrac: 0.02, emFrac: 0.05, difficulty: "Low", justice: "low", health: 0.1, heat: 0.1, tags: ["emissions"], next: "Schedule EPA Section 608 leak inspection on chillers." },
  { type: "HVAC preventive maintenance", cat: "hvac", costPerSf: 0.6, energyFrac: 0.04, emFrac: 0.03, difficulty: "Low", justice: "medium", health: 0.3, heat: 0.2, tags: ["bills", "emissions", "roi"], next: "Set a quarterly PM schedule; replace filters." },
  { type: "Energy audit (ASHRAE Level II)", cat: "audit", flat: 12000, energyFrac: 0.0, emFrac: 0.0, difficulty: "Low", justice: "medium", health: 0.1, heat: 0.1, tags: ["regulations", "roi"], next: "Commission an ASHRAE Level II audit to confirm measures." },
  { type: "Tenant education & comfort program", cat: "people", flat: 6000, energyFrac: 0.03, emFrac: 0.02, difficulty: "Low", justice: "high", health: 0.4, heat: 0.4, tags: ["equity", "health", "bills"], next: "Launch a tenant energy + heat-safety outreach campaign." },
];

const JUSTICE_WEIGHT = { high: 1.0, medium: 0.6, low: 0.3 };

export function generateRecommendations(building, prediction, goals = ["all"]) {
  const p = prediction;
  const sqft = p.profile.sqft;
  const annualCost = p.profile.annual_cost;
  const annualEmissions = p.profile.total_emissions;
  const goalSet = new Set(goals.includes("all") ? GOALS.filter((g) => g.id !== "all").map((g) => g.id) : goals);
  const equity = p.climate_justice_score;

  const items = CATALOG.filter((u) => !u.condition || u.condition(building, p)).map((u) => {
    const cost = u.flat != null ? u.flat : Math.round(u.costPerSf * sqft);
    const costLow = Math.round(cost * 0.78);
    const costHigh = Math.round(cost * 1.32);
    const savings = Math.round(annualCost * u.energyFrac);
    const savingsLow = Math.round(savings * 0.75);
    const savingsHigh = Math.round(savings * 1.3);
    const co2e = round(annualEmissions * u.emFrac, 1);
    const payback = savings > 0 ? round(cost / savings, 1) : (u.flat === 0 ? 0 : 99);

    // Goal-weighted priority score for ranking
    const goalMatch = u.tags.filter((t) => goalSet.has(t)).length / Math.max(1, goalSet.size);
    const justiceFactor = JUSTICE_WEIGHT[u.justice] * (equity / 100);
    const paybackScore = payback <= 0 ? 1 : clamp(1 - payback / 15, 0, 1);
    const impactScore = clamp(co2e / (annualEmissions * 0.4 + 1), 0, 1);

    let score = 0;
    score += impactScore * (goalSet.has("emissions") ? 0.3 : 0.18);
    score += paybackScore * (goalSet.has("roi") || goalSet.has("bills") ? 0.3 : 0.18);
    score += justiceFactor * (goalSet.has("equity") ? 0.3 : 0.16);
    score += u.health * (goalSet.has("health") ? 0.18 : 0.06);
    score += u.heat * (goalSet.has("heat") ? 0.16 : 0.05);
    score += goalMatch * 0.18;
    if (u.difficulty === "Low") score += 0.06;

    const confidence = clamp(round((p.confidence_score / 100) * (u.flat === 0 ? 0.9 : 1) * 100));

    return {
      upgrade_type: u.type, category: u.cat,
      estimated_cost_low: costLow, estimated_cost_high: costHigh,
      estimated_savings_low: savingsLow, estimated_savings_high: savingsHigh,
      estimated_co2e_reduction: co2e,
      payback_period: payback,
      difficulty: u.difficulty,
      confidence_score: confidence,
      confidence_label: confidence >= 78 ? "High" : confidence >= 60 ? "Medium" : "Low",
      justice_benefit: u.justice,
      reasoning: reasonFor(u, p, goalSet),
      next_step: u.next,
      _score: score,
    };
  });

  items.sort((a, b) => b._score - a._score);
  return items.map((it, i) => ({ ...it, recommendation_rank: i + 1 }));
}

function reasonFor(u, p, goalSet) {
  const bits = [];
  if (u.justice === "high" && p.climate_justice_score >= 60) bits.push("delivers direct benefits to a vulnerable community");
  if (u.heat >= 0.8 && p.heat_risk_score >= 60) bits.push("cuts indoor heat risk where it's most acute");
  if (u.health >= 0.7) bits.push("improves indoor air quality and resident health");
  if (u.difficulty === "Low") bits.push("low-cost with fast payback");
  if (u.emFrac >= 0.2) bits.push("removes a large share of the building's emissions");
  if (!bits.length) bits.push("a solid efficiency measure for this building type");
  return cap(bits[0]) + (bits[1] ? ` — and ${bits[1]}` : "") + ".";
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// -----------------------------------------------------------------------------
// Budget optimizer — greedy pack by (impact + savings) per dollar, climate-
// justice weighted, until the budget is exhausted.
// -----------------------------------------------------------------------------
export function optimizeForBudget(recommendations, budget, prediction) {
  const equity = prediction.climate_justice_score / 100;
  const scored = recommendations
    .map((r) => {
      const cost = Math.max(1, (r.estimated_cost_low + r.estimated_cost_high) / 2);
      const savings = (r.estimated_savings_low + r.estimated_savings_high) / 2;
      const justice = JUSTICE_WEIGHT[r.justice_benefit] * equity;
      const value = (r.estimated_co2e_reduction * 60 + savings * 1.4 + justice * 8000) / cost;
      return { ...r, _cost: cost, _savings: savings, _value: value };
    })
    .sort((a, b) => b._value - a._value);

  const selected = [];
  let spent = 0, savings = 0, co2e = 0, residents = 0;
  for (const r of scored) {
    if (spent + r._cost <= budget) {
      selected.push(r);
      spent += r._cost;
      savings += r._savings;
      co2e += r.estimated_co2e_reduction;
    }
  }
  // residents helped scales with selected justice-weighted measures
  residents = Math.round((prediction.residents_helped || 0) * Math.min(1, selected.length / 5));
  const payback = savings > 0 ? round(spent / savings, 1) : 0;
  const cjScore = selected.length
    ? round(selected.reduce((a, r) => a + JUSTICE_WEIGHT[r.justice_benefit], 0) / selected.length * 100)
    : 0;

  return {
    budget,
    selected: selected.map((r, i) => ({ ...r, implementation_order: i + 1 })),
    total_cost: round(spent),
    total_savings: round(savings),
    total_co2e: round(co2e, 1),
    payback_period: payback,
    residents_helped: residents,
    climate_justice_score: cjScore,
    leftover: round(budget - spent),
  };
}

export const BUDGET_PRESETS = [5000, 25000, 100000, 500000, 1000000];
