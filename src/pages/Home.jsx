import { Link } from "react-router-dom";
import {
  Scale, TrendingUp, BrainCircuit, ArrowRight, Building2, Upload, Map,
  Home as HomeIcon, Landmark, Users, Wind, Database, CheckCircle2,
} from "lucide-react";
import { DATASET_REGISTRY } from "../lib/datasets.js";
import { MODEL_META } from "../lib/mlService.js";
import { Pill } from "../components/ui.jsx";

const VALUES = [
  { icon: Scale, title: "Climate Justice First", body: "Prioritize buildings in heat-vulnerable and underserved communities — where clean-energy investment protects the most people.", tone: "solar" },
  { icon: TrendingUp, title: "Business & Home ROI", body: "Estimate savings, payback period, and the highest-value upgrades — for portfolios, owners, and homeowners alike.", tone: "sky" },
  { icon: BrainCircuit, title: "ML-Powered Fix-First Plan", body: "A model trained on public NYC datasets ranks the best actions to take, with transparent confidence scores.", tone: "default" },
];

const USERS = [
  { icon: Building2, label: "Building owners & property managers" },
  { icon: HomeIcon, label: "Homeowners & small owners" },
  { icon: Landmark, label: "NYC agencies & nonprofits" },
  { icon: Users, label: "Community organizations" },
];

const DEMOS = [
  { tag: "Demo Path 1", title: "Homeowner / Small Owner", steps: ["Enter your address", "Upload a utility bill", "We extract usage & compare to peers", "Get low-cost fixes first + a simple report"], to: "/search", cta: "Analyze one building" },
  { tag: "Demo Path 2", title: "Large Building Owner", steps: ["Upload a portfolio CSV", "Rank all buildings by Aero Priority Score", "See top 10 to fix first", "Budget-optimize + export a report"], to: "/portfolio", cta: "Upload portfolio" },
  { tag: "Demo Path 3", title: "Nonprofit / NYC Agency", steps: ["Open the NYC climate map", "Filter high heat + high emissions", "Identify underserved priority zones", "See residents helped & CO₂e avoided"], to: "/map", cta: "Explore the map" },
];

