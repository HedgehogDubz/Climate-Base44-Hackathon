// =============================================================================
// Aero.ai — Entity SDK
// -----------------------------------------------------------------------------
// A thin, Base44-compatible entity layer. Each entity exposes async CRUD
// (list / get / filter / create / update / delete / bulkCreate) so that swapping
// localStorage for the Base44 SDK (`@base44/sdk`) later is a one-file change.
//
// Tables (per spec): Users, Buildings, UploadedFiles, ExtractedBuildingData,
// PublicDatasetMatches, MLPredictions, Recommendations, PortfolioAnalyses.
// =============================================================================

const NS = "aero.v1.";
const isBrowser = typeof window !== "undefined" && !!window.localStorage;

function read(table) {
  if (!isBrowser) return [];
  try {
    return JSON.parse(window.localStorage.getItem(NS + table) || "[]");
  } catch {
    return [];
  }
}
function write(table, rows) {
  if (!isBrowser) return;
  window.localStorage.setItem(NS + table, JSON.stringify(rows));
}

function uid(prefix) {
  // No Math.random reliance on crypto availability; good enough for local IDs.
  const rand = (crypto?.getRandomValues
    ? crypto.getRandomValues(new Uint32Array(2))
    : [Date.now() % 1e9, performance.now() | 0]
  );
  return `${prefix}_${rand[0].toString(36)}${rand[1].toString(36)}`;
}

function makeEntity(table, prefix) {
  return {
    table,
    async list(sortKey) {
      const rows = read(table);
      if (sortKey) {
        const desc = sortKey.startsWith("-");
        const key = desc ? sortKey.slice(1) : sortKey;
        rows.sort((a, b) => (a[key] > b[key] ? 1 : -1) * (desc ? -1 : 1));
      }
      return rows;
    },
    async get(id) {
      return read(table).find((r) => r.id === id) || null;
    },
    async filter(query = {}) {
      const rows = read(table);
      const entries = Object.entries(query);
      return rows.filter((r) => entries.every(([k, v]) => r[k] === v));
    },
    async create(data) {
      const rows = read(table);
      const row = { id: uid(prefix), created_at: new Date().toISOString(), ...data };
      rows.push(row);
      write(table, rows);
      return row;
    },
    async bulkCreate(items) {
      const rows = read(table);
      const created = items.map((d) => ({ id: uid(prefix), created_at: new Date().toISOString(), ...d }));
      write(table, rows.concat(created));
      return created;
    },
    async update(id, patch) {
      const rows = read(table);
      const i = rows.findIndex((r) => r.id === id);
      if (i === -1) return null;
      rows[i] = { ...rows[i], ...patch, updated_at: new Date().toISOString() };
      write(table, rows);
      return rows[i];
    },
    async delete(id) {
      write(table, read(table).filter((r) => r.id !== id));
      return true;
    },
    async clear() {
      write(table, []);
    },
  };
}

export const Users = makeEntity("users", "usr");
export const Buildings = makeEntity("buildings", "bld");
export const UploadedFiles = makeEntity("uploaded_files", "file");
export const ExtractedBuildingData = makeEntity("extracted_building_data", "ext");
export const PublicDatasetMatches = makeEntity("public_dataset_matches", "pdm");
export const MLPredictions = makeEntity("ml_predictions", "mlp");
export const Recommendations = makeEntity("recommendations", "rec");
export const PortfolioAnalyses = makeEntity("portfolio_analyses", "pf");

export const DB = {
  Users, Buildings, UploadedFiles, ExtractedBuildingData,
  PublicDatasetMatches, MLPredictions, Recommendations, PortfolioAnalyses,
};

export async function resetAllData() {
  for (const e of Object.values(DB)) await e.clear();
  if (isBrowser) window.localStorage.removeItem(NS + "seeded");
}

export function markSeeded() {
  if (isBrowser) window.localStorage.setItem(NS + "seeded", "1");
}
export function isSeeded() {
  return isBrowser && window.localStorage.getItem(NS + "seeded") === "1";
}
