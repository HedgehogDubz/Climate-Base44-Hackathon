// =============================================================================
// Aero.ai — File Extraction Service (AI-extraction simulation)
// -----------------------------------------------------------------------------
// Simulates the document-understanding layer: auto-detects file category, then
// "extracts" structured building fields with per-field confidence + source
// location + provenance label. Real CSV/portfolio text is genuinely parsed.
// =============================================================================

export const FILE_CATEGORIES = [
  "Utility bill", "Energy benchmarking report", "Building portfolio spreadsheet",
  "Maintenance record", "Retrofit proposal", "Invoice", "Inspection report", "Other / unknown",
];

const CATEGORY_HINTS = [
  { cat: "Utility bill", kw: ["bill", "coned", "con edison", "national grid", "utility", "statement", "kwh", "therm"] },
  { cat: "Energy benchmarking report", kw: ["benchmark", "ll84", "ll97", "energy star", "portfolio manager", "eui"] },
  { cat: "Building portfolio spreadsheet", kw: ["portfolio", "buildings", "roster", ".csv", ".xlsx", "assets"] },
  { cat: "Maintenance record", kw: ["maintenance", "boiler log", "service", "hvac log", "work order"] },
  { cat: "Retrofit proposal", kw: ["retrofit", "proposal", "scope of work", "upgrade", "esco"] },
  { cat: "Invoice", kw: ["invoice", "receipt", "amount due", "remittance"] },
  { cat: "Inspection report", kw: ["inspection", "audit", "ashrae", "violation", "report"] },
];

export function detectCategory(fileName = "", text = "") {
  const hay = (fileName + " " + text).toLowerCase();
  let best = { cat: "Other / unknown", score: 0 };
  for (const h of CATEGORY_HINTS) {
    const score = h.kw.reduce((a, k) => a + (hay.includes(k) ? 1 : 0), 0);
    if (score > best.score) best = { cat: h.cat, score };
  }
  return best.cat;
}

// Field templates per category, with plausible value generators keyed off the
// file name so the same file always extracts the same data (deterministic).
function seededPick(seed, arr) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
}
function seededNum(seed, lo, hi) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  const f = (h >>> 0) / 4294967295;
  return Math.round(lo + f * (hi - lo));
}

const SAMPLE_ADDRESSES = [
  { address: "1340 Webster Ave", borough: "Bronx", zip: "10456", property_type: "Multifamily Housing" },
  { address: "415 E 116th St", borough: "Manhattan", zip: "10029", property_type: "Multifamily Housing" },
  { address: "560 Rockaway Ave", borough: "Brooklyn", zip: "11212", property_type: "Multifamily Housing" },
  { address: "88-19 Sutphin Blvd", borough: "Queens", zip: "11432", property_type: "Retail" },
];

