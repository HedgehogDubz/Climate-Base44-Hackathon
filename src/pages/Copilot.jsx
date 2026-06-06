import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Send, MessageSquareText, Sparkles, Database, FileText, BrainCircuit, User, ArrowRight } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import { optimizeForBudget } from "../lib/recommendations.js";
import { Card, Pill, DataTag, GuardrailNote } from "../components/ui.jsx";
import { usd, tons, years, num, pct, hviBand } from "../lib/format.js";

const SUGGESTIONS = [
  "What should I fix first?",
  "Why is this building high priority?",
  "Which upgrade gives the fastest payback?",
  "How much CO₂ could I reduce?",
  "What helps tenants the most?",
  "What can I do with a $50,000 budget?",
];

// Deterministic, grounded responder. Every answer carries the data sources used.
function answer(q, ctx) {
  const { activeBuilding: building, prediction: p, recommendations: recs } = ctx;
  if (!building || !p) {
    return { text: "Select a building first (via Analyze or Upload) and I'll ground every answer in its data, the public NYC datasets, and the model's estimates.", cites: [] };
  }
  const ql = q.toLowerCase();
  const cites = [];
  const addCite = (k) => { if (!cites.includes(k)) cites.push(k); };
  const usedUpload = !!building._from_upload;

  // budget intent
  const m = ql.match(/\$?\s?([\d,]+)\s?(k|thousand|million|m)?/);
  if ((ql.includes("budget") || ql.includes("can i do with") || (m && (ql.includes("$") || ql.includes("spend")))) && m) {
    let amt = Number(m[1].replace(/,/g, ""));
    if (/k|thousand/.test(m[2] || "")) amt *= 1000;
    if (/million|m/.test(m[2] || "")) amt *= 1000000;
    const plan = optimizeForBudget(recs, amt, p);
    addCite("model"); addCite("public");
    const list = plan.selected.slice(0, 5).map((r, i) => `  ${i + 1}. ${r.upgrade_type} (~${usd((r.estimated_cost_low + r.estimated_cost_high) / 2, { compact: true })})`).join("\n");
    return {
      text: `With about ${usd(amt, { compact: true })} for ${building.building_name || building.address}, the highest-value package I'd sequence is:\n\n${list || "  (Budget is below the lowest-cost measure — try a higher amount.)"}\n\nEstimated together: ${usd(plan.total_savings, { compact: true })}/yr saved, ${tons(plan.total_co2e)}/yr avoided, ~${years(plan.payback_period)} blended payback, and roughly ${num(plan.residents_helped)} residents helped. These are estimated ranges, not quotes.`,
      cites,
    };
  }

  if (ql.includes("fix first") || ql.includes("what should i") || ql.includes("priorit") && ql.includes("upgrade")) {
    addCite("model"); addCite("public"); if (usedUpload) addCite("upload");
    const top = recs.slice(0, 3).map((r, i) => `  ${i + 1}. ${r.upgrade_type} — ${years(r.payback_period)} payback, ${tons(r.estimated_co2e_reduction)}/yr, ${r.confidence_label.toLowerCase()} confidence`).join("\n");
    return { text: `Based on your goals, fix these first:\n\n${top}\n\nThe ranking weights climate-justice impact first, then payback and emissions. Open the Fix First Plan for the full list with cost ranges and next steps.`, cites };
  }

  if (ql.includes("why") && (ql.includes("priority") || ql.includes("high") || ql.includes("score"))) {
    addCite("model"); addCite("public");
    return { text: `${p.summary}\n\nThe biggest model drivers here are ${p.feature_importance.slice(0, 3).map((f) => f.feature.toLowerCase()).join(", ")}. The Aero Priority Score of ${p.aero_priority_score}/100 is climate-justice weighted first (community score ${p.climate_justice_score}/100, heat ${p.heat_risk_score}/100), then ROI.`, cites };
  }

  if (ql.includes("payback") || ql.includes("fastest") || ql.includes("quick")) {
    addCite("model");
    const fast = [...recs].filter((r) => r.payback_period < 50).sort((a, b) => a.payback_period - b.payback_period)[0];
    return { text: `The fastest payback is ${fast.upgrade_type} at about ${years(fast.payback_period)}, saving an estimated ${usd((fast.estimated_savings_low + fast.estimated_savings_high) / 2, { compact: true })}/yr for roughly ${usd((fast.estimated_cost_low + fast.estimated_cost_high) / 2, { compact: true })}. ${fast.confidence_label} confidence.`, cites };
  }

  if (ql.includes("co2") || ql.includes("co₂") || ql.includes("emission") || ql.includes("carbon")) {
    addCite("model"); addCite("public");
    return { text: `This building emits an estimated ${tons(p.emissions_prediction)}/yr today. A typical recommended retrofit package could cut about ${pct(p.reduction_pct)} — roughly ${tons(p.co2e_reduction)}/yr avoided, taking it to ${tons(p.predicted_emissions)}/yr. Emissions are computed from energy use and EPA emission factors.`, cites };
  }

  if (ql.includes("tenant") || ql.includes("health") || ql.includes("resident") || ql.includes("help the most") || ql.includes("comfort")) {
    addCite("public"); addCite("model");
    const community = recs.filter((r) => r.justice_benefit === "high").slice(0, 3).map((r) => r.upgrade_type).join(", ");
    const n = p.neighborhood;
    return { text: `For residents, the measures with the most direct benefit are: ${community}. ${n ? `This is in ${n.name}, a ${hviBand(n.hvi).toLowerCase()}-heat-vulnerability area with an asthma ED rate of ${n.asthma_ed_rate}/10k and ${pct(n.energy_burden, 1)} energy burden.` : ""} An estimated ${num(p.residents_helped)} residents could benefit. I won't make medical claims — these are neighborhood-level public indicators.`, cites };
  }

  if (ql.includes("portfolio")) {
    addCite("model");
    return { text: `For a portfolio, upload a building spreadsheet in Portfolio Mode. I'll rank every property by Aero Priority Score and surface the Top 10 to fix first, fastest paybacks, highest climate impact, highest community benefit, and best low-cost quick wins.`, cites };
  }

  // fallback
  addCite("model"); addCite("public");
  return { text: `Here's the snapshot for ${building.building_name || building.address}: Aero Priority Score ${p.aero_priority_score}/100, ~${tons(p.co2e_reduction)}/yr avoidable, ${usd(p.cost_savings_prediction, { compact: true })}/yr potential savings, ${years(p.payback_period)} blended payback. Ask me about what to fix first, fastest payback, tenant benefits, or a specific budget.`, cites };
}

