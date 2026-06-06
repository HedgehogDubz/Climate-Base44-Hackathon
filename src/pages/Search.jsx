import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search as SearchIcon, MapPin, Plus, Building2, ArrowRight, AlertCircle } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import { NEIGHBORHOODS, PROPERTY_TYPE_LIST, neighborhoodById, equityScore } from "../lib/datasets.js";
import { predictBuilding } from "../lib/mlService.js";
import { SectionHeading, Card, Pill, Callout, DataTag, GuardrailNote } from "../components/ui.jsx";
import { hviBand, num, tons, scoreBand } from "../lib/format.js";

export default function Search() {
  const { buildings, setActiveBuildingId, addBuilding } = useApp();
  const [q, setQ] = useState("");
  const [borough, setBorough] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const nav = useNavigate();

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    return buildings.filter((b) => {
      if (borough && b.borough !== borough) return false;
      if (!query) return true;
      const n = neighborhoodById(b.neighborhood_id);
      const hay = [b.address, b.building_name, b.borough, b.zip_code, b.bbl, b.property_type, n?.name].join(" ").toLowerCase();
      return hay.includes(query);
    });
  }, [buildings, q, borough]);

  function openBuilding(b) {
    setActiveBuildingId(b.id);
    nav("/dashboard");
  }

  return (
    <div>
      <SectionHeading
        eyebrow="Building Search"
        title="Find a building to triage"
        sub="Search by address, ZIP, borough, neighborhood, building name, or borough-block-lot (BBL). Can't find it? Add it and we'll estimate from public datasets."
      />

      <Card className="mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 bg-white/70 rounded-xl border border-[var(--color-evergreen)]/15 px-3">
            <SearchIcon size={18} className="text-[var(--color-ink-soft)]" />
            <input
              value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. 415 E 116th St, 10029, East Harlem, or 1-01686-0028"
              className="flex-1 bg-transparent py-3 outline-none text-[var(--color-ink)] placeholder:text-[var(--color-ink-soft)]/60"
            />
          </div>
          <select value={borough} onChange={(e) => setBorough(e.target.value)}
            className="bg-white/70 border border-[var(--color-evergreen)]/15 rounded-xl px-4 py-3 font-semibold text-[var(--color-evergreen)]">
            <option value="">All boroughs</option>
            {["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"].map((b) => <option key={b}>{b}</option>)}
          </select>
          <button className="btn btn-solar justify-center" onClick={() => setShowAdd((v) => !v)}>
            <Plus size={18} /> Add a building
          </button>
        </div>
      </Card>

      {showAdd && <AddBuildingForm onAdd={async (data) => { await addBuilding(data); nav("/dashboard"); }} onClose={() => setShowAdd(false)} />}

      {results.length === 0 ? (
        <Callout icon={AlertCircle} tone="warn" title="No buildings matched">
          We won't fabricate a dataset match. Try a different search, clear the borough filter, or add the building
          manually — Aero.ai will then estimate from public benchmarks and label everything as estimated.
        </Callout>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {results.map((b) => <BuildingResult key={b.id} building={b} onOpen={() => openBuilding(b)} />)}
        </div>
      )}
    </div>
  );
}

