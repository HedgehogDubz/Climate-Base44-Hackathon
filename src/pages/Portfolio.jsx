import { useState, useMemo } from "react";
import {
  UploadCloud, FileSpreadsheet, ArrowRight, TrendingUp, Zap, Users,
  ShieldAlert, Sparkles, Flame, Download, Building2,
} from "lucide-react";
import { parsePortfolioCSV } from "../lib/extraction.js";
import { SAMPLE_PORTFOLIO_CSV } from "../lib/seed.js";
import { findNeighborhood, NEIGHBORHOODS } from "../lib/datasets.js";
import { predictBuilding } from "../lib/mlService.js";
import { PortfolioAnalyses } from "../lib/entities.js";
import { SectionHeading, Card, Stat, Pill, GuardrailNote } from "../components/ui.jsx";
import { usd, tons, num, years, scoreBand, classNames } from "../lib/format.js";

function rowToBuilding(row, i) {
  const n = findNeighborhood({ neighborhood: row.neighborhood, zip: row.zip_code, borough: row.borough })
    || NEIGHBORHOODS[i % NEIGHBORHOODS.length];
  return {
    id: `pf_${i}`,
    address: row.address || `Building ${i + 1}`,
    building_name: row.building_name || row.address || `Building ${i + 1}`,
    borough: row.borough || n.borough,
    zip_code: row.zip_code || n.zip,
    property_type: row.property_type || "Multifamily Housing",
    square_feet: row.square_feet || 100000,
    year_built: row.year_built || 1965,
    units: row.units || Math.round((row.square_feet || 100000) / 950),
    eui: row.eui,
    energy_star_score: row.energy_star_score,
    annual_utility_cost: row.annual_utility_cost,
    electricity_kwh: row.electricity_kwh,
    gas_kbtu: row.gas_kbtu,
    neighborhood_id: n.id,
    latitude: n.lat, longitude: n.lng,
    public_dataset_match_status: row.eui ? "matched" : "partial",
  };
}

