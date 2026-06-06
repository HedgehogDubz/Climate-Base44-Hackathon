import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { UploadCloud, FileText, Sparkles, AlertCircle, ArrowRight, Wand2, CheckCircle2 } from "lucide-react";
import { FILE_CATEGORIES, detectCategory, simulateExtraction } from "../lib/extraction.js";
import { UploadedFiles, ExtractedBuildingData } from "../lib/entities.js";
import { useApp } from "../store/AppContext.jsx";
import { neighborhoodById } from "../lib/datasets.js";
import { SectionHeading, Card, DataTag, ConfidenceBadge, Callout, GuardrailNote, Bar, Pill } from "../components/ui.jsx";
import { classNames } from "../lib/format.js";

const SAMPLE_FILES = [
  "ConEd_utility_bill_Mar2026.pdf",
  "LL84_benchmarking_report_2025.pdf",
  "boiler_maintenance_log_Q1.xlsx",
  "retrofit_proposal_ESCO_draft.pdf",
];

export default function Upload() {
  const [category, setCategory] = useState("Auto-detect");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef();
  const { addBuilding } = useApp();
  const nav = useNavigate();

  async function process(name) {
    if (!name) return;
    setBusy(true);
    setFileName(name);
    // simulate AI extraction latency
    await new Promise((r) => setTimeout(r, 650));
    const cat = category === "Auto-detect" ? detectCategory(name) : category;
    const extraction = simulateExtraction(name, cat);
    const fileRow = await UploadedFiles.create({
      file_name: name, file_type: name.split(".").pop(), file_category: cat,
      upload_date: new Date().toISOString(), extraction_status: "complete",
      confidence_score: extraction.confidence_score,
    });
    await ExtractedBuildingData.bulkCreate(
      extraction.fields.map((f) => ({
        file_id: fileRow.id, field_name: f.field_name, extracted_value: f.extracted_value,
        source_location: f.source_location, confidence_score: f.confidence_score,
        is_user_confirmed: false, provenance: f.provenance,
      }))
    );
    setResult({ ...extraction, detectedCategory: cat });
    setBusy(false);
  }

  function onPick(e) {
    const f = e.target.files?.[0];
    if (f) process(f.name);
  }
  function onDrop(e) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) process(f.name);
  }

  async function generatePlan() {
    // Best-effort: build a building record from extracted fields, fall back to estimates.
    const get = (name) => result.fields.find((f) => f.field_name === name)?.extracted_value;
    const numFrom = (s) => (s ? Number(String(s).replace(/[^\d.]/g, "")) : undefined);
    const n = neighborhoodById("east-harlem");
    const created = await addBuilding({
      address: get("Building address") || fileName,
      borough: get("Borough") || "Manhattan",
      zip_code: get("ZIP code") || n.zip,
      property_type: get("Property type") || "Multifamily Housing",
      square_feet: numFrom(get("Square footage")) || 96000,
      year_built: numFrom(get("Year built")) || 1955,
      eui: numFrom(get("Energy Use Intensity")),
      energy_star_score: numFrom(get("ENERGY STAR score")),
      neighborhood_id: "east-harlem",
      latitude: n.lat, longitude: n.lng,
      public_dataset_match_status: "partial",
      _from_upload: fileName,
    });
    nav("/dashboard");
  }

  return (
    <div>
      <SectionHeading
        eyebrow="Upload Analyzer"
        title="Upload almost any building document"
        sub="Utility bills, benchmarking reports, audits, maintenance logs, invoices, retrofit proposals, photos, or messy mixed documents. Aero.ai extracts what it can and clearly labels every field's source and confidence."
      />

      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6">
        <div>
          <Card>
            <label className="text-xs font-semibold text-[var(--color-ink-soft)]">File category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="mt-1 mb-4 w-full bg-white/70 border border-[var(--color-evergreen)]/15 rounded-lg px-3 py-2.5 font-semibold text-[var(--color-evergreen)]">
              <option>Auto-detect</option>
              {FILE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>

            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={classNames(
                "rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors",
                drag ? "border-[var(--color-solar)] bg-[var(--color-solar-100)]/50" : "border-[var(--color-evergreen)]/25 hover:border-[var(--color-evergreen)]/50 bg-white/40"
              )}>
              <UploadCloud size={36} className="mx-auto text-[var(--color-evergreen-300)] mb-3" />
              <p className="font-semibold text-[var(--color-evergreen)]">Drop a file or click to browse</p>
              <p className="text-xs text-[var(--color-ink-soft)] mt-1">PDF · CSV · Excel · images · text — up to messy mixed docs</p>
              <input ref={inputRef} type="file" className="hidden" onChange={onPick}
                accept=".pdf,.csv,.xlsx,.xls,.txt,.png,.jpg,.jpeg" />
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold text-[var(--color-ink-soft)] mb-2">Or try a sample document:</div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_FILES.map((s) => (
                  <button key={s} onClick={() => process(s)} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--color-evergreen)]/8 text-[var(--color-evergreen)] hover:bg-[var(--color-evergreen)]/15">
                    <FileText size={13} /> {s}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Callout icon={Sparkles} tone="info" title="What we extract">
            <span className="text-xs">Address · BBL · square footage · property type · units · electricity / gas / steam / oil usage · monthly & annual cost · ENERGY STAR · emissions · HVAC & boiler type · fuel source · equipment age · maintenance issues · insulation/window/roof notes · solar info · tenant comfort complaints — even when scattered through the document.</span>
          </Callout>
        </div>

        <div>
          {busy && (
            <Card className="flex items-center gap-4">
              <Wand2 className="text-[var(--color-solar-600)] animate-pulse" />
              <div>
                <div className="font-semibold text-[var(--color-evergreen)]">Reading “{fileName}”…</div>
                <div className="text-sm text-[var(--color-ink-soft)]">Detecting category, extracting fields, scoring confidence.</div>
              </div>
            </Card>
          )}

          {!busy && !result && (
            <Card className="text-center py-16 text-[var(--color-ink-soft)]">
              <FileText size={36} className="mx-auto text-[var(--color-evergreen-300)] mb-3" />
              Your extraction summary will appear here.
            </Card>
          )}

          {!busy && result && (
            <div className="space-y-4">
              <Card>
                <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <div>
                    <div className="eyebrow">Extraction summary</div>
                    <h3 className="text-xl text-[var(--color-evergreen)]">{fileName}</h3>
                  </div>
                  <div className="text-right">
                    <Pill tone="sky">{category === "Auto-detect" ? `Auto: ${result.detectedCategory}` : result.detectedCategory}</Pill>
                  </div>
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-sm text-[var(--color-ink-soft)]">Overall confidence</span>
                  <div className="flex-1"><Bar value={result.confidence_score} color={result.confidence_score >= 78 ? "var(--color-risk-low)" : result.confidence_score >= 60 ? "var(--color-solar)" : "var(--color-risk-crit)"} /></div>
                  <ConfidenceBadge score={result.confidence_score} />
                </div>

                <div className="divide-y divide-[var(--color-evergreen)]/8">
                  {result.fields.map((f, i) => (
                    <div key={i} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[var(--color-evergreen)]">{f.field_name}</span>
                          <DataTag kind={f.provenance} />
                        </div>
                        <div className="text-sm text-[var(--color-ink)] mt-0.5">{f.extracted_value}</div>
                        <div className="text-[0.7rem] text-[var(--color-ink-soft)] mt-0.5">Source: {f.source_location}</div>
                      </div>
                      <div className="shrink-0 w-20">
                        <div className="text-[0.65rem] text-[var(--color-ink-soft)] text-right mb-1">{f.confidence_score}%</div>
                        <Bar value={f.confidence_score} height={5} color={f.confidence_score >= 78 ? "var(--color-risk-low)" : f.confidence_score >= 60 ? "var(--color-solar)" : "var(--color-risk-crit)"} />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {result.missing.length > 0 && (
                <Callout icon={AlertCircle} tone="warn" title="Missing fields — we'll ask only for the minimum">
                  We couldn't find: <strong>{result.missing.join(", ")}</strong>. These will be estimated from public
                  benchmarks (and labeled “Estimated”), or you can confirm them on the dashboard.
                </Callout>
              )}

              <button onClick={generatePlan} className="btn btn-primary w-full justify-center text-base !py-3.5">
                <CheckCircle2 size={18} /> Generate Fix First Plan <ArrowRight size={18} />
              </button>
              <GuardrailNote>Extracted data is treated as user-provided once you confirm it. Aero.ai never exposes tenant-level private data, and low-confidence fields are flagged before they affect recommendations.</GuardrailNote>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
