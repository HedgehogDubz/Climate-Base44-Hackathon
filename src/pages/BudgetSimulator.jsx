import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { PiggyBank, ArrowRight, Building2, CheckCircle2, Sparkles } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import AnalysisTabs from "../components/AnalysisTabs.jsx";
import { optimizeForBudget, BUDGET_PRESETS } from "../lib/recommendations.js";
import { Card, Stat, EmptyState, Pill, GuardrailNote, Bar } from "../components/ui.jsx";
import { usd, tons, years, num, classNames } from "../lib/format.js";

export default function BudgetSimulator() {
  const { activeBuilding, prediction, recommendations } = useApp();
  const [budget, setBudget] = useState(100000);
  const [custom, setCustom] = useState("");

  const plan = useMemo(
    () => (prediction ? optimizeForBudget(recommendations, budget, prediction) : null),
    [recommendations, budget, prediction]
  );

  if (!activeBuilding || !plan) {
    return (
      <EmptyState icon={Building2} title="No building selected"
        action={<Link to="/search" className="btn btn-primary">Find a building <ArrowRight size={16} /></Link>}>
        Pick a building, then simulate the best upgrade package for any budget.
      </EmptyState>
    );
  }

  return (
    <div>
      <AnalysisTabs />
      <div className="mb-5">
        <div className="eyebrow mb-1 flex items-center gap-1.5"><PiggyBank size={13} /> Budget Scenario Simulator</div>
        <h1 className="text-3xl text-[var(--color-evergreen)]">Best upgrade package for your budget</h1>
        <p className="text-[var(--color-ink-soft)] mt-1">{activeBuilding.building_name || activeBuilding.address} — packed greedily by impact + savings per dollar, climate-justice weighted.</p>
      </div>

      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          {BUDGET_PRESETS.map((b) => (
            <button key={b} onClick={() => { setBudget(b); setCustom(""); }}
              className={classNames("px-4 py-2 rounded-full font-semibold text-sm border transition-all",
                budget === b ? "bg-[var(--color-evergreen)] text-[var(--color-paper)] border-[var(--color-evergreen)]" : "bg-white/60 text-[var(--color-ink-soft)] border-[var(--color-evergreen)]/15 hover:border-[var(--color-evergreen)]/40")}>
              {usd(b, { compact: true })}
            </button>
          ))}
          <div className="flex items-center gap-2 bg-white/70 rounded-full border border-[var(--color-evergreen)]/15 px-4 py-1.5">
            <span className="text-sm text-[var(--color-ink-soft)] font-semibold">Custom $</span>
            <input value={custom} onChange={(e) => { setCustom(e.target.value); const v = Number(e.target.value.replace(/[^\d]/g, "")); if (v) setBudget(v); }}
              placeholder="250000" className="w-28 bg-transparent outline-none text-[var(--color-evergreen)] font-semibold" />
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-6">
        <div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Budget" value={usd(plan.budget, { compact: true })} />
            <Stat label="Allocated" value={usd(plan.total_cost, { compact: true })} sub={`${usd(plan.leftover, { compact: true })} unspent`} />
            <Stat label="Savings/yr" value={usd(plan.total_savings, { compact: true })} accent="var(--color-sky)" />
            <Stat label="CO₂e/yr" value={tons(plan.total_co2e)} accent="var(--color-evergreen-600)" />
            <Stat label="Payback" value={years(plan.payback_period)} />
            <Stat label="Residents helped" value={num(plan.residents_helped)} accent="var(--color-solar-600)" />
          </div>
          <Card className="mt-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Climate justice score of package</span>
              <span className="font-display text-2xl text-[var(--color-solar-600)]">{plan.climate_justice_score}</span>
            </div>
            <Bar value={plan.climate_justice_score} color="var(--color-solar)" />
            <GuardrailNote>Residents-helped and justice scores are model estimates and do not represent any individual tenant's data.</GuardrailNote>
          </Card>
        </div>

        <Card>
          <div className="flex items-center gap-2 mb-3"><Sparkles size={18} className="text-[var(--color-solar-600)]" /><h3 className="text-lg text-[var(--color-evergreen)]">Recommended order of implementation</h3></div>
          {plan.selected.length === 0 ? (
            <p className="text-[var(--color-ink-soft)] py-8 text-center">This budget is below the lowest-cost recommended measure. Try a higher amount.</p>
          ) : (
            <ol className="space-y-2.5">
              {plan.selected.map((r) => (
                <li key={r.upgrade_type} className="flex items-center gap-3 rounded-xl bg-[var(--color-evergreen)]/4 p-3">
                  <span className="grid place-items-center w-7 h-7 rounded-lg bg-[var(--color-evergreen)] text-[var(--color-paper)] text-sm font-bold shrink-0">{r.implementation_order}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[var(--color-evergreen)] text-sm">{r.upgrade_type}</div>
                    <div className="text-xs text-[var(--color-ink-soft)] mt-0.5 flex gap-2 flex-wrap">
                      <span>{usd((r.estimated_cost_low + r.estimated_cost_high) / 2, { compact: true })} cost</span>·
                      <span>{tons(r.estimated_co2e_reduction)}/yr</span>·
                      <span>{years(r.payback_period)} payback</span>
                    </div>
                  </div>
                  <CheckCircle2 size={18} className="text-[var(--color-risk-low)] shrink-0" />
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex gap-2 flex-wrap">
            {recommendations.filter((r) => !plan.selected.find((s) => s.upgrade_type === r.upgrade_type)).slice(0, 4).map((r) => (
              <Pill key={r.upgrade_type} tone="default">Deferred: {r.upgrade_type}</Pill>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
