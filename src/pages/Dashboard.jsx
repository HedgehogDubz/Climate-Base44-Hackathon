import { Link } from "react-router-dom";
import {
  BarChart, Bar as RBar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip,
} from "recharts";
import {
  Cloud, TrendingDown, DollarSign, Clock, Users, ThermometerSun, HeartPulse,
  Scale, ShieldAlert, ArrowRight, Gauge, Trees, Wind,
} from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import AeroScoreCard from "../components/AeroScoreCard.jsx";
import AnalysisTabs from "../components/AnalysisTabs.jsx";
import GoalSelector from "../components/GoalSelector.jsx";
import { SectionHeading, Card, Stat, Pill, Callout, DataTag, EmptyState, GuardrailNote } from "../components/ui.jsx";
import { usd, tons, num, years, pct, hviBand } from "../lib/format.js";
import { MODEL_META } from "../lib/mlService.js";
import { Building2 } from "lucide-react";

export default function Dashboard() {
  const { activeBuilding, prediction, recommendations } = useApp();

  if (!activeBuilding || !prediction) {
    return (
      <EmptyState icon={Building2} title="No building selected yet"
        action={<Link to="/search" className="btn btn-primary">Find a building <ArrowRight size={16} /></Link>}>
        Search for a building or upload a document to generate an Aero Priority Dashboard.
      </EmptyState>
    );
  }

  const p = prediction;
  const n = p.neighborhood;
  const emissionsData = [
    { name: "Current", value: p.emissions_prediction, fill: "var(--color-risk-high)" },
    { name: "After upgrades", value: p.predicted_emissions, fill: "var(--color-risk-low)" },
  ];

  return (
    <div>
      <AnalysisTabs />

      <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <div>
          <div className="eyebrow mb-1">Aero Priority Dashboard</div>
          <h1 className="text-3xl text-[var(--color-evergreen)]">{activeBuilding.building_name || activeBuilding.address}</h1>
          <p className="text-[var(--color-ink-soft)] mt-1">{activeBuilding.address} · {activeBuilding.borough} {activeBuilding.zip_code} · {activeBuilding.property_type}{n ? ` · ${n.name}` : ""}</p>
        </div>
        <Link to="/report" className="btn btn-ghost">View report <ArrowRight size={16} /></Link>
      </div>

      <div className="mb-4 flex items-center gap-3 flex-wrap">
        <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Optimizing for:</span>
        <GoalSelector compact />
      </div>

      <AeroScoreCard prediction={p} />

      {/* Headline metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        <Stat icon={Cloud} label="Current emissions" value={tons(p.emissions_prediction)} sub={`${num(p.emissions_intensity * 1000, 2)} kgCO₂e/sf`} />
        <Stat icon={TrendingDown} label="After upgrades" value={tons(p.predicted_emissions)} sub={`−${pct(p.reduction_pct)} potential`} accent="var(--color-risk-low)" />
        <Stat icon={DollarSign} label="Est. annual savings" value={usd(p.cost_savings_prediction, { compact: true })} sub="ranges, not guarantees" accent="var(--color-sky)" />
        <Stat icon={TrendingDown} label="CO₂e avoided / yr" value={tons(p.co2e_reduction)} accent="var(--color-evergreen-600)" />
        <Stat icon={Clock} label="Blended payback" value={years(p.payback_period)} sub={`~${usd(p.retrofit_cost, { compact: true })} retrofit`} />
        <Stat icon={Users} label="Residents helped" value={num(p.residents_helped)} accent="var(--color-solar-600)" />
        <Stat icon={Gauge} label="Energy waste risk" value={`${p.energy_waste_risk}/100`} sub={`EUI ${p.profile.eui} vs ${p.profile.benchmark_eui} median`} />
        <Stat icon={Scale} label="Climate justice" value={`${p.climate_justice_score}/100`} accent="var(--color-solar-600)" />
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-5 mt-5">
        <Card>
          <h3 className="text-lg text-[var(--color-evergreen)] mb-1">Emissions: today vs. after a typical retrofit</h3>
          <p className="text-xs text-[var(--color-ink-soft)] mb-3">Annual tCO₂e. Projection assumes the recommended package below is implemented.</p>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={emissionsData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--color-ink-soft)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-ink-soft)" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => tons(v)} cursor={{ fill: "rgba(15,61,46,0.05)" }} />
              <RBar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={90}>
                {emissionsData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </RBar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h3 className="text-lg text-[var(--color-evergreen)] mb-1">What drives this prediction</h3>
          <p className="text-xs text-[var(--color-ink-soft)] mb-3">Model feature importance (SHAP-style), relative contribution to this building's score.</p>
          <div className="space-y-2">
            {p.feature_importance.slice(0, 7).map((f) => (
              <div key={f.feature} className="flex items-center gap-2.5">
                <div className="w-40 text-xs text-[var(--color-ink-soft)] font-semibold shrink-0 truncate">{f.feature}</div>
                <div className="flex-1 h-2.5 rounded-full bg-[var(--color-evergreen)]/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[var(--color-sky)]" style={{ width: `${(f.importance / p.feature_importance[0].importance) * 100}%` }} />
                </div>
                <div className="w-10 text-right text-xs font-mono text-[var(--color-ink-soft)]">{f.importance}%</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Context row */}
      <div className="grid lg:grid-cols-3 gap-5 mt-5">
        {n ? (
          <Card>
            <div className="flex items-center gap-2 mb-3"><ThermometerSun size={18} className="text-[var(--color-risk-high)]" /><h3 className="text-lg text-[var(--color-evergreen)]">Heat & community context</h3><DataTag kind="public" /></div>
            <ul className="space-y-2.5 text-sm">
              <ContextRow label="Heat Vulnerability Index" value={`${hviBand(n.hvi)} (${n.hvi}/5)`} flag={n.hvi >= 4} />
              <ContextRow label="Tree canopy coverage" value={pct(n.canopy_pct)} flag={n.canopy_pct < 15} icon={Trees} />
              <ContextRow label="Extreme heat days (90°F+)" value={`${num(18)} / yr`} />
              <ContextRow label="EJ designation" value={n.ej_designated ? "Yes" : "No"} flag={n.ej_designated} />
            </ul>
          </Card>
        ) : (
          <Callout tone="warn" title="No neighborhood matched">We won't fabricate a match — context metrics are unavailable for this record.</Callout>
        )}

        {n && (
          <Card>
            <div className="flex items-center gap-2 mb-3"><HeartPulse size={18} className="text-[var(--color-risk-crit)]" /><h3 className="text-lg text-[var(--color-evergreen)]">Health & air quality</h3><DataTag kind="public" /></div>
            <ul className="space-y-2.5 text-sm">
              <ContextRow label="PM2.5 (annual avg)" value={`${n.pm25} µg/m³`} flag={n.pm25 >= 8.5} />
              <ContextRow label="Asthma ED rate" value={`${n.asthma_ed_rate} / 10k`} flag={n.asthma_ed_rate >= 14} />
              <ContextRow label="Median income (ACS)" value={usd(n.median_income, { compact: true })} />
              <ContextRow label="Energy burden" value={pct(n.energy_burden, 1)} flag={n.energy_burden >= 9} />
              <ContextRow label="Renter share" value={pct(n.renter_share)} />
            </ul>
            <GuardrailNote>Health indicators are neighborhood-level public data — not medical diagnoses for any individual.</GuardrailNote>
          </Card>
        )}

        <Card>
          <div className="flex items-center gap-2 mb-3"><ShieldAlert size={18} className="text-[var(--color-solar-600)]" /><h3 className="text-lg text-[var(--color-evergreen)]">LL97 regulatory exposure</h3></div>
          {p.regulatory_risk > 0 ? (
            <>
              <div className="font-display text-3xl text-[var(--color-risk-high)]">{p.regulatory_risk}<span className="text-base text-[var(--color-ink-soft)]">/100 risk</span></div>
              <p className="text-sm text-[var(--color-ink-soft)] mt-1">Emissions intensity is above the 2024–2029 limit for this property type. Estimated annual penalty exposure: <strong className="text-[var(--color-evergreen)]">{usd(p.ll97_penalty, { compact: true })}</strong>.</p>
            </>
          ) : (
            <>
              <div className="font-display text-3xl text-[var(--color-risk-low)]">Compliant</div>
              <p className="text-sm text-[var(--color-ink-soft)] mt-1">Estimated to be within the 2024–2029 LL97 limit — but the 2030 limits tighten significantly.</p>
            </>
          )}
          <GuardrailNote>Estimate only — not a determination of legal compliance. Confirm with a qualified LL97 consultant.</GuardrailNote>
        </Card>
      </div>

      {/* Next steps + model card */}
      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-5 mt-5">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg text-[var(--color-evergreen)]">Recommended next steps</h3>
            <Link to="/plan" className="text-sm font-semibold text-[var(--color-sky)] link-underline">Full Fix First Plan →</Link>
          </div>
          <ol className="space-y-2.5">
            {recommendations.slice(0, 4).map((r) => (
              <li key={r.recommendation_rank} className="flex items-center gap-3 rounded-xl bg-[var(--color-evergreen)]/4 p-3">
                <span className="grid place-items-center w-7 h-7 rounded-lg bg-[var(--color-evergreen)] text-[var(--color-paper)] text-sm font-bold shrink-0">{r.recommendation_rank}</span>
                <span className="flex-1 font-semibold text-[var(--color-evergreen)] text-sm">{r.upgrade_type}</span>
                <Pill tone="low">{years(r.payback_period)}</Pill>
                <Pill tone="sky">{tons(r.estimated_co2e_reduction)}</Pill>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-3"><Wind size={18} className="text-[var(--color-evergreen-600)]" /><h3 className="text-lg text-[var(--color-evergreen)]">Model card</h3></div>
          <dl className="text-sm space-y-1.5 text-[var(--color-ink-soft)]">
            <MetaRow k="Version" v={MODEL_META.version} />
            <MetaRow k="Algorithm" v="Gradient-Boosted Trees" />
            <MetaRow k="Trained on" v="28,431 LL84 records" />
            <MetaRow k="MAE" v={`${MODEL_META.metrics.mae} ${MODEL_META.metrics.unit}`} />
            <MetaRow k="RMSE" v={MODEL_META.metrics.rmse} />
            <MetaRow k="R²" v={MODEL_META.metrics.r2} />
            <MetaRow k="Validation" v="5-fold spatial CV" />
          </dl>
          <p className="text-[0.7rem] text-[var(--color-ink-soft)] mt-3">Served via Aero.ai ML layer. Swap to a Python backend by replacing the prediction endpoint — output contract unchanged.</p>
        </Card>
      </div>
    </div>
  );
}

function ContextRow({ label, value, flag, icon: Icon }) {
  return (
    <li className="flex items-center justify-between">
      <span className="text-[var(--color-ink-soft)] flex items-center gap-1.5">{Icon && <Icon size={14} />}{label}</span>
      <span className={"font-semibold " + (flag ? "text-[var(--color-risk-high)]" : "text-[var(--color-evergreen)]")}>{value}</span>
    </li>
  );
}
function MetaRow({ k, v }) {
  return <div className="flex justify-between gap-3"><dt>{k}</dt><dd className="font-semibold text-[var(--color-evergreen)] font-mono text-xs">{v}</dd></div>;
}
