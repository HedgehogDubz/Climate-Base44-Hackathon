import { Link, NavLink, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Search, Upload, Map, Building2, MessageSquareText, FileText,
  Menu, X, Wind, Github,
} from "lucide-react";
import { useApp } from "../store/AppContext.jsx";

const NAV = [
  { to: "/search", label: "Analyze", icon: Search },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/dashboard", label: "Dashboard", icon: Building2 },
  { to: "/portfolio", label: "Portfolio", icon: Building2 },
  { to: "/map", label: "Map", icon: Map },
  { to: "/copilot", label: "Copilot", icon: MessageSquareText },
  { to: "/report", label: "Report", icon: FileText },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-[var(--color-evergreen)] text-[var(--color-paper)] shadow-md group-hover:scale-105 transition-transform">
        <Wind size={19} strokeWidth={2.2} />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[1.35rem] font-semibold tracking-tight text-[var(--color-evergreen)]">
          Aero<span className="text-[var(--color-solar-600)]">.ai</span>
        </span>
      </span>
    </Link>
  );
}

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const { activeBuilding } = useApp();
  const loc = useLocation();
  const onHome = loc.pathname === "/";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 backdrop-blur-md bg-[var(--color-paper)]/82 border-b border-[var(--color-evergreen)]/10">
        <div className="mx-auto max-w-7xl px-5 h-16 flex items-center justify-between gap-4">
          <Brand />
          <nav className="hidden lg:flex items-center gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  "flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[0.92rem] font-semibold transition-colors " +
                  (isActive
                    ? "bg-[var(--color-evergreen)] text-[var(--color-paper)]"
                    : "text-[var(--color-ink-soft)] hover:bg-[var(--color-evergreen)]/8 hover:text-[var(--color-evergreen)]")
                }
              >
                <Icon size={16} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden lg:flex items-center gap-3">
            {activeBuilding && (
              <span className="text-xs text-[var(--color-ink-soft)] max-w-[180px] truncate">
                <span className="pulse-dot inline-block w-2 h-2 rounded-full bg-[var(--color-evergreen-300)] mr-1.5 align-middle" />
                {activeBuilding.building_name || activeBuilding.address}
              </span>
            )}
            <Link to="/search" className="btn btn-solar !py-2 !px-4 text-sm">Start</Link>
          </div>
          <button className="lg:hidden p-2 -mr-2 text-[var(--color-evergreen)]" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <div className="lg:hidden border-t border-[var(--color-evergreen)]/10 bg-[var(--color-paper)] px-5 py-3 grid grid-cols-2 gap-1.5">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  "flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold " +
                  (isActive ? "bg-[var(--color-evergreen)] text-[var(--color-paper)]" : "text-[var(--color-ink-soft)] hover:bg-[var(--color-evergreen)]/8")
                }>
                <Icon size={16} /> {label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main className={onHome ? "" : "mx-auto w-full max-w-7xl px-5 py-8"}>{children}</main>

      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--color-evergreen)]/12 bg-[var(--color-evergreen)] text-[var(--color-paper)]/90">
      <div className="mx-auto max-w-7xl px-5 py-10 grid md:grid-cols-[1.4fr_1fr_1fr] gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Wind size={20} className="text-[var(--color-solar)]" />
            <span className="font-display text-xl font-semibold">Aero.ai</span>
          </div>
          <p className="text-sm text-[var(--color-paper)]/70 max-w-sm leading-relaxed">
            Clean-energy upgrades, prioritized where they protect people most. An AI-powered
            triage platform for NYC buildings, portfolios, and neighborhoods.
          </p>
        </div>
        <div>
          <h4 className="text-[var(--color-solar)] text-sm font-bold mb-3 font-sans tracking-wide">Public datasets</h4>
          <ul className="text-xs space-y-1.5 text-[var(--color-paper)]/70">
            <li>NYC LL84 Benchmarking</li>
            <li>NYC PLUTO / MapPLUTO</li>
            <li>Heat Vulnerability Index</li>
            <li>EPA Emissions Factors · NOAA · Census ACS</li>
          </ul>
        </div>
        <div>
          <h4 className="text-[var(--color-solar)] text-sm font-bold mb-3 font-sans tracking-wide">Built for</h4>
          <ul className="text-xs space-y-1.5 text-[var(--color-paper)]/70">
            <li>Building owners & property managers</li>
            <li>Homeowners & small owners</li>
            <li>NYC agencies & nonprofits</li>
            <li>Community organizations</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--color-paper)]/12">
        <p className="mx-auto max-w-7xl px-5 py-5 text-[0.72rem] leading-relaxed text-[var(--color-paper)]/55">
          <strong className="text-[var(--color-paper)]/75">Disclaimer:</strong> Aero.ai provides decision-support
          estimates based on uploaded information, public datasets, and machine-learning predictions. Results are
          ranges, not guarantees, and are <em>not</em> a substitute for professional engineering, legal, financial,
          or medical advice. Consult licensed engineers, energy auditors, contractors, or legal professionals before
          major investments. Aero.ai does not expose tenant-level private data.
        </p>
      </div>
    </footer>
  );
}