function BuildingResult({ building, onOpen }) {
  const n = neighborhoodById(building.neighborhood_id);
  const pred = predictBuilding(building);
  const band = scoreBand(pred.aero_priority_score);
  const matchTone = building.public_dataset_match_status === "matched" ? "low" : building.public_dataset_match_status === "partial" ? "solar" : "crit";
  return (
    <div className="card p-5 hover:shadow-lg transition-shadow flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-display font-semibold text-[var(--color-evergreen)] leading-tight">{building.building_name || building.address}</h3>
          <div className="flex items-center gap-1 text-sm text-[var(--color-ink-soft)] mt-1">
            <MapPin size={14} /> {building.address} · {building.borough} {building.zip_code}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-display font-semibold text-3xl" style={{ color: band.color }}>{pred.aero_priority_score}</div>
          <div className="text-[0.65rem] uppercase tracking-wide text-[var(--color-ink-soft)] font-semibold">Priority</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4 text-sm">
        <Field label="Type" value={building.property_type} />
        <Field label="Size" value={`${num(building.square_feet)} sf`} />
        <Field label="Built" value={building.year_built || "—"} />
        <Field label="Units" value={building.units ? num(building.units) : "—"} />
        <Field label="Est. EUI" value={`${pred.profile.eui}`} />
        <Field label="CO₂e/yr" value={tons(pred.profile.total_emissions)} />
      </div>

      {n && (
        <div className="mt-4 rounded-xl bg-[var(--color-evergreen)]/4 p-3 text-sm">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-semibold text-[var(--color-evergreen)]">{n.name}</span>
            <div className="flex gap-1.5 flex-wrap">
              <Pill tone={n.hvi >= 4 ? "crit" : "sky"}>Heat: {hviBand(n.hvi)}</Pill>
              <Pill tone={equityScore(n) >= 65 ? "solar" : "default"}>Equity {equityScore(n)}</Pill>
              {n.ej_designated && <Pill tone="solar">EJ area</Pill>}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mt-4">
        <Pill tone={matchTone}>
          {building.public_dataset_match_status === "matched" ? "✓ LL84 dataset match" : building.public_dataset_match_status === "partial" ? "Partial PLUTO match" : "No public match"}
        </Pill>
        <button className="btn btn-primary !py-2 !px-4 text-sm" onClick={onOpen}>Open dashboard <ArrowRight size={15} /></button>
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className="card-tight p-2.5">
      <div className="text-[0.62rem] uppercase tracking-wide text-[var(--color-ink-soft)] font-bold">{label}</div>
      <div className="font-semibold text-[var(--color-evergreen)] text-[0.9rem] mt-0.5 truncate">{value}</div>
    </div>
  );
}

function AddBuildingForm({ onAdd, onClose }) {
  const [f, setF] = useState({
    address: "", building_name: "", borough: "Bronx", zip_code: "",
    property_type: "Multifamily Housing", square_feet: 80000, year_built: 1965,
    units: 90, neighborhood_id: "mott-haven", eui: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const n = neighborhoodById(f.neighborhood_id);
    onAdd({
      ...f,
      square_feet: Number(f.square_feet), year_built: Number(f.year_built), units: Number(f.units),
      eui: f.eui ? Number(f.eui) : undefined,
      latitude: n?.lat, longitude: n?.lng,
      public_dataset_match_status: "partial",
    });
  }

  return (
    <Card className="mb-6 border-[var(--color-solar)]/40">
      <div className="flex items-center gap-2 mb-4"><Building2 size={18} className="text-[var(--color-solar-600)]" /><h3 className="text-lg text-[var(--color-evergreen)]">Add a building</h3><DataTag kind="user" /></div>
      <form onSubmit={submit} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Input label="Address" value={f.address} onChange={set("address")} required placeholder="123 Main St" />
        <Input label="Building name (optional)" value={f.building_name} onChange={set("building_name")} />
        <Input label="ZIP" value={f.zip_code} onChange={set("zip_code")} />
        <Select label="Borough" value={f.borough} onChange={set("borough")} options={["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"]} />
        <Select label="Property type" value={f.property_type} onChange={set("property_type")} options={PROPERTY_TYPE_LIST} />
        <Select label="Neighborhood" value={f.neighborhood_id} onChange={set("neighborhood_id")} options={NEIGHBORHOODS.map((n) => [n.id, `${n.name} (${n.borough})`])} />
        <Input label="Square feet" type="number" value={f.square_feet} onChange={set("square_feet")} />
        <Input label="Year built" type="number" value={f.year_built} onChange={set("year_built")} />
        <Input label="Units" type="number" value={f.units} onChange={set("units")} />
        <Input label="Site EUI (optional, kBtu/sf)" type="number" value={f.eui} onChange={set("eui")} placeholder="leave blank to estimate" />
        <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 mt-1">
          <button type="submit" className="btn btn-primary">Generate Fix First Plan <ArrowRight size={16} /></button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
      <GuardrailNote>Fields you leave blank are estimated from public NYC benchmarks for this property type, vintage, and neighborhood — and labeled “Estimated” throughout.</GuardrailNote>
    </Card>
  );
}

function Input({ label, ...rest }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-[var(--color-ink-soft)]">{label}</span>
      <input {...rest} className="mt-1 w-full bg-white/70 border border-[var(--color-evergreen)]/15 rounded-lg px-3 py-2 outline-none focus:border-[var(--color-evergreen)]/50" />
    </label>
  );
}
function Select({ label, options, ...rest }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-[var(--color-ink-soft)]">{label}</span>
      <select {...rest} className="mt-1 w-full bg-white/70 border border-[var(--color-evergreen)]/15 rounded-lg px-3 py-2 outline-none focus:border-[var(--color-evergreen)]/50">
        {options.map((o) => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}
