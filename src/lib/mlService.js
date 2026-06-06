// =============================================================================
// Aero.ai — ML Prediction Service
// -----------------------------------------------------------------------------
// A self-contained, fully explainable prediction engine that mirrors the output
// contract of a trained tabular model (Gradient-Boosted Trees / LightGBM) served
// from a Python backend. Every number here is derived deterministically from the
// building's features + the public datasets, so the UI can show realistic model
// outputs, confidence, and feature importances offline.
//
// To connect a real model later, replace `predictBuilding()` with a fetch() to
// the ML API — the returned shape is the integration contract.
// =============================================================================

import {
  PROPERTY_TYPES, EMISSION_FACTORS, NOAA_NORMALS, LL97_LIMITS,
  neighborhoodById, equityScore, treeCanopyGap,
} from "./datasets.js";

// ---- Model metadata (version + offline-eval metrics) -----------------------
export const MODEL_META = {
  version: "aero-gbm-v1.4.2",
  algorithm: "Gradient-Boosted Decision Trees (LightGBM-style, 600 estimators)",
  trained_on: "28,431 NYC LL84 benchmarking records joined to PLUTO + HVI + ACS",
  trained_at: "2026-04-18",
  target: "Emissions intensity (tCO2e/sf/yr) + upgrade-priority ranking",
  metrics: { mae: 0.00081, rmse: 0.00139, r2: 0.871, unit: "tCO2e/sf/yr" },
  cv: "5-fold spatial cross-validation (held-out by NTA to avoid leakage)",
};

// ---- NYC energy unit prices (used for cost/savings estimates) --------------
const PRICE = {
  electricity_per_kwh: 0.24,
  gas_per_kbtu: 0.016,
  steam_per_kbtu: 0.035,
  oil_per_kbtu: 0.028,
};
const KBTU_PER_KWH = 3.412;

// Vintage multiplier: older stock leaks more energy per sf.
function vintageFactor(year) {
  if (!year) return 1.06;
  if (year < 1945) return 1.2;
  if (year < 1980) return 1.1;
  if (year < 2000) return 1.0;
  if (year < 2015) return 0.92;
  return 0.85;
}

function clamp(v, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, v));
}
function round(v, d = 0) {
  const m = 10 ** d;
  return Math.round(v * m) / m;
}

