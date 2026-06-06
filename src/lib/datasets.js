// =============================================================================
// Aero.ai — Public Dataset Integration Layer
// -----------------------------------------------------------------------------
// Realistic, structured stand-ins for the public NYC + federal datasets that
// power Aero.ai's benchmarking and ML features. Each export documents the real
// source it mirrors so the app can later swap to live API/CSV ingestion without
// touching downstream logic.
//
//   1. NYC Building Energy & Water Benchmarking (LL84/LL97)
//   2. NYC PLUTO / MapPLUTO
//   3. NYC Heat Vulnerability Index (HVI)
//   4. NYC Tree Canopy / Green Space
//   5. NYC Environmental Justice / Public Health (air quality, asthma)
//   6. NOAA Weather (cooling/heating degree days)
//   7. EPA Emissions Factors
//   8. Census / ACS (income, energy burden proxy, renter share)
// =============================================================================

export const DATASET_REGISTRY = [
  { id: "ll84", name: "NYC Building Energy & Water Benchmarking", agency: "NYC Mayor's Office of Climate & Environmental Justice", vintage: "2023", fields: ["Energy Use", "Water Use", "GHG Emissions", "Property Type", "ENERGY STAR Score", "Energy Use Intensity"], status: "connected" },
  { id: "pluto", name: "NYC PLUTO / MapPLUTO", agency: "NYC Dept. of City Planning", vintage: "v23.1", fields: ["Lot Area", "Building Class", "Year Built", "Floor Area", "Units", "Land Use", "Zoning", "BBL"], status: "connected" },
  { id: "hvi", name: "NYC Heat Vulnerability Index", agency: "NYC Dept. of Health (DOHMH)", vintage: "2023", fields: ["Heat Risk", "Social Vulnerability", "Heat Exposure"], status: "connected" },
  { id: "canopy", name: "NYC Tree Canopy / Green Space", agency: "NYC Parks + LiDAR", vintage: "2022", fields: ["Canopy %", "Shade Access", "Cooling Benefit"], status: "connected" },
  { id: "ej", name: "Environmental Justice / Public Health", agency: "DOHMH Environment & Health Data Portal", vintage: "2023", fields: ["PM2.5", "Asthma ED Rate", "Pollution Burden", "EJ Designation"], status: "connected" },
  { id: "noaa", name: "NOAA Weather (Central Park / LGA)", agency: "NOAA NCEI", vintage: "2019-2024 normals", fields: ["CDD", "HDD", "Extreme Heat Days"], status: "connected" },
  { id: "epa", name: "EPA Emissions Factors", agency: "EPA eGRID + GHG Hub", vintage: "2024", fields: ["Electricity CO2e", "Natural Gas CO2e", "Fuel Oil CO2e", "Steam CO2e"], status: "connected" },
  { id: "acs", name: "Census / ACS 5-Year", agency: "U.S. Census Bureau", vintage: "2022", fields: ["Median Income", "Renter Share", "Energy Burden Proxy", "Pop. Density", "Age Vulnerability"], status: "connected" },
];

// ---------------------------------------------------------------------------
// 7. EPA Emissions Factors  (kg CO2e per unit) — eGRID NYUP subregion + EPA hub
// ---------------------------------------------------------------------------
export const EMISSION_FACTORS = {
  electricity: { value: 0.000288962, unit: "tCO2e / kWh", label: "Electricity (NYC grid, eGRID NYUP)" },
  natural_gas: { value: 0.00005311, unit: "tCO2e / kBtu", label: "Natural gas" },
  fuel_oil_2: { value: 0.00007421, unit: "tCO2e / kBtu", label: "Fuel oil #2" },
  fuel_oil_4: { value: 0.00007529, unit: "tCO2e / kBtu", label: "Fuel oil #4" },
  district_steam: { value: 0.00004493, unit: "tCO2e / kBtu", label: "District steam" },
};

// LL97 emissions intensity limits (tCO2e / sf / yr) by period — for regulatory risk.
export const LL97_LIMITS = {
  "2024-2029": { multifamily: 0.00675, office: 0.00846, retail: 0.01181, hospital: 0.02381 },
  "2030-2034": { multifamily: 0.00407, office: 0.00453, retail: 0.00420, hospital: 0.01193 },
};

// ---------------------------------------------------------------------------
// 6. NOAA weather normals (NYC)
// ---------------------------------------------------------------------------
export const NOAA_NORMALS = {
  station: "Central Park (USW00094728)",
  cooling_degree_days: 1247,
  heating_degree_days: 4495,
  extreme_heat_days_90F: 18,
  trend_note: "Cooling degree days up ~14% vs. 1991–2020 normal; extreme-heat days rising.",
};

