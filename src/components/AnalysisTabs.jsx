import { NavLink } from "react-router-dom";
import { useApp } from "../store/AppContext.jsx";
import { LayoutDashboard, ListChecks, PiggyBank, FileText, ChevronDown } from "lucide-react";
import { classNames } from "../lib/format.js";

const TABS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/plan", label: "Fix First Plan", icon: ListChecks },
  { to: "/budget", label: "Budget Simulator", icon: PiggyBank },
  { to: "/report", label: "Report", icon: FileText },
];

export default function AnalysisTabs() {
  const { activeBuilding, buildings, setActiveBuildingId } = useApp();
  if (!activeBuilding) return null;
  return (
    <div className="card-tight p-2.5 mb-6 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => classNames(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors",
              isActive ? "bg-[var(--color-evergreen)] text-[var(--color-paper)]" : "text-[var(--color-ink-soft)] hover:bg-[var(--color-evergreen)]/8"
            )}>
            <Icon size={15} /> {label}
          </NavLink>
        ))}
      </div>
      <div className="relative shrink-0">
        <select
          value={activeBuilding.id}
          onChange={(e) => setActiveBuildingId(e.target.value)}
          className="appearance-none bg-white/70 border border-[var(--color-evergreen)]/15 rounded-lg pl-3 pr-9 py-2 text-sm font-semibold text-[var(--color-evergreen)] max-w-[260px] cursor-pointer">
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>{b.building_name || b.address}</option>
          ))}
        </select>
        <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--color-ink-soft)]" />
      </div>
    </div>
  );
}
