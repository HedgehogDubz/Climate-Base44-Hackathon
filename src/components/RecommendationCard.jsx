import { usdRange, tons, years } from "../lib/format.js";
import { ConfidenceBadge, Pill } from "./ui.jsx";
import { ArrowRight, TrendingDown, DollarSign, Clock, Users } from "lucide-react";

const DIFFICULTY = {
  Low: { tone: "low", label: "Low effort" },
  Medium: { tone: "solar", label: "Medium effort" },
  High: { tone: "crit", label: "High effort" },
};
const JUSTICE = {
  high: { tone: "solar", label: "High community benefit" },
  medium: { tone: "sky", label: "Moderate community benefit" },
  low: { tone: "default", label: "Indirect community benefit" },
};

export default function RecommendationCard({ rec }) {
  const diff = DIFFICULTY[rec.difficulty] || DIFFICULTY.Medium;
  const just = JUSTICE[rec.justice_benefit] || JUSTICE.medium;
  return (
    <div className="card p-5 hover:shadow-lg transition-shadow">
      <div className="flex items-start gap-4">
        <div className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--color-evergreen)] text-[var(--color-paper)] font-display font-semibold text-lg shrink-0">
          {rec.recommendation_rank}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h3 className="text-lg font-display font-semibold text-[var(--color-evergreen)] leading-snug">{rec.upgrade_type}</h3>
            <ConfidenceBadge score={rec.confidence_score} label={rec.confidence_label} />
          </div>
          <p className="text-sm text-[var(--color-ink-soft)] mt-1.5 leading-relaxed">{rec.reasoning}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <Metric icon={DollarSign} label="Est. savings/yr" value={usdRange(rec.estimated_savings_low, rec.estimated_savings_high)} />
            <Metric icon={TrendingDown} label="CO₂e reduced/yr" value={tons(rec.estimated_co2e_reduction)} />
            <Metric icon={Clock} label="Payback" value={years(rec.payback_period)} />
            <Metric icon={Users} label="Est. cost" value={usdRange(rec.estimated_cost_low, rec.estimated_cost_high)} />
          </div>

          <div className="flex items-center gap-2 flex-wrap mt-4">
            <Pill tone={diff.tone}>{diff.label}</Pill>
            <Pill tone={just.tone}>{just.label}</Pill>
          </div>

          <div className="flex items-start gap-2 mt-3 text-sm text-[var(--color-ink)] bg-[var(--color-evergreen)]/5 rounded-lg px-3 py-2">
            <ArrowRight size={16} className="text-[var(--color-solar-600)] shrink-0 mt-0.5" />
            <span><span className="font-semibold">Next step:</span> {rec.next_step}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[0.68rem] uppercase tracking-wide text-[var(--color-ink-soft)] font-semibold">
        <Icon size={12} /> {label}
      </div>
      <div className="font-semibold text-[var(--color-evergreen)] text-[0.95rem] mt-0.5">{value}</div>
    </div>
  );
}
