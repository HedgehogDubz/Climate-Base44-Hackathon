// Formatting + small UI helpers shared across pages.

export function usd(n, opts = {}) {
  if (n == null || isNaN(n)) return "—";
  const abs = Math.abs(n);
  if (opts.compact && abs >= 1000) {
    if (abs >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `$${(n / 1e6).toFixed(abs >= 1e7 ? 0 : 1)}M`;
    return `$${(n / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}K`;
  }
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function usdRange(lo, hi) {
  if (lo === hi) return usd(lo, { compact: true });
  return `${usd(lo, { compact: true })}–${usd(hi, { compact: true })}`;
}

export function num(n, d = 0) {
  if (n == null || isNaN(n)) return "—";
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
}

export function tons(n) {
  if (n == null || isNaN(n)) return "—";
  return `${num(n, n < 10 ? 1 : 0)} tCO₂e`;
}

export function pct(n, d = 0) {
  if (n == null || isNaN(n)) return "—";
  return `${num(n, d)}%`;
}

export function years(n) {
  if (n == null || isNaN(n) || n >= 99) return "—";
  if (n <= 0) return "Immediate";
  return `${num(n, 1)} yr`;
}

// Priority score → color + label band
export function scoreBand(score) {
  if (score >= 80) return { label: "Critical priority", color: "var(--color-risk-crit)", tone: "crit" };
  if (score >= 65) return { label: "High priority", color: "var(--color-risk-high)", tone: "high" };
  if (score >= 45) return { label: "Moderate priority", color: "var(--color-risk-mid)", tone: "mid" };
  return { label: "Lower priority", color: "var(--color-risk-low)", tone: "low" };
}

export function hviBand(hvi) {
  return ["", "Very low", "Low", "Moderate", "High", "Very high"][hvi] || "Unknown";
}

export const PROVENANCE = {
  user: { label: "User-provided", color: "#155640", bg: "var(--color-evergreen-100)" },
  ai_extracted: { label: "AI-extracted", color: "#2f6fb0", bg: "var(--color-sky-100)" },
  public: { label: "Public dataset", color: "#7a5a12", bg: "var(--color-solar-100)" },
  estimated: { label: "Estimated", color: "#8a5a2b", bg: "#f3e2d0" },
  missing: { label: "Missing", color: "#9a3b34", bg: "#f6dedb" },
};

export function classNames(...xs) {
  return xs.filter(Boolean).join(" ");
}