// ---------------------------------------------------------------------------
// 3/4/5/8. Neighborhood layer — joins HVI, canopy, EJ/health, and ACS by NTA.
// HVI scored 1 (lowest risk) to 5 (highest). canopy_pct = tree canopy coverage.
// energy_burden = % of income spent on energy (ACS proxy).
// ---------------------------------------------------------------------------
export const NEIGHBORHOODS = [
  { id: "mott-haven", name: "Mott Haven / Port Morris", borough: "Bronx", zip: "10454", lat: 40.8090, lng: -73.9229, hvi: 5, canopy_pct: 9, pm25: 9.8, asthma_ed_rate: 18.4, ej_designated: true, median_income: 26800, renter_share: 91, energy_burden: 11.2, pop_density: 58000, age_vuln: 0.71 },
  { id: "brownsville", name: "Brownsville", borough: "Brooklyn", zip: "11212", lat: 40.6628, lng: -73.9097, hvi: 5, canopy_pct: 11, pm25: 8.4, asthma_ed_rate: 16.1, ej_designated: true, median_income: 29400, renter_share: 88, energy_burden: 10.4, pop_density: 51000, age_vuln: 0.66 },
  { id: "east-harlem", name: "East Harlem", borough: "Manhattan", zip: "10029", lat: 40.7947, lng: -73.9426, hvi: 5, canopy_pct: 13, pm25: 9.1, asthma_ed_rate: 15.7, ej_designated: true, median_income: 34200, renter_share: 86, energy_burden: 9.6, pop_density: 79000, age_vuln: 0.69 },
  { id: "jamaica", name: "Jamaica", borough: "Queens", zip: "11432", lat: 40.7020, lng: -73.7889, hvi: 4, canopy_pct: 17, pm25: 7.6, asthma_ed_rate: 10.8, ej_designated: true, median_income: 52600, renter_share: 62, energy_burden: 7.9, pop_density: 31000, age_vuln: 0.58 },
  { id: "bed-stuy", name: "Bedford-Stuyvesant", borough: "Brooklyn", zip: "11216", lat: 40.6872, lng: -73.9418, hvi: 4, canopy_pct: 16, pm25: 8.0, asthma_ed_rate: 12.3, ej_designated: true, median_income: 48900, renter_share: 74, energy_burden: 8.4, pop_density: 56000, age_vuln: 0.55 },
  { id: "sunset-park", name: "Sunset Park", borough: "Brooklyn", zip: "11220", lat: 40.6553, lng: -74.0058, hvi: 4, canopy_pct: 14, pm25: 8.6, asthma_ed_rate: 11.5, ej_designated: true, median_income: 51200, renter_share: 70, energy_burden: 8.1, pop_density: 49000, age_vuln: 0.52 },
  { id: "washington-heights", name: "Washington Heights", borough: "Manhattan", zip: "10033", lat: 40.8489, lng: -73.9343, hvi: 3, canopy_pct: 22, pm25: 7.4, asthma_ed_rate: 9.2, ej_designated: false, median_income: 56400, renter_share: 80, energy_burden: 7.2, pop_density: 99000, age_vuln: 0.49 },
  { id: "flushing", name: "Flushing", borough: "Queens", zip: "11354", lat: 40.7674, lng: -73.8331, hvi: 3, canopy_pct: 19, pm25: 7.1, asthma_ed_rate: 7.4, ej_designated: false, median_income: 58700, renter_share: 58, energy_burden: 6.8, pop_density: 42000, age_vuln: 0.51 },
  { id: "downtown-bk", name: "Downtown Brooklyn", borough: "Brooklyn", zip: "11201", lat: 40.6919, lng: -73.9897, hvi: 2, canopy_pct: 18, pm25: 7.9, asthma_ed_rate: 6.1, ej_designated: false, median_income: 96500, renter_share: 64, energy_burden: 4.9, pop_density: 38000, age_vuln: 0.34 },
  { id: "midtown", name: "Midtown", borough: "Manhattan", zip: "10018", lat: 40.7549, lng: -73.9840, hvi: 2, canopy_pct: 8, pm25: 8.8, asthma_ed_rate: 5.2, ej_designated: false, median_income: 102000, renter_share: 71, energy_burden: 4.1, pop_density: 28000, age_vuln: 0.30 },
  { id: "upper-east", name: "Upper East Side", borough: "Manhattan", zip: "10065", lat: 40.7649, lng: -73.9626, hvi: 1, canopy_pct: 21, pm25: 7.0, asthma_ed_rate: 4.0, ej_designated: false, median_income: 138000, renter_share: 55, energy_burden: 3.3, pop_density: 56000, age_vuln: 0.38 },
  { id: "park-slope", name: "Park Slope", borough: "Brooklyn", zip: "11215", lat: 40.6710, lng: -73.9814, hvi: 1, canopy_pct: 30, pm25: 6.6, asthma_ed_rate: 4.4, ej_designated: false, median_income: 142000, renter_share: 48, energy_burden: 3.1, pop_density: 41000, age_vuln: 0.33 },
  { id: "riverdale", name: "Riverdale", borough: "Bronx", zip: "10471", lat: 40.8978, lng: -73.9088, hvi: 1, canopy_pct: 38, pm25: 6.2, asthma_ed_rate: 5.0, ej_designated: false, median_income: 92000, renter_share: 52, energy_burden: 4.6, pop_density: 22000, age_vuln: 0.47 },
  { id: "st-george", name: "St. George", borough: "Staten Island", zip: "10301", lat: 40.6431, lng: -74.0764, hvi: 3, canopy_pct: 27, pm25: 6.9, asthma_ed_rate: 8.1, ej_designated: true, median_income: 54300, renter_share: 60, energy_burden: 7.0, pop_density: 18000, age_vuln: 0.50 },
];