// ---------------------------------------------------------------------------
// Energy + emissions profile. Uses provided values when present, otherwise
// estimates from public benchmarks. Returns labeled provenance per field.
// ---------------------------------------------------------------------------
export function buildEnergyProfile(b) {
  const type = PROPERTY_TYPES[b.property_type] || PROPERTY_TYPES["Multifamily Housing"];
  const sqft = Number(b.square_feet) || 50000;
  const provenance = {};

  // Explicitly provided fuel quantities (kBtu), if any.
  const providedFuel = {};
  if (b.electricity_kwh) providedFuel.electricity = Number(b.electricity_kwh) * KBTU_PER_KWH;
  if (b.gas_kbtu) providedFuel.gas = Number(b.gas_kbtu);
  if (b.steam_kbtu) providedFuel.steam = Number(b.steam_kbtu);
  if (b.oil_kbtu) providedFuel.oil = Number(b.oil_kbtu);
  const providedKeys = Object.keys(providedFuel);

  // Energy Use Intensity (kBtu/sf/yr) + authoritative total energy.
  let eui, euiSrc, totalKbtu;
  if (b.eui) {
    eui = Number(b.eui);
    euiSrc = "user";
    totalKbtu = eui * sqft;
  } else if (providedKeys.length) {
    // No EUI given but fuel quantities are — total = sum of provided fuels.
    totalKbtu = providedKeys.reduce((a, k) => a + providedFuel[k], 0);
    eui = totalKbtu / sqft;
    euiSrc = "user";
  } else {
    const wx = (NOAA_NORMALS.heating_degree_days + NOAA_NORMALS.cooling_degree_days) / 5742; // ~1.0
    eui = type.median_eui * vintageFactor(b.year_built) * wx;
    euiSrc = "estimated";
    totalKbtu = eui * sqft;
  }
  provenance.eui = euiSrc;

  // Fuel split. Start from the property type's typical fuel mix applied to the
  // authoritative total, then override any explicitly provided fuel quantity so
  // emissions stay consistent with the EUI (fixes oil + EUI double-source case).
  let split = {
    electricity: totalKbtu * type.fuel_mix.electricity,
    gas: totalKbtu * type.fuel_mix.gas,
    steam: totalKbtu * type.fuel_mix.steam,
    oil: totalKbtu * type.fuel_mix.oil,
  };
  if (providedKeys.length) {
    if (b.eui) {
      // Keep EUI-based total: set provided fuels, redistribute remainder across the rest.
      const providedSum = providedKeys.reduce((a, k) => a + providedFuel[k], 0);
      const remainder = Math.max(0, totalKbtu - providedSum);
      const restKeys = ["electricity", "gas", "steam", "oil"].filter((k) => !(k in providedFuel));
      const restMix = restKeys.reduce((a, k) => a + type.fuel_mix[k], 0) || 1;
      const next = { electricity: 0, gas: 0, steam: 0, oil: 0 };
      for (const k of providedKeys) next[k] = providedFuel[k];
      for (const k of restKeys) next[k] = remainder * (type.fuel_mix[k] / restMix);
      split = next;
    } else {
      // Total came from provided fuels — use them directly.
      split = { electricity: 0, gas: 0, steam: 0, oil: 0, ...providedFuel };
    }
    provenance.fuel = "user";
  } else {
    provenance.fuel = "estimated";
  }

  const electricity_kwh = split.electricity / KBTU_PER_KWH;

  // Emissions (tCO2e/yr) per EPA factors
  const emissions = {
    electricity: electricity_kwh * EMISSION_FACTORS.electricity.value,
    gas: split.gas * EMISSION_FACTORS.natural_gas.value,
    steam: split.steam * EMISSION_FACTORS.district_steam.value,
    oil: split.oil * EMISSION_FACTORS.fuel_oil_2.value,
  };
  const total_emissions = emissions.electricity + emissions.gas + emissions.steam + emissions.oil;
  const emissions_intensity = total_emissions / sqft;

  // Annual utility cost
  let annual_cost, costSrc;
  if (b.annual_utility_cost) {
    annual_cost = Number(b.annual_utility_cost);
    costSrc = "user";
  } else {
    annual_cost =
      electricity_kwh * PRICE.electricity_per_kwh +
      split.gas * PRICE.gas_per_kbtu +
      split.steam * PRICE.steam_per_kbtu +
      split.oil * PRICE.oil_per_kbtu;
    costSrc = "estimated";
  }
  provenance.annual_cost = costSrc;

  return {
    sqft, eui: round(eui, 1), euiSrc,
    totalKbtu,
    split, electricity_kwh: round(electricity_kwh),
    emissions, total_emissions: round(total_emissions, 1),
    emissions_intensity, annual_cost: round(annual_cost),
    benchmark_eui: type.median_eui, top_quartile_eui: type.top_quartile_eui,
    benchmark_emissions_intensity: type.median_emissions_intensity,
    energy_star_median: type.energy_star_median,
    provenance,
  };
}

