import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip as LTooltip } from "react-leaflet";
import { Layers, Filter, ArrowRight, MapPin } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import { NEIGHBORHOODS, equityScore, treeCanopyGap, PROPERTY_TYPE_LIST } from "../lib/datasets.js";
import { predictBuilding } from "../lib/mlService.js";
import { Card, Pill } from "../components/ui.jsx";
import { scoreBand, hviBand, num, tons, classNames } from "../lib/format.js";

const LAYERS = [
  { id: "hvi", label: "Heat vulnerability", metric: (n) => n.hvi / 5, fmt: (n) => `HVI ${hviBand(n.hvi)}` },
  { id: "equity", label: "Environmental justice", metric: (n) => equityScore(n) / 100, fmt: (n) => `Equity ${equityScore(n)}` },
  { id: "canopy", label: "Tree canopy gaps", metric: (n) => treeCanopyGap(n) / 100, fmt: (n) => `${n.canopy_pct}% canopy` },
  { id: "asthma", label: "Air quality / asthma", metric: (n) => Math.min(1, n.asthma_ed_rate / 20), fmt: (n) => `Asthma ${n.asthma_ed_rate}/10k` },
  { id: "burden", label: "Energy burden", metric: (n) => Math.min(1, n.energy_burden / 12), fmt: (n) => `${n.energy_burden}% burden` },
];