const CITE_META = {
  upload: { icon: FileText, label: "Uploaded file data", tone: "sky" },
  public: { icon: Database, label: "Public NYC dataset", tone: "solar" },
  model: { icon: BrainCircuit, label: "Model estimate", tone: "default" },
  assumption: { icon: User, label: "User assumption", tone: "default" },
};

export default function Copilot() {
  const ctx = useApp();
  const { activeBuilding } = ctx;
  const [msgs, setMsgs] = useState([
    { role: "bot", text: activeBuilding ? `Hi — I'm the Aero Copilot. Ask me anything about ${activeBuilding.building_name || activeBuilding.address}, and I'll cite the data behind every answer.` : "Hi — I'm the Aero Copilot. Select a building to get grounded answers, or ask me how Aero.ai works.", cites: [] },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef();

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  function send(text) {
    const q = (text ?? input).trim();
    if (!q) return;
    const a = answer(q, ctx);
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "bot", ...a }]);
    setInput("");
  }

  return (
    <div>
      <div className="mb-4">
        <div className="eyebrow mb-1 flex items-center gap-1.5"><MessageSquareText size={13} /> AI Copilot</div>
        <h1 className="text-3xl text-[var(--color-evergreen)]">Ask in plain language</h1>
        <p className="text-[var(--color-ink-soft)] mt-1">Every answer cites whether it came from your uploaded files, public datasets, or the model — and avoids unsupported claims.</p>
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-5">
        <Card className="flex flex-col h-[560px] !p-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={m.role === "user"
                  ? "max-w-[80%] bg-[var(--color-evergreen)] text-[var(--color-paper)] rounded-2xl rounded-br-sm px-4 py-2.5"
                  : "max-w-[85%] bg-white/70 border border-[var(--color-evergreen)]/10 rounded-2xl rounded-bl-sm px-4 py-3"}>
                  <div className="whitespace-pre-line text-sm leading-relaxed">{m.text}</div>
                  {m.cites?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2.5 border-t border-[var(--color-evergreen)]/10">
                      {m.cites.map((c) => {
                        const meta = CITE_META[c];
                        return <span key={c} className="inline-flex items-center gap-1 text-[0.68rem] font-semibold px-2 py-0.5 rounded-md bg-[var(--color-evergreen)]/8 text-[var(--color-evergreen)]"><meta.icon size={11} /> {meta.label}</span>;
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="border-t border-[var(--color-evergreen)]/10 p-3 flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask about this building…" className="flex-1 bg-white/70 border border-[var(--color-evergreen)]/15 rounded-full px-4 py-2.5 outline-none focus:border-[var(--color-evergreen)]/50" />
            <button onClick={() => send()} className="btn btn-primary !px-4"><Send size={17} /></button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2 mb-3"><Sparkles size={16} className="text-[var(--color-solar-600)]" /><h3 className="font-semibold text-[var(--color-evergreen)]">Try asking</h3></div>
            <div className="space-y-1.5">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="w-full text-left text-sm px-3 py-2 rounded-lg bg-[var(--color-evergreen)]/5 hover:bg-[var(--color-evergreen)]/10 text-[var(--color-ink)] font-medium">{s}</button>
              ))}
            </div>
          </Card>
          {activeBuilding && (
            <Card>
              <div className="text-xs text-[var(--color-ink-soft)] mb-1">Answering about</div>
              <div className="font-semibold text-[var(--color-evergreen)]">{activeBuilding.building_name || activeBuilding.address}</div>
              <Link to="/dashboard" className="text-sm font-semibold text-[var(--color-sky)] link-underline inline-flex items-center gap-1 mt-2">View dashboard <ArrowRight size={14} /></Link>
            </Card>
          )}
          <GuardrailNote>The Copilot only states what the data and model support. It does not give medical, legal, or final engineering advice.</GuardrailNote>
        </div>
      </div>
    </div>
  );
}