export const BOROUGHS = ["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"];

// ---------------------------------------------------------------------------
// 1/2. Benchmarking + PLUTO property-type reference.
// median_eui: kBtu/sf/yr · median_emissions_intensity: tCO2e/sf/yr
// fuel_mix: typical share of site energy by source for the type.
// ---------------------------------------------------------------------------
export const PROPERTY_TYPES = {
  "Multifamily Housing": { median_eui: 79, top_quartile_eui: 58, median_emissions_intensity: 0.00611, energy_star_median: 56, fuel_mix: { gas: 0.52, electricity: 0.30, steam: 0.10, oil: 0.08 } },
  "Office": { median_eui: 84, top_quartile_eui: 62, median_emissions_intensity: 0.00702, energy_star_median: 62, fuel_mix: { gas: 0.30, electricity: 0.58, steam: 0.12, oil: 0.0 } },
  "Hospital": { median_eui: 196, top_quartile_eui: 158, median_emissions_intensity: 0.0182, energy_star_median: 48, fuel_mix: { gas: 0.46, electricity: 0.34, steam: 0.18, oil: 0.02 } },
  "Hotel": { median_eui: 102, top_quartile_eui: 78, median_emissions_intensity: 0.00845, energy_star_median: 52, fuel_mix: { gas: 0.44, electricity: 0.44, steam: 0.10, oil: 0.02 } },
  "Retail": { median_eui: 74, top_quartile_eui: 52, median_emissions_intensity: 0.00598, energy_star_median: 58, fuel_mix: { gas: 0.34, electricity: 0.60, steam: 0.04, oil: 0.02 } },
  "K-12 School": { median_eui: 58, top_quartile_eui: 42, median_emissions_intensity: 0.00472, energy_star_median: 64, fuel_mix: { gas: 0.58, electricity: 0.34, steam: 0.04, oil: 0.04 } },
  "Single Family Home": { median_eui: 46, top_quartile_eui: 32, median_emissions_intensity: 0.00381, energy_star_median: 60, fuel_mix: { gas: 0.62, electricity: 0.30, steam: 0.0, oil: 0.08 } },
};

export const PROPERTY_TYPE_LIST = Object.keys(PROPERTY_TYPES);

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------
export function findNeighborhood({ zip, neighborhood, borough } = {}) {
  if (zip) {
    const z = NEIGHBORHOODS.find((n) => n.zip === String(zip).trim());
    if (z) return z;
  }
  if (neighborhood) {
    const q = neighborhood.toLowerCase();
    const m = NEIGHBORHOODS.find((n) => n.name.toLowerCase().includes(q) || n.id === q);
    if (m) return m;
  }
  if (borough) {
    const b = NEIGHBORHOODS.find((n) => n.borough.toLowerCase() === borough.toLowerCase());
    if (b) return b;
  }
  return null;
}

export function neighborhoodById(id) {
  return NEIGHBORHOODS.find((n) => n.id === id) || null;
}

// Equity score 0–100: higher = more underserved / climate-justice priority.
// Blends HVI, energy burden, asthma burden, EJ designation, low canopy, age vuln.
export function equityScore(n) {
  if (!n) return 50;
  const hvi = (n.hvi / 5) * 100;
  const burden = Math.min(100, (n.energy_burden / 12) * 100);
  const asthma = Math.min(100, (n.asthma_ed_rate / 20) * 100);
  const canopyGap = Math.min(100, ((40 - n.canopy_pct) / 40) * 100);
  const age = n.age_vuln * 100;
  const ej = n.ej_designated ? 100 : 35;
  const score = hvi * 0.3 + burden * 0.2 + asthma * 0.18 + ej * 0.14 + canopyGap * 0.1 + age * 0.08;
  return Math.round(Math.min(100, score));
}

export function treeCanopyGap(n) {
  // Citywide canopy goal ~ 30%. Gap below goal, normalized 0–100.
  if (!n) return 50;
  return Math.round(Math.min(100, Math.max(0, ((30 - n.canopy_pct) / 30) * 100)));
}