function heatColor(t) {
  // 0 (green) → 0.5 (amber) → 1 (red)
  const stops = [[47, 158, 107], [232, 169, 58], [210, 72, 63]];
  const seg = t < 0.5 ? [stops[0], stops[1], t * 2] : [stops[1], stops[2], (t - 0.5) * 2];
  const [a, b, f] = seg;
  const mix = a.map((v, i) => Math.round(v + (b[i] - v) * f));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

export default function MapView() {
  const { buildings, setActiveBuildingId } = useApp();
  const nav = useNavigate();
  const [layer, setLayer] = useState("hvi");
  const [borough, setBorough] = useState("");
  const [ptype, setPtype] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [cjOnly, setCjOnly] = useState(false);

  const activeLayer = LAYERS.find((l) => l.id === layer);

  const markers = useMemo(() => {
    return buildings.map((b) => ({ b, p: predictBuilding(b) })).filter(({ b, p }) => {
      if (borough && b.borough !== borough) return false;
      if (ptype && b.property_type !== ptype) return false;
      if (p.aero_priority_score < minScore) return false;
      if (cjOnly && p.climate_justice_score < 60) return false;
      return b.latitude && b.longitude;
    });
  }, [buildings, borough, ptype, minScore, cjOnly]);

  const visibleNeighborhoods = useMemo(
    () => NEIGHBORHOODS.filter((n) => !borough || n.borough === borough),
    [borough]
  );

  function open(b) {
    setActiveBuildingId(b.id);
    nav("/dashboard");
  }

  return (
    <div>
      <div className="mb-4">
        <div className="eyebrow mb-1">NYC Climate Map</div>
        <h1 className="text-3xl text-[var(--color-evergreen)]">Where investment protects the most people</h1>
        <p className="text-[var(--color-ink-soft)] mt-1">Neighborhood shading shows the selected climate-justice layer; markers are analyzed buildings colored by Aero Priority Score.</p>
      </div>

      <div className="grid lg:grid-cols-[300px_1fr] gap-5">
        {/* Controls */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2 mb-3"><Layers size={16} className="text-[var(--color-sky)]" /><h3 className="font-semibold text-[var(--color-evergreen)]">Map layer</h3></div>
            <div className="space-y-1.5">
              {LAYERS.map((l) => (
                <button key={l.id} onClick={() => setLayer(l.id)}
                  className={classNames("w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-colors",
                    layer === l.id ? "bg-[var(--color-evergreen)] text-[var(--color-paper)]" : "hover:bg-[var(--color-evergreen)]/8 text-[var(--color-ink-soft)]")}>
                  {l.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[var(--color-ink-soft)]">
              <span>Low</span>
              <div className="flex-1 h-2 rounded-full" style={{ background: "linear-gradient(90deg, rgb(47,158,107), rgb(232,169,58), rgb(210,72,63))" }} />
              <span>High</span>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-3"><Filter size={16} className="text-[var(--color-solar-600)]" /><h3 className="font-semibold text-[var(--color-evergreen)]">Filters</h3></div>
            <label className="text-xs font-semibold text-[var(--color-ink-soft)]">Borough</label>
            <select value={borough} onChange={(e) => setBorough(e.target.value)} className="mt-1 mb-3 w-full bg-white/70 border border-[var(--color-evergreen)]/15 rounded-lg px-3 py-2 text-sm">
              <option value="">All boroughs</option>
              {["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"].map((b) => <option key={b}>{b}</option>)}
            </select>
            <label className="text-xs font-semibold text-[var(--color-ink-soft)]">Property type</label>
            <select value={ptype} onChange={(e) => setPtype(e.target.value)} className="mt-1 mb-3 w-full bg-white/70 border border-[var(--color-evergreen)]/15 rounded-lg px-3 py-2 text-sm">
              <option value="">All types</option>
              {PROPERTY_TYPE_LIST.map((t) => <option key={t}>{t}</option>)}
            </select>
            <label className="text-xs font-semibold text-[var(--color-ink-soft)]">Min Aero Priority Score: {minScore}</label>
            <input type="range" min="0" max="100" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} className="w-full accent-[var(--color-evergreen)] mb-3" />
            <label className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink)] cursor-pointer">
              <input type="checkbox" checked={cjOnly} onChange={(e) => setCjOnly(e.target.checked)} className="accent-[var(--color-solar)] w-4 h-4" />
              Climate-justice priority only
            </label>
            <p className="text-xs text-[var(--color-ink-soft)] mt-3">{markers.length} of {buildings.length} buildings shown</p>
          </Card>

          <Card>
            <h3 className="font-semibold text-[var(--color-evergreen)] mb-2 text-sm">Marker legend</h3>
            <div className="space-y-1.5 text-xs">
              {[["Critical (80+)", "var(--color-risk-crit)"], ["High (65–79)", "var(--color-risk-high)"], ["Moderate (45–64)", "var(--color-risk-mid)"], ["Lower (<45)", "var(--color-risk-low)"]].map(([l, c]) => (
                <div key={l} className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: c }} />{l}</div>
              ))}
            </div>
          </Card>
        </div>

        {/* Map */}
        <Card className="!p-0 overflow-hidden h-[640px]">
          <MapContainer center={[40.73, -73.93]} zoom={11} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap &copy; CARTO'
            />
            {visibleNeighborhoods.map((n) => {
              const t = activeLayer.metric(n);
              return (
                <Circle key={n.id} center={[n.lat, n.lng]} radius={820}
                  pathOptions={{ color: heatColor(t), fillColor: heatColor(t), fillOpacity: 0.32, weight: 1 }}>
                  <LTooltip>{n.name}: {activeLayer.fmt(n)}</LTooltip>
                </Circle>
              );
            })}
            {markers.map(({ b, p }) => {
              const band = scoreBand(p.aero_priority_score);
              return (
                <CircleMarker key={b.id} center={[b.latitude, b.longitude]} radius={8}
                  pathOptions={{ color: "#fff", weight: 2, fillColor: band.color, fillOpacity: 1 }}>
                  <Popup>
                    <div style={{ minWidth: 180 }}>
                      <div className="font-semibold" style={{ color: "var(--color-evergreen)" }}>{b.building_name || b.address}</div>
                      <div className="text-xs" style={{ color: "#41544a" }}>{b.borough} · {b.property_type}</div>
                      <div className="flex items-center gap-2 my-1.5">
                        <span className="font-bold text-lg" style={{ color: band.color }}>{p.aero_priority_score}</span>
                        <span className="text-xs">{band.label}</span>
                      </div>
                      <div className="text-xs" style={{ color: "#41544a" }}>{tons(p.co2e_reduction)} avoidable · equity {p.climate_justice_score}</div>
                      <button onClick={() => open(b)} style={{ marginTop: 6, fontWeight: 700, color: "var(--color-sky)" }}>Open dashboard →</button>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </Card>
      </div>

      <Card className="mt-5">
        <div className="flex items-center gap-2 mb-1"><MapPin size={16} className="text-[var(--color-risk-crit)]" /><h3 className="font-semibold text-[var(--color-evergreen)]">Recommended priority zones</h3></div>
        <p className="text-sm text-[var(--color-ink-soft)] mb-3">Neighborhoods with the highest combined heat + equity + air-quality burden — where clean-energy grants would help most.</p>
        <div className="flex flex-wrap gap-2">
          {[...NEIGHBORHOODS].sort((a, b) => equityScore(b) - equityScore(a)).slice(0, 5).map((n) => (
            <Pill key={n.id} tone="solar">{n.name} · equity {equityScore(n)} · {hviBand(n.hvi)} heat</Pill>
          ))}
        </div>
      </Card>
    </div>
  );
}
