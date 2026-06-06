import { useEffect, useState } from "react";
import { scoreBand } from "../lib/format.js";
import { ConfidenceBadge } from "./ui.jsx";
import { Sparkles } from "lucide-react";

function Gauge({ score, color }) {
  const r = 78;
  const c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setShown(score), 120);
    return () => clearTimeout(t);
  }, [score]);
  const offset = c - (shown / 100) * c;
  return (
    <div className="relative w-[196px] h-[196px] shrink-0">
      <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--color-evergreen)" strokeOpacity="0.1" strokeWidth="14" />
        <circle
          cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display font-semibold leading-none" style={{ fontSize: "3.4rem", color }}>{score}</div>
          <div className="text-[var(--color-ink-soft)] text-xs font-semibold tracking-wide mt-1">/ 100</div>
        </div>
      </div>
    </div>
  );
}

const FACTOR_LABELS = {
  climate_justice: "Climate justice",
  heat_vulnerability: "Heat vulnerability",
  health_air_quality: "Health & air quality",
  emissions_reduction: "Emissions reduction",
  utility_savings: "Utility savings",
  roi_payback: "ROI & payback",
  feasibility: "Feasibility",
  confidence: "Model confidence",
};

export default function AeroScoreCard({ prediction }) {
  if (!prediction) return null;
  const band = scoreBand(prediction.aero_priority_score);
  const contributions = Object.entries(prediction.score_contributions).sort((a, b) => b[1] - a[1]);
  const maxContrib = Math.max(...contributions.map(([, v]) => v));

  return (
    <div className="card grain relative overflow-hidden p-6 md:p-7">
      <div className="relative grid md:grid-cols-[auto_1fr] gap-6 md:gap-8 items-center">
        <div className="flex flex-col items-center gap-3">
          <Gauge score={prediction.aero_priority_score} color={band.color} />
          <span className="px-3 py-1 rounded-full text-sm font-bold" style={{ color: band.color, background: `color-mix(in srgb, ${band.color} 14%, white)` }}>
            {band.label}
          </span>
        </div>

        <div>
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="eyebrow flex items-center gap-1.5"><Sparkles size={13} /> Aero Priority Score</span>
            <ConfidenceBadge score={prediction.confidence_score} label={prediction.confidence_label} />
          </div>
          <p className="text-[var(--color-ink)] text-[1.05rem] leading-relaxed font-medium mb-4">
            {prediction.summary}
          </p>

          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {contributions.map(([key, val]) => (
              <div key={key} className="flex items-center gap-2.5">
                <div className="w-32 text-xs text-[var(--color-ink-soft)] font-semibold shrink-0">{FACTOR_LABELS[key]}</div>
                <div className="flex-1 h-2 rounded-full bg-[var(--color-evergreen)]/10 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${(val / maxContrib) * 100}%`, background: key === "climate_justice" ? "var(--color-solar)" : "var(--color-evergreen-300)" }} />
                </div>
                <div className="w-8 text-right text-xs font-mono text-[var(--color-ink-soft)]">{Math.round(val)}</div>
              </div>
            ))}
          </div>
          <p className="text-[0.72rem] text-[var(--color-ink-soft)] mt-3">
            Score is climate-justice weighted first, then ROI. Model {prediction.model_version}. Figures are estimates — see assumptions.
          </p>
        </div>
      </div>
    </div>
  );
}