export default function Portfolio() {
  const [rows, setRows] = useState(null);
  const [name, setName] = useState("");

  const analysis = useMemo(() => {
    if (!rows) return null;
    const items = rows.map((r, i) => {
      const b = rowToBuilding(r, i);
      const p = predictBuilding(b);
      const topRec = null;
      return {
        b, p,
        score: p.aero_priority_score,
        co2e: p.co2e_reduction,
        savings: p.cost_savings_prediction,
        cost: p.retrofit_cost,
        payback: p.payback_period,
        equity: p.climate_justice_score,
        residents: p.residents_helped,
        reg: p.regulatory_risk,
        heat: p.heat_risk_score,
      };
    });
    const total_cost = items.reduce((a, x) => a + x.cost, 0);
    const total_savings = items.reduce((a, x) => a + x.savings, 0);
    const total_co2e = items.reduce((a, x) => a + x.co2e, 0);
    const residents = items.reduce((a, x) => a + x.residents, 0);
    return { items, total_cost, total_savings, total_co2e, residents };
  }, [rows]);

  async function load(text, label) {
    const parsed = parsePortfolioCSV(text);
    setRows(parsed);
    setName(label);
    const items = parsed.map((r, i) => predictBuilding(rowToBuilding(r, i)));
    await PortfolioAnalyses.create({
      portfolio_name: label, total_buildings: parsed.length,
      total_estimated_cost: items.reduce((a, p) => a + p.retrofit_cost, 0),
      total_estimated_savings: items.reduce((a, p) => a + p.cost_savings_prediction, 0),
      total_estimated_co2e_reduction: items.reduce((a, p) => a + p.co2e_reduction, 0),
    });
  }

  function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => load(String(reader.result), f.name);
    reader.readAsText(f);
  }

  if (!analysis) {
    return (
      <div>
        <SectionHeading eyebrow="Portfolio Mode" title="Triage an entire portfolio at once"
          sub="Upload a spreadsheet of buildings. Aero.ai ranks every property by Aero Priority Score and surfaces where to act first — for emissions, savings, community benefit, regulatory risk, and quick wins." />
        <Card className="max-w-2xl">
          <label className="rounded-2xl border-2 border-dashed border-[var(--color-evergreen)]/25 hover:border-[var(--color-evergreen)]/50 bg-white/40 p-10 text-center cursor-pointer block">
            <UploadCloud size={36} className="mx-auto text-[var(--color-evergreen-300)] mb-3" />
            <p className="font-semibold text-[var(--color-evergreen)]">Upload a portfolio CSV</p>
            <p className="text-xs text-[var(--color-ink-soft)] mt-1">Columns auto-mapped: name, address, borough, ZIP, type, sqft, year, units, EUI, ENERGY STAR, neighborhood…</p>
            <input type="file" accept=".csv,.txt" className="hidden" onChange={onFile} />
          </label>
          <div className="mt-4 flex items-center gap-3">
            <button onClick={() => load(SAMPLE_PORTFOLIO_CSV, "Sample NYC affordable-housing portfolio")} className="btn btn-solar">
              <FileSpreadsheet size={18} /> Use the 12-building sample portfolio
            </button>
          </div>
          <GuardrailNote>No tenant-level data is required or stored. Provide only building-level attributes.</GuardrailNote>
        </Card>
      </div>
    );
  }

  const byScore = [...analysis.items].sort((a, b) => b.score - a.score);
  const top10 = byScore.slice(0, 10);
  const fastestPayback = [...analysis.items].filter((x) => x.payback < 50).sort((a, b) => a.payback - b.payback).slice(0, 5);
  const highestImpact = [...analysis.items].sort((a, b) => b.co2e - a.co2e).slice(0, 5);
  const highestCommunity = [...analysis.items].sort((a, b) => b.equity - a.equity).slice(0, 5);
  const highestReg = [...analysis.items].sort((a, b) => b.reg - a.reg).slice(0, 5);
  const quickWins = [...analysis.items].sort((a, b) => (b.savings / b.cost) - (a.savings / a.cost)).slice(0, 5);

  return (
    <div>
      <SectionHeading eyebrow="Portfolio Mode" title={name}
        right={<button onClick={() => setRows(null)} className="btn btn-ghost"><UploadCloud size={16} /> New upload</button>}
        sub={`${analysis.items.length} buildings analyzed against public NYC datasets and the Aero ML model.`} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Stat icon={Building2} label="Buildings" value={num(analysis.items.length)} />
        <Stat icon={TrendingUp} label="Est. retrofit cost" value={usd(analysis.total_cost, { compact: true })} />
        <Stat icon={Zap} label="Est. savings/yr" value={usd(analysis.total_savings, { compact: true })} accent="var(--color-sky)" />
        <Stat icon={Flame} label="Est. CO₂e/yr" value={tons(analysis.total_co2e)} accent="var(--color-evergreen-600)" />
      </div>

      {/* Top 10 table */}
      <Card className="mb-6 overflow-hidden">
        <h3 className="text-lg text-[var(--color-evergreen)] mb-3">Top 10 Buildings to Fix First</h3>
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-[0.7rem] uppercase tracking-wide text-[var(--color-ink-soft)] border-b border-[var(--color-evergreen)]/10">
                <th className="py-2 px-2">#</th><th className="px-2">Building</th><th className="px-2">Type</th>
                <th className="px-2 text-right">EUI</th><th className="px-2 text-right">CO₂e/yr</th>
                <th className="px-2 text-right">Savings/yr</th><th className="px-2 text-right">Payback</th>
                <th className="px-2 text-right">Equity</th><th className="px-2 text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {top10.map((x, i) => {
                const band = scoreBand(x.score);
                return (
                  <tr key={i} className="border-b border-[var(--color-evergreen)]/6 hover:bg-[var(--color-evergreen)]/4">
                    <td className="py-2.5 px-2 font-bold text-[var(--color-ink-soft)]">{i + 1}</td>
                    <td className="px-2"><div className="font-semibold text-[var(--color-evergreen)] truncate max-w-[180px]">{x.b.building_name}</div><div className="text-[0.7rem] text-[var(--color-ink-soft)]">{x.b.borough}</div></td>
                    <td className="px-2 text-[var(--color-ink-soft)]">{x.b.property_type.replace(" Housing", "")}</td>
                    <td className="px-2 text-right font-mono">{x.p.profile.eui}</td>
                    <td className="px-2 text-right">{tons(x.co2e)}</td>
                    <td className="px-2 text-right">{usd(x.savings, { compact: true })}</td>
                    <td className="px-2 text-right">{years(x.payback)}</td>
                    <td className="px-2 text-right">{x.equity}</td>
                    <td className="px-2 text-right"><span className="inline-block px-2 py-0.5 rounded-full font-bold text-white text-xs" style={{ background: band.color }}>{x.score}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        <RankList icon={TrendingUp} title="Fastest Payback Projects" items={fastestPayback} metric={(x) => years(x.payback)} tone="low" />
        <RankList icon={Flame} title="Highest Climate Impact" items={highestImpact} metric={(x) => tons(x.co2e)} tone="default" />
        <RankList icon={Users} title="Highest Community Benefit" items={highestCommunity} metric={(x) => `${x.equity}/100`} tone="solar" />
        <RankList icon={ShieldAlert} title="Highest Regulatory Risk" items={highestReg} metric={(x) => x.reg > 0 ? `${x.reg}/100` : "Compliant"} tone="crit" />
        <RankList icon={Sparkles} title="Best Low-Cost Quick Wins" items={quickWins} metric={(x) => usd(x.savings, { compact: true })} tone="sky" />
        <Card>
          <div className="flex items-center gap-2 mb-2"><Users size={18} className="text-[var(--color-solar-600)]" /><h3 className="text-base text-[var(--color-evergreen)] font-semibold">Estimated reach</h3></div>
          <div className="font-display text-4xl text-[var(--color-solar-600)]">{num(analysis.residents)}</div>
          <p className="text-sm text-[var(--color-ink-soft)] mt-1">residents potentially helped across the portfolio if all recommended packages are implemented.</p>
          <GuardrailNote>Reach is a model estimate from unit counts and neighborhood data.</GuardrailNote>
        </Card>
      </div>
    </div>
  );
}

function RankList({ icon: Icon, title, items, metric, tone }) {
  return (
    <Card>
      <div className="flex items-center gap-2 mb-3"><Icon size={18} className="text-[var(--color-evergreen-600)]" /><h3 className="text-base text-[var(--color-evergreen)] font-semibold">{title}</h3></div>
      <ol className="space-y-2">
        {items.map((x, i) => (
          <li key={i} className="flex items-center gap-2.5 text-sm">
            <span className="w-5 text-[var(--color-ink-soft)] font-bold">{i + 1}</span>
            <span className="flex-1 truncate font-semibold text-[var(--color-evergreen)]">{x.b.building_name}</span>
            <Pill tone={tone}>{metric(x)}</Pill>
          </li>
        ))}
      </ol>
    </Card>
  );
}
