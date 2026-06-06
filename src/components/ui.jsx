import { classNames, PROVENANCE } from "../lib/format.js";
import { Info, ShieldCheck, AlertTriangle } from "lucide-react";

export function Card({ className, children, as: As = "div", ...rest }) {
  return <As className={classNames("card p-5", className)} {...rest}>{children}</As>;
}

export function SectionHeading({ eyebrow, title, sub, right }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h2 className="text-[1.7rem] md:text-3xl text-[var(--color-evergreen)]">{title}</h2>
        {sub && <p className="text-[var(--color-ink-soft)] mt-1.5 max-w-2xl">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub, accent, icon: Icon }) {
  return (
    <div className="card-tight p-4">
      <div className="flex items-center gap-2 text-[var(--color-ink-soft)] text-[0.78rem] font-semibold uppercase tracking-wide">
        {Icon && <Icon size={14} />} {label}
      </div>
      <div className="mt-1.5 font-display text-2xl md:text-[1.7rem] font-semibold" style={{ color: accent || "var(--color-evergreen)" }}>
        {value}
      </div>
      {sub && <div className="text-xs text-[var(--color-ink-soft)] mt-0.5">{sub}</div>}
    </div>
  );
}

export function ConfidenceBadge({ score, label }) {
  const lvl = label || (score >= 78 ? "High" : score >= 60 ? "Medium" : "Low");
  const map = {
    High: { c: "var(--color-risk-low)", bg: "var(--color-evergreen-100)" },
    Medium: { c: "#8a5a2b", bg: "var(--color-solar-100)" },
    Low: { c: "var(--color-risk-crit)", bg: "#f6dedb" },
  };
  const s = map[lvl] || map.Medium;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold" style={{ color: s.c, background: s.bg }}>
      <ShieldCheck size={13} />
      {lvl} confidence{score != null ? ` · ${score}%` : ""}
    </span>
  );
}

export function DataTag({ kind }) {
  const p = PROVENANCE[kind] || PROVENANCE.estimated;
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[0.68rem] font-bold uppercase tracking-wide"
      style={{ color: p.color, background: p.bg }}>
      {p.label}
    </span>
  );
}

export function Pill({ children, tone = "default" }) {
  const tones = {
    default: "bg-[var(--color-evergreen)]/8 text-[var(--color-evergreen)]",
    sky: "bg-[var(--color-sky-100)] text-[var(--color-sky)]",
    solar: "bg-[var(--color-solar-100)] text-[#8a5a2b]",
    crit: "bg-[#f6dedb] text-[var(--color-risk-crit)]",
    low: "bg-[var(--color-evergreen-100)] text-[var(--color-risk-low)]",
  };
  return <span className={classNames("inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function Callout({ icon: Icon = Info, tone = "info", children, title }) {
  const tones = {
    info: { c: "var(--color-sky)", bg: "var(--color-sky-100)" },
    warn: { c: "#8a5a2b", bg: "var(--color-solar-100)" },
    danger: { c: "var(--color-risk-crit)", bg: "#f6dedb" },
  };
  const s = tones[tone] || tones.info;
  return (
    <div className="rounded-xl p-4 flex gap-3 text-sm" style={{ background: s.bg, color: "var(--color-ink)" }}>
      <Icon size={18} className="shrink-0 mt-0.5" style={{ color: s.c }} />
      <div>
        {title && <div className="font-bold mb-0.5" style={{ color: s.c }}>{title}</div>}
        <div className="text-[var(--color-ink-soft)] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function GuardrailNote({ children }) {
  return (
    <p className="flex items-start gap-2 text-xs text-[var(--color-ink-soft)] mt-3">
      <AlertTriangle size={14} className="shrink-0 mt-0.5 text-[var(--color-solar-600)]" />
      <span>{children}</span>
    </p>
  );
}

export function Bar({ value, max = 100, color = "var(--color-evergreen)", height = 8 }) {
  return (
    <div className="w-full rounded-full bg-[var(--color-evergreen)]/10 overflow-hidden" style={{ height }}>
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <Card className="text-center py-14 flex flex-col items-center">
      {Icon && <Icon size={40} className="text-[var(--color-evergreen-300)] mb-4" />}
      <h3 className="text-xl text-[var(--color-evergreen)]">{title}</h3>
      <p className="text-[var(--color-ink-soft)] mt-2 max-w-md mx-auto">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}
