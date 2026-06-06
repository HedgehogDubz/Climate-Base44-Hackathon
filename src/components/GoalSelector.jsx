import * as Icons from "lucide-react";
import { GOALS } from "../lib/recommendations.js";
import { useApp } from "../store/AppContext.jsx";
import { classNames } from "../lib/format.js";

export default function GoalSelector({ compact }) {
  const { goals, setGoals } = useApp();

  function toggle(id) {
    if (id === "all") return setGoals(["all"]);
    let next = goals.includes("all") ? [] : [...goals];
    next = next.includes(id) ? next.filter((g) => g !== id) : [...next, id];
    setGoals(next.length ? next : ["all"]);
  }

  return (
    <div className={classNames("flex flex-wrap gap-2", compact && "text-sm")}>
      {GOALS.map((g) => {
        const Icon = Icons[g.icon] || Icons.Target;
        const active = goals.includes(g.id) || (g.id === "all" && goals.includes("all"));
        return (
          <button key={g.id} onClick={() => toggle(g.id)}
            className={classNames(
              "flex items-center gap-1.5 rounded-full border font-semibold transition-all",
              compact ? "px-3 py-1.5 text-[0.82rem]" : "px-4 py-2 text-sm",
              active
                ? "bg-[var(--color-evergreen)] text-[var(--color-paper)] border-[var(--color-evergreen)] shadow-sm"
                : "bg-white/60 text-[var(--color-ink-soft)] border-[var(--color-evergreen)]/15 hover:border-[var(--color-evergreen)]/40"
            )}>
            <Icon size={15} /> {g.label}
          </button>
        );
      })}
    </div>
  );
}
