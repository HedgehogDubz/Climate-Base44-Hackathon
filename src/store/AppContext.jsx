import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { Buildings } from "../lib/entities.js";
import { ensureSeeded } from "../lib/seed.js";
import { predictBuilding } from "../lib/mlService.js";
import { generateRecommendations } from "../lib/recommendations.js";

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [buildings, setBuildings] = useState([]);
  const [activeBuildingId, setActiveBuildingId] = useState(null);
  const [goals, setGoals] = useState(["all"]);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const rows = await Buildings.list("-created_at");
    setBuildings(rows);
    return rows;
  }, []);

  useEffect(() => {
    (async () => {
      await ensureSeeded();
      const rows = await refresh();
      // default active building = first matched one (a justice-priority site)
      if (rows.length && !activeBuildingId) {
        const def = rows.find((b) => b.neighborhood_id === "east-harlem") || rows[0];
        setActiveBuildingId(def.id);
      }
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeBuilding = useMemo(
    () => buildings.find((b) => b.id === activeBuildingId) || null,
    [buildings, activeBuildingId]
  );

  const prediction = useMemo(
    () => (activeBuilding ? predictBuilding(activeBuilding) : null),
    [activeBuilding]
  );

  const recommendations = useMemo(
    () => (activeBuilding && prediction ? generateRecommendations(activeBuilding, prediction, goals) : []),
    [activeBuilding, prediction, goals]
  );

  const addBuilding = useCallback(async (data) => {
    const created = await Buildings.create(data);
    await refresh();
    setActiveBuildingId(created.id);
    return created;
  }, [refresh]);

  const value = {
    ready, buildings, refresh,
    activeBuilding, activeBuildingId, setActiveBuildingId,
    goals, setGoals,
    prediction, recommendations,
    addBuilding,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used within AppProvider");
  return v;
}