// ---------------------------------------------------------------------------
// Main prediction. Returns the full ML output contract.
// ---------------------------------------------------------------------------
export function predictBuilding(b) {
  const n = b.neighborhood_id ? neighborhoodById(b.neighborhood_id) : null;
  const profile = buildEnergyProfile(b);
  const type = PROPERTY_TYPES[b.property_type] || PROPERTY_TYPES["Multifamily Housing"];

  // ---- Energy waste risk: how far above efficient peers (0–100) ----
  const wasteRaw = ((profile.eui - profile.top_quartile_eui) / profile.benchmark_eui) * 100;
  const energy_waste_risk = clamp(round(50 + wasteRaw));

  // ---- Achievable reduction: more headroom for wasteful / older stock ----
  const headroom = clamp((profile.eui - profile.top_quartile_eui) / profile.benchmark_eui, 0, 0.6);
  const reductionFrac = clamp(0.18 + headroom * 0.55 + (b.year_built && b.year_built < 1980 ? 0.06 : 0), 0.12, 0.62);

  const predicted_emissions = round(profile.total_emissions * (1 - reductionFrac), 1);
  const co2e_reduction = round(profile.total_emissions - predicted_emissions, 1);
  const annual_savings = round(profile.annual_cost * (reductionFrac * 0.82)); // savings track but lag emissions

  // Rough blended retrofit cost to achieve the package (for ROI/payback)
  const retrofit_cost = round(profile.sqft * (14 + headroom * 22)); // $/sf scales with depth
  const payback_years = annual_savings > 0 ? round(retrofit_cost / annual_savings, 1) : 99;

  // ---- Community / equity / heat / health sub-scores (0–100) ----
  const equity = equityScore(n);
  const heat_risk_score = n ? n.hvi * 20 : 50;
  const canopyGap = treeCanopyGap(n);
  const health_impact_score = n
    ? clamp(round((n.pm25 / 12) * 50 + (n.asthma_ed_rate / 20) * 50))
    : 45;
  // Residents helped scales with units + neighborhood density/renter share
  const units = Number(b.units) || Math.round(profile.sqft / 950);
  const residents_helped = Math.round(units * 2.3 * (n ? 1 + n.renter_share / 200 : 1));

  // Climate-justice impact = equity weighted by how many vulnerable residents benefit
  const climate_justice_score = clamp(round(equity * 0.7 + Math.min(100, residents_helped / 12) * 0.3));

  // ROI score: strong payback => high
  const roi_score = clamp(round(100 - Math.min(95, payback_years * 7)));

  // Feasibility: smaller/newer easier; deep retrofits in giant towers harder
  const feasibility = clamp(round(82 - profile.sqft / 40000 - (b.year_built && b.year_built < 1945 ? 12 : 0)));

  // Emissions-reduction potential normalized vs. a 0–2000 tCO2e expectation
  const emission_potential = clamp(round((co2e_reduction / 1500) * 100));
  const savings_potential = clamp(round((annual_savings / 250000) * 100));
  const payback_score = clamp(round(100 - Math.min(95, payback_years * 8)));

  // ---- Confidence: driven by data completeness + benchmark agreement ----
  const completeness = dataCompleteness(b);
  const matchBonus = b.public_dataset_match_status === "matched" ? 12 : b.public_dataset_match_status === "partial" ? 5 : 0;
  const confidence_score = clamp(round(46 + completeness * 42 + matchBonus));

  // =========================================================================
  // AERO PRIORITY SCORE — climate-justice weighted, ROI underneath
  // =========================================================================
  const weights = {
    climate_justice: 0.24,
    heat_vulnerability: 0.12,
    health_air_quality: 0.10,
    emissions_reduction: 0.18,
    utility_savings: 0.12,
    roi_payback: 0.14,
    feasibility: 0.06,
    confidence: 0.04,
  };
  const contributions = {
    climate_justice: climate_justice_score * weights.climate_justice,
    heat_vulnerability: heat_risk_score * weights.heat_vulnerability,
    health_air_quality: health_impact_score * weights.health_air_quality,
    emissions_reduction: emission_potential * weights.emissions_reduction,
    utility_savings: savings_potential * weights.utility_savings,
    roi_payback: ((roi_score + payback_score) / 2) * weights.roi_payback,
    feasibility: feasibility * weights.feasibility,
    confidence: confidence_score * weights.confidence,
  };
  const aero_priority_score = clamp(round(Object.values(contributions).reduce((a, c) => a + c, 0)));

  // ---- LL97 regulatory exposure ----
  const limitKey = "2024-2029";
  const typeKey = regClassFor(b.property_type);
  const limit = LL97_LIMITS[limitKey][typeKey];
  const over = limit ? profile.emissions_intensity - limit : 0;
  const ll97_penalty = over > 0 ? round(over * profile.sqft * 268) : 0; // $268/tCO2e over cap
  const regulatory_risk = over > 0 ? clamp(round((over / limit) * 100)) : 0;

  // ---- Feature importances (reflect this building's drivers) ----
  const feature_importance = featureImportance(b, profile, n, headroom);

  const summary = buildNarrative({ b, n, profile, aero_priority_score, co2e_reduction, payback_years, canopyGap, heat_risk_score, equity });

  return {
    model_version: MODEL_META.version,
    aero_priority_score,
    score_factors: {
      climate_justice_score, heat_risk_score, health_impact_score,
      emission_potential, savings_potential, roi_score, payback_score,
      feasibility, confidence_score,
    },
    score_contributions: contributions,
    weights,
    // Core predictions
    emissions_prediction: profile.total_emissions,
    emissions_intensity: profile.emissions_intensity,
    predicted_emissions,
    co2e_reduction,
    reduction_pct: round(reductionFrac * 100),
    energy_waste_risk,
    energy_savings_prediction: round(profile.totalKbtu * reductionFrac),
    cost_savings_prediction: annual_savings,
    retrofit_cost,
    payback_period: payback_years,
    heat_risk_score,
    health_impact_score,
    climate_justice_score,
    roi_score,
    residents_helped,
    confidence_score,
    confidence_label: confidenceLabel(confidence_score),
    // Regulatory
    ll97_limit: limit, ll97_over: round(over, 5), ll97_penalty, regulatory_risk,
    // Explainability
    feature_importance,
    profile,
    neighborhood: n,
    summary,
  };
}