export default function Home() {
  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section className="grain relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 pt-16 pb-20 md:pt-24 md:pb-28 relative">
          <div className="max-w-3xl reveal">
            <Pill tone="solar"><Wind size={13} /> AI-powered clean-energy triage for NYC</Pill>
            <h1 className="mt-5 font-display font-semibold text-[var(--color-evergreen)] text-[2.7rem] leading-[1.02] sm:text-6xl md:text-[4.4rem]">
              Clean-energy upgrades,
              <span className="block text-[var(--color-solar-600)]">prioritized where they protect people most.</span>
            </h1>
            <p className="mt-6 text-lg text-[var(--color-ink-soft)] max-w-2xl leading-relaxed">
              Upload building data, analyze public NYC climate datasets, and discover what to fix first to
              lower emissions, reduce utility bills, and improve health outcomes — for the communities that
              need it most.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/search" className="btn btn-primary"><Building2 size={18} /> Analyze One Building</Link>
              <Link to="/portfolio" className="btn btn-solar"><Upload size={18} /> Upload Building Portfolio</Link>
              <Link to="/map" className="btn btn-ghost"><Map size={18} /> Explore NYC Climate Map</Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--color-ink-soft)]">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-[var(--color-evergreen-300)]" /> 8 public datasets integrated</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-[var(--color-evergreen-300)]" /> Model R² {MODEL_META.metrics.r2}</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-[var(--color-evergreen-300)]" /> Confidence on every estimate</span>
            </div>
          </div>

          {/* floating score chip */}
          <div className="hidden lg:block absolute right-8 top-28 reveal" style={{ animationDelay: "0.25s" }}>
            <ScoreChip />
          </div>
        </div>
      </section>

      {/* ---------------- VALUE CARDS ---------------- */}
      <section className="mx-auto max-w-7xl px-5 pb-4">
        <div className="grid md:grid-cols-3 gap-5">
          {VALUES.map((v, i) => {
            const tones = { solar: "var(--color-solar)", sky: "var(--color-sky)", default: "var(--color-evergreen-300)" };
            return (
              <div key={v.title} className="card p-6 reveal" style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
                <div className="grid place-items-center w-12 h-12 rounded-2xl mb-4" style={{ background: `color-mix(in srgb, ${tones[v.tone]} 18%, white)`, color: tones[v.tone] }}>
                  <v.icon size={24} />
                </div>
                <h3 className="text-xl text-[var(--color-evergreen)]">{v.title}</h3>
                <p className="text-[var(--color-ink-soft)] mt-2 leading-relaxed text-[0.95rem]">{v.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------------- CORE QUESTION ---------------- */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="card grain relative overflow-hidden p-8 md:p-12 text-center">
          <div className="relative">
            <div className="eyebrow mb-3">The one question Aero.ai answers</div>
            <p className="font-display text-2xl md:text-[2.1rem] text-[var(--color-evergreen)] max-w-3xl mx-auto leading-snug">
              “Given this building, portfolio, or neighborhood, <span className="text-[var(--color-solar-600)]">what should be fixed first</span> to
              reduce emissions, lower costs, and protect vulnerable communities?”
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- DEMO PATHS ---------------- */}
      <section className="mx-auto max-w-7xl px-5 pb-16">
        <div className="eyebrow mb-2">Three ways in</div>
        <h2 className="text-3xl text-[var(--color-evergreen)] mb-6">Pick the path that fits you</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {DEMOS.map((d) => (
            <div key={d.title} className="card p-6 flex flex-col">
              <Pill tone="sky">{d.tag}</Pill>
              <h3 className="text-xl text-[var(--color-evergreen)] mt-3">{d.title}</h3>
              <ol className="mt-4 space-y-2.5 flex-1">
                {d.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-[var(--color-ink-soft)]">
                    <span className="grid place-items-center w-5 h-5 rounded-full bg-[var(--color-evergreen)]/10 text-[var(--color-evergreen)] text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <Link to={d.to} className="btn btn-ghost mt-5 justify-center">{d.cta} <ArrowRight size={16} /></Link>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- DATASETS + USERS ---------------- */}
      <section className="mx-auto max-w-7xl px-5 pb-20 grid lg:grid-cols-[1.5fr_1fr] gap-5">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-1"><Database size={18} className="text-[var(--color-sky)]" /><div className="eyebrow">Public dataset foundation</div></div>
          <h3 className="text-2xl text-[var(--color-evergreen)] mb-4">Built on open NYC + federal climate data</h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {DATASET_REGISTRY.map((d) => (
              <div key={d.id} className="flex items-start gap-2.5 rounded-xl bg-[var(--color-evergreen)]/4 p-3">
                <span className="w-2 h-2 rounded-full bg-[var(--color-evergreen-300)] mt-1.5 shrink-0" />
                <div>
                  <div className="font-semibold text-sm text-[var(--color-evergreen)] leading-tight">{d.name}</div>
                  <div className="text-xs text-[var(--color-ink-soft)] mt-0.5">{d.agency} · {d.vintage}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6 flex flex-col">
          <div className="eyebrow mb-1">Built for four groups</div>
          <h3 className="text-2xl text-[var(--color-evergreen)] mb-4">Who Aero.ai serves</h3>
          <div className="space-y-3 flex-1">
            {USERS.map((u) => (
              <div key={u.label} className="flex items-center gap-3">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-[var(--color-solar-100)] text-[var(--color-solar-600)]"><u.icon size={18} /></span>
                <span className="text-sm font-medium text-[var(--color-ink)]">{u.label}</span>
              </div>
            ))}
          </div>
          <Link to="/copilot" className="btn btn-primary mt-6 justify-center">Ask the AI Copilot <ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
}

function ScoreChip() {
  return (
    <div className="card p-5 w-64 shadow-xl">
      <div className="eyebrow mb-2">Aero Priority Score</div>
      <div className="flex items-end gap-2">
        <span className="font-display font-semibold text-5xl text-[var(--color-risk-crit)]">87</span>
        <span className="text-[var(--color-ink-soft)] text-sm mb-2 font-semibold">/100</span>
      </div>
      <p className="text-xs text-[var(--color-ink-soft)] mt-2 leading-relaxed">
        High predicted emissions, heavy heating demand, low neighborhood tree canopy, in a heat-vulnerable community.
      </p>
      <div className="mt-3 h-1.5 rounded-full bg-[var(--color-evergreen)]/10 overflow-hidden">
        <div className="h-full w-[87%] rounded-full bg-[var(--color-risk-crit)]" />
      </div>
    </div>
  );
}
