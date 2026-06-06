import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Printer, Building2, ArrowRight, Wind } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import AnalysisTabs from "../components/AnalysisTabs.jsx";
import { Card, Stat, EmptyState, DataTag, Pill, ConfidenceBadge } from "../components/ui.jsx";
import { usd, tons, years, num, pct, hviBand, usdRange } from "../lib/format.js";
import { MODEL_META } from "../lib/mlService.js";

const REPORT_TYPES = [
  { id: "owner", label: "Building Owner Report", blurb: "Operations, compliance, and ROI focus." },
  { id: "home", label: "Homeowner Report", blurb: "Plain-language, low-cost-first guidance." },
  { id: "nonprofit", label: "Nonprofit / Community Report", blurb: "Climate-justice and resident-benefit focus." },
  { id: "portfolio", label: "Portfolio Owner Report", blurb: "Cross-building prioritization." },
  { id: "grant", label: "Grant Application Summary", blurb: "Impact metrics for funding applications." },
];

export default function Report() {
  const { activeBuilding, prediction: p, recommendations } = useApp();
  const [type, setType] = useState("owner");

  if (!activeBuilding || !p) {
    return (
      <EmptyState icon={Building2} title="No building to report on"
        action={<Link to="/search" className="btn btn-primary">Find a building <ArrowRight size={16} /></Link>}>
        Select a building to generate a clean, shareable report.
      </EmptyState>
    );
  }

  const n = p.neighborhood;
  const rt = REPORT_TYPES.find((r) => r.id === type);
  const totalCo2 = recommendations.reduce((a, r) => a + r.estimated_co2e_reduction, 0);

  return (
    <div>
      <AnalysisTabs />
      <div className="flex items-start justify-between gap-4 flex-wrap mb-4 print:hidden">
        <div>
          <div className="eyebrow mb-1 flex items-center gap-1.5"><FileText size={13} /> Report Generator</div>
          <h1 className="text-3xl text-[var(--color-evergreen)]">Generate a clean report</h1>
        </div>
        <button onClick={() => window.print()} className="btn btn-primary"><Printer size={16} /> Download / Print</button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6 print:hidden">
        {REPORT_TYPES.map((r) => (
          <button key={r.id} onClick={() => setType(r.id)}
            className={"px-4 py-2 rounded-full text-sm font-semibold border transition-all " +
              (type === r.id ? "bg-[var(--color-evergreen)] text-[var(--color-paper)] border-[var(--color-evergreen)]" : "bg-white/60 text-[var(--color-ink-soft)] border-[var(--color-evergreen)]/15 hover:border-[var(--color-evergreen)]/40")}>
            {r.label}
          </button>
        ))}
      </div>

      {/* ---- The report sheet ---- */}
      <div className="card p-8 md:p-10 max-w-4xl mx-auto">
        <div className="flex items-center justify-between border-b border-[var(--color-evergreen)]/15 pb-5 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-[var(--color-evergreen)] text-[var(--color-paper)]"><Wind size={18} /></span>
            <div>
              <div className="font-display text-xl font-semibold text-[var(--color-evergreen)]">Aero.ai — {rt.label}</div>
              <div className="text-xs text-[var(--color-ink-soft)]">{rt.blurb} · Generated {new Date().toLocaleDateString()}</div>
            </div>
          </div>
          <ConfidenceBadge score={p.confidence_score} label={p.confidence_label} />
        </div>

        {/* Building summary */}
        <Section title="1 · Building summary">
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1.5 text-sm">
            <KV k="Building" v={activeBuilding.building_name || activeBuilding.address} />
            <KV k="Address" v={`${activeBuilding.address}, ${activeBuilding.borough} ${activeBuilding.zip_code}`} />
            <KV k="Property type" v={activeBuilding.property_type} />
            <KV k="BBL" v={activeBuilding.bbl || "—"} />
            <KV k="Square footage" v={`${num(activeBuilding.square_feet)} sf`} />
            <KV k="Year built" v={activeBuilding.year_built || "—"} />
            <KV k="Units" v={activeBuilding.units ? num(activeBuilding.units) : "—"} />
            <KV k="Neighborhood" v={n ? n.name : "—"} />
          </div>
        </Section>

        {/* Data sources */}
        <Section title="2 · Data sources & provenance">
          <div className="flex flex-wrap gap-2 mb-2">
            {activeBuilding._from_upload && <DataTag kind="user" />}
            <DataTag kind="ai_extracted" /><DataTag kind="public" /><DataTag kind="estimated" />
          </div>
          <p className="text-sm text-[var(--color-ink-soft)]">
            {activeBuilding._from_upload ? `Includes data extracted from “${activeBuilding._from_upload}”. ` : ""}
            Public comparisons drawn from NYC LL84 Benchmarking, PLUTO, Heat Vulnerability Index, EPA emission factors,
            NOAA weather normals, and Census ACS. Fields not provided are estimated from peer benchmarks and labeled accordingly.
          </p>
        </Section>

        {/* Score */}
        <Section title="3 · Aero Priority Score">
          <div className="flex items-center gap-5 flex-wrap">
            <div className="font-display font-semibold text-6xl text-[var(--color-evergreen)]">{p.aero_priority_score}<span className="text-2xl text-[var(--color-ink-soft)]">/100</span></div>
            <p className="text-sm text-[var(--color-ink-soft)] flex-1 min-w-[260px]">{p.summary}</p>
          </div>
        </Section>

        {/* Public data comparison */}
        <Section title="4 · Public-data comparison">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Site EUI" value={`${p.profile.eui}`} sub={`vs ${p.profile.benchmark_eui} median`} />
            <Stat label="Emissions/yr" value={tons(p.emissions_prediction)} />
            <Stat label="Energy waste risk" value={`${p.energy_waste_risk}/100`} />
            <Stat label="LL97 status" value={p.regulatory_risk > 0 ? `${p.regulatory_risk}/100 risk` : "Compliant"} />
          </div>
          {n && (
            <p className="text-sm text-[var(--color-ink-soft)] mt-3">
              {n.name} — heat vulnerability {hviBand(n.hvi)} ({n.hvi}/5), {pct(n.canopy_pct)} tree canopy,
              PM2.5 {n.pm25} µg/m³, asthma ED {n.asthma_ed_rate}/10k, energy burden {pct(n.energy_burden, 1)}.
            </p>
          )}
        </Section>

        {/* Projected impact */}
        <Section title={`5 · Projected impact ${type === "grant" ? "(funding metrics)" : ""}`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Annual savings" value={usd(p.cost_savings_prediction, { compact: true })} accent="var(--color-sky)" />
            <Stat label="CO₂e avoided/yr" value={tons(p.co2e_reduction)} accent="var(--color-evergreen-600)" />
            <Stat label="Residents helped" value={num(p.residents_helped)} accent="var(--color-solar-600)" />
            <Stat label="Blended payback" value={years(p.payback_period)} />
          </div>
        </Section>

        {/* Fix First Plan */}
        <Section title="6 · Fix First Plan">
          <div className="space-y-2">
            {recommendations.slice(0, type === "home" ? 5 : 8).map((r) => (
              <div key={r.recommendation_rank} className="flex items-start gap-3 border-b border-[var(--color-evergreen)]/8 pb-2">
                <span className="grid place-items-center w-6 h-6 rounded-md bg-[var(--color-evergreen)] text-[var(--color-paper)] text-xs font-bold shrink-0">{r.recommendation_rank}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-[var(--color-evergreen)]">{r.upgrade_type}</span>
                    <span className="text-xs text-[var(--color-ink-soft)]">{usdRange(r.estimated_cost_low, r.estimated_cost_high)} · {years(r.payback_period)} · {tons(r.estimated_co2e_reduction)}/yr</span>
                  </div>
                  <div className="text-xs text-[var(--color-ink-soft)] mt-0.5">{r.reasoning} <span className="text-[var(--color-evergreen)] font-medium">Next: {r.next_step}</span></div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Community benefit (emphasized for nonprofit/grant) */}
        {(type === "nonprofit" || type === "grant") && n && (
          <Section title="7 · Community benefit narrative">
            <p className="text-sm text-[var(--color-ink-soft)]">
              {activeBuilding.building_name || activeBuilding.address} sits in {n.name}, a {n.ej_designated ? "designated environmental-justice area " : ""}
              with {hviBand(n.hvi).toLowerCase()} heat vulnerability and an energy burden of {pct(n.energy_burden, 1)}.
              Prioritizing this building could protect an estimated {num(p.residents_helped)} residents while avoiding
              {" "}{tons(p.co2e_reduction)} of CO₂e per year and improving indoor air quality. Combined, the full plan could
              reduce roughly {tons(totalCo2)} per year.
            </p>
          </Section>
        )}

        {/* Assumptions */}
        <Section title={`${(type === "nonprofit" || type === "grant") && n ? "8" : "7"} · Assumptions, confidence & disclaimers`}>
          <ul className="text-xs text-[var(--color-ink-soft)] space-y-1 list-disc pl-4">
            <li>Model {MODEL_META.version} · MAE {MODEL_META.metrics.mae} {MODEL_META.metrics.unit} · R² {MODEL_META.metrics.r2}. Overall confidence: {p.confidence_label} ({p.confidence_score}%).</li>
            <li>Costs, savings, and CO₂e are estimated ranges from public benchmarks and ML predictions — not guarantees or engineering quotes.</li>
            <li>Energy prices: electricity $0.24/kWh, gas $0.016/kBtu, steam $0.035/kBtu, oil $0.028/kBtu (illustrative NYC rates).</li>
            <li>Health and equity indicators are neighborhood-level public data — not medical diagnoses or individual tenant data.</li>
            <li><strong>Not a substitute for professional engineering, legal, financial, or medical advice.</strong> Consult licensed engineers, energy auditors, contractors, or legal professionals before major investments.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mb-6">
      <h3 className="text-[0.8rem] font-bold uppercase tracking-wider text-[var(--color-solar-600)] mb-2.5">{title}</h3>
      {children}
    </section>
  );
}
function KV({ k, v }) {
  return <div className="flex justify-between gap-3 border-b border-[var(--color-evergreen)]/6 py-1"><span className="text-[var(--color-ink-soft)]">{k}</span><span className="font-semibold text-[var(--color-evergreen)] text-right">{v}</span></div>;
}