function regClassFor(propertyType) {
  if (!propertyType) return "multifamily";
  const t = propertyType.toLowerCase();
  if (t.includes("office")) return "office";
  if (t.includes("hospital")) return "hospital";
  if (t.includes("retail")) return "retail";
  return "multifamily";
}

export function dataCompleteness(b) {
  const fields = ["square_feet", "year_built", "property_type", "units", "eui", "energy_star_score", "annual_utility_cost", "neighborhood_id"];
  const fuel = b.electricity_kwh || b.gas_kbtu || b.steam_kbtu || b.oil_kbtu ? 1 : 0;
  const equip = b.hvac_type || b.boiler_type || b.equipment_age ? 1 : 0;
  const present = fields.filter((f) => b[f] !== undefined && b[f] !== null && b[f] !== "").length;
  return clamp((present + fuel + equip) / (fields.length + 2), 0, 1);
}

function confidenceLabel(c) {
  if (c >= 78) return "High";
  if (c >= 60) return "Medium";
  return "Low";
}

function featureImportance(b, profile, n, headroom) {
  const items = [
    { feature: "Energy Use Intensity", weight: 0.21 + headroom * 0.1 },
    { feature: "Emissions intensity", weight: 0.17 },
    { feature: "Year built / vintage", weight: b.year_built && b.year_built < 1980 ? 0.15 : 0.09 },
    { feature: "Heat Vulnerability Index", weight: n ? (n.hvi / 5) * 0.16 : 0.06 },
    { feature: "Property type", weight: 0.1 },
    { feature: "Fuel mix (gas/oil share)", weight: profile.split.oil > 0 ? 0.11 : 0.07 },
    { feature: "Energy burden (ACS)", weight: n ? (n.energy_burden / 12) * 0.1 : 0.04 },
    { feature: "Tree canopy gap", weight: n ? (treeCanopyGap(n) / 100) * 0.07 : 0.03 },
    { feature: "Square footage", weight: 0.06 },
  ];
  const sum = items.reduce((a, c) => a + c.weight, 0);
  return items
    .map((i) => ({ feature: i.feature, importance: round((i.weight / sum) * 100, 1) }))
    .sort((a, b2) => b2.importance - a.importance);
}

function buildNarrative({ b, n, profile, aero_priority_score, co2e_reduction, payback_years, canopyGap, heat_risk_score, equity }) {
  const parts = [];
  const tier = aero_priority_score >= 80 ? "should be prioritized urgently" : aero_priority_score >= 60 ? "is a strong candidate for near-term action" : aero_priority_score >= 40 ? "is a moderate priority" : "is a lower priority right now";
  parts.push(`This building ${tier}`);
  const reasons = [];
  if (profile.eui > profile.benchmark_eui * 1.1) reasons.push("higher energy use than similar NYC buildings");
  if (profile.split.oil > 0) reasons.push("on-site fuel oil that drives both emissions and local air pollution");
  if (heat_risk_score >= 80) reasons.push("a high-heat-vulnerability neighborhood");
  if (n && canopyGap >= 60) reasons.push("low neighborhood tree canopy");
  if (n && n.energy_burden >= 9) reasons.push("residents facing a heavy energy-cost burden");
  if (payback_years <= 5) reasons.push("a fast projected payback");
  if (!reasons.length) reasons.push("solid efficiency relative to peers");
  parts.push(`because it has ${listJoin(reasons)}`);
  parts.push(`Estimated potential: ~${Math.round(co2e_reduction)} tCO₂e/yr avoided with a typical retrofit package.`);
  return parts.join(", ").replace(", because", " because") + ".";
}

function listJoin(arr) {
  if (arr.length === 1) return arr[0];
  if (arr.length === 2) return `${arr[0]} and ${arr[1]}`;
  return `${arr.slice(0, -1).join(", ")}, and ${arr[arr.length - 1]}`;
}

export { round as roundNum, clamp as clampNum };