export function simulateExtraction(fileName, category) {
  const seed = fileName || "file";
  const fields = [];
  const add = (field_name, extracted_value, source_location, confidence_score, provenance = "ai_extracted") =>
    fields.push({ field_name, extracted_value, source_location, confidence_score, provenance, is_user_confirmed: false });

  const site = seededPick(seed, SAMPLE_ADDRESSES);

  // Common identity fields
  add("Building address", site.address, "Page 1 · header block", seededNum(seed + "a", 84, 97));
  add("Borough", site.borough, "Page 1 · service address", seededNum(seed + "b", 80, 95));
  add("ZIP code", site.zip, "Page 1 · service address", seededNum(seed + "z", 86, 98));

  if (category === "Utility bill" || category === "Invoice") {
    add("Electricity usage", `${seededNum(seed + "e", 180000, 920000).toLocaleString()} kWh/yr`, "Usage summary · annualized", seededNum(seed + "e2", 72, 90));
    add("Gas usage", `${seededNum(seed + "g", 90000, 540000).toLocaleString()} kBtu/yr`, "Therms × 100, annualized", seededNum(seed + "g2", 66, 86));
    add("Monthly utility cost", `$${seededNum(seed + "m", 4200, 38000).toLocaleString()}`, "Amount due block", seededNum(seed + "m2", 88, 97));
    add("Annual utility cost", `$${seededNum(seed + "y", 60000, 410000).toLocaleString()}`, "Extrapolated from 12-mo history", seededNum(seed + "y2", 58, 78), "estimated");
    add("Peak usage period", seededPick(seed, ["Jul–Aug (cooling)", "Dec–Feb (heating)", "Jul (cooling)"]), "Usage chart", seededNum(seed + "p", 60, 80));
  } else if (category === "Energy benchmarking report") {
    add("Property type", site.property_type, "Property details", seededNum(seed + "t", 88, 98));
    add("Square footage", `${seededNum(seed + "s", 45000, 420000).toLocaleString()} sf`, "Gross floor area", seededNum(seed + "s2", 84, 96));
    add("Energy Use Intensity", `${seededNum(seed + "i", 58, 168)} kBtu/sf`, "Metrics table · Site EUI", seededNum(seed + "i2", 86, 97));
    add("ENERGY STAR score", `${seededNum(seed + "es", 21, 84)}`, "Score box", seededNum(seed + "es2", 82, 95));
    add("Emissions data", `${seededNum(seed + "co", 240, 2600).toLocaleString()} tCO₂e/yr`, "GHG section", seededNum(seed + "co2", 80, 93));
    add("Year built", `${seededNum(seed + "yr", 1910, 2008)}`, "Building details", seededNum(seed + "yr2", 70, 88));
  } else if (category === "Maintenance record" || category === "Inspection report") {
    add("Boiler type", seededPick(seed, ["Dual-fuel steam (gas/#2 oil)", "Hot-water gas-fired", "#4 fuel oil steam"]), "Equipment list", seededNum(seed + "bo", 70, 88));
    add("Equipment age", `${seededNum(seed + "ea", 12, 41)} years`, "Nameplate / service log", seededNum(seed + "ea2", 60, 82));
    add("HVAC type", seededPick(seed, ["PTAC units", "Central steam radiators", "Rooftop DX + steam"]), "Mechanical notes", seededNum(seed + "h", 64, 84));
    add("Maintenance issues", seededPick(seed, ["Recurring radiator imbalance; tenant heat complaints", "Boiler short-cycling; flue inefficiency", "Roof leaks near parapet; insulation damp"]), "Findings", seededNum(seed + "mi", 56, 76));
    add("Tenant comfort complaints", seededPick(seed, ["Overheating upper floors; drafts on lower", "Cold units in winter; high bills", "Uneven cooling in summer"]), "Complaint log", seededNum(seed + "tc", 52, 72));
  } else if (category === "Retrofit proposal") {
    add("Property type", site.property_type, "Cover page", seededNum(seed + "t", 80, 94));
    add("Square footage", `${seededNum(seed + "s", 60000, 380000).toLocaleString()} sf`, "Project summary", seededNum(seed + "s2", 78, 92));
    add("Repair / project cost", `$${seededNum(seed + "rc", 180000, 2400000).toLocaleString()}`, "Cost estimate table", seededNum(seed + "rc2", 74, 90));
    add("Insulation/window issues", seededPick(seed, ["Single-pane windows; minimal wall insulation", "Failing window seals on west façade", "Uninsulated roof deck"]), "Scope of work", seededNum(seed + "iw", 62, 82));
    add("HVAC type", seededPick(seed, ["Proposed air-source heat pumps", "New condensing boilers", "VRF retrofit"]), "Proposed measures", seededNum(seed + "h", 70, 88));
  } else {
    add("Square footage", `${seededNum(seed + "s", 30000, 300000).toLocaleString()} sf`, "Detected in document body", seededNum(seed + "s2", 48, 70), "estimated");
    add("Notes", "Mixed document — extracted scattered usage and address hints.", "Multiple sections", seededNum(seed + "no", 40, 62));
  }

  // Fields we couldn't find → flagged as missing
  const missing = [];
  const wanted = ["Square footage", "Year built", "Property type", "Number of units"];
  for (const w of wanted) {
    if (!fields.some((f) => f.field_name === w)) missing.push(w);
  }

  const avgConf = Math.round(fields.reduce((a, f) => a + f.confidence_score, 0) / fields.length);
  return { fields, missing, confidence_score: avgConf, category };
}

// -----------------------------------------------------------------------------
// Real CSV parsing for portfolio uploads. Maps loose header names to our schema.
// -----------------------------------------------------------------------------
const HEADER_MAP = {
  address: ["address", "building address", "street", "location"],
  building_name: ["name", "building name", "property", "asset"],
  borough: ["borough", "boro"],
  zip_code: ["zip", "zip code", "zipcode", "postal"],
  bbl: ["bbl", "borough block lot"],
  property_type: ["property type", "type", "use", "propertytype"],
  square_feet: ["sqft", "square feet", "sf", "gross floor area", "gfa", "area"],
  year_built: ["year built", "yearbuilt", "year", "built"],
  units: ["units", "# units", "dwelling units", "apartments"],
  eui: ["eui", "energy use intensity", "site eui"],
  energy_star_score: ["energy star", "energystar", "es score", "score"],
  annual_utility_cost: ["annual cost", "utility cost", "energy cost", "annual utility cost"],
  electricity_kwh: ["electricity", "kwh", "elec kwh", "electricity (kwh)"],
  gas_kbtu: ["gas", "gas kbtu", "natural gas", "gas (kbtu)"],
  neighborhood: ["neighborhood", "nta", "community"],
};

function matchHeader(h) {
  const k = h.trim().toLowerCase();
  for (const [field, aliases] of Object.entries(HEADER_MAP)) {
    if (aliases.includes(k)) return field;
  }
  return null;
}

function splitCSVLine(line) {
  const out = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQ = !inQ;
    else if (c === "," && !inQ) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parsePortfolioCSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length);
  if (!lines.length) return [];
  const headers = splitCSVLine(lines[0]).map(matchHeader);
  const numeric = new Set(["square_feet", "year_built", "units", "eui", "energy_star_score", "annual_utility_cost", "electricity_kwh", "gas_kbtu"]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    const obj = {};
    headers.forEach((field, idx) => {
      if (!field) return;
      let v = cells[idx];
      if (v == null || v === "") return;
      if (numeric.has(field)) v = Number(String(v).replace(/[$,sf\s]/gi, "")) || undefined;
      obj[field] = v;
    });
    if (Object.keys(obj).length) rows.push(obj);
  }
  return rows;
}
