import { Link } from "react-router-dom";
import { ListChecks, ArrowRight, Building2, Download } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import AnalysisTabs from "../components/AnalysisTabs.jsx";
import GoalSelector from "../components/GoalSelector.jsx";
import RecommendationCard from "../components/RecommendationCard.jsx";
import { Card, Stat, EmptyState, GuardrailNote } from "../components/ui.jsx";
import { usd, tons, years, num } from "../lib/format.js";

export default function FixFirstPlan() {
  const { activeBuilding, prediction, recommendations } = useApp();

  if (!activeBuilding) {
    return (
      <EmptyState icon={Building2} title="No building selected"
        action={<Link to="/search" className="btn btn-primary">Find a building <ArrowRight size={16} /></Link>}>
        Choose a building to generate its ranked Fix First Plan.
      </EmptyState>
    );
  }

  const totalCo2 = recommendations.reduce((a, r) => a + r.estimated_co2e_reduction, 0);
  const totalSavLow = recommendations.reduce((a, r) => a + r.estimated_savings_low, 0);
  const totalSavHigh = recommendations.reduce((a, r) => a + r.estimated_savings_high, 0);
  const quickWins = recommendations.filter((r) => r.difficulty === "Low" && r.payback_period <= 5).length;

  return (
    <div>
      <AnalysisTabs />
      <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
        <div>
          <div className="eyebrow mb-1 flex items-center gap-1.5"><ListChecks size={13} /> Fix First Plan</div>
          <h1 className="text-3xl text-[var(--color-evergreen)]">{activeBuilding.building_name || activeBuilding.address}</h1>
          <p className="text-[var(--color-ink-soft)] mt-1">Ranked by climate-justice impact, payback, emissions, and your selected goals.</p>
        </div>
        <Link to="/report" className="btn btn-ghost"><Download size={16} /> Export report</Link>
      </div>

      <div className="mb-5 flex items-center gap-3 flex-wrap">
        <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Optimizing for:</span>
        <GoalSelector compact />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Stat label="Measures ranked" value={num(recommendations.length)} />
        <Stat label="Combined savings/yr" value={`${usd(totalSavLow, { compact: true })}–${usd(totalSavHigh, { compact: true })}`} accent="var(--color-sky)" />
        <Stat label="Combined CO₂e/yr" value={tons(totalCo2)} accent="var(--color-evergreen-600)" />
        <Stat label="Low-cost quick wins" value={num(quickWins)} accent="var(--color-solar-600)" />
      </div>

      <div className="space-y-4">
        {recommendations.map((r) => <RecommendationCard key={r.recommendation_rank} rec={r} />)}
      </div>

      <GuardrailNote>
        Costs, savings, and CO₂e are estimated ranges from public benchmarks and the Aero ML model — not engineering
        quotes. Confirm scope, pricing, and feasibility with licensed contractors and energy auditors before investing.
      </GuardrailNote>
    </div>
  );
}
