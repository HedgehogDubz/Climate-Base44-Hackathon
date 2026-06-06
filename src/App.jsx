import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Search from "./pages/Search.jsx";
import Upload from "./pages/Upload.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import FixFirstPlan from "./pages/FixFirstPlan.jsx";
import BudgetSimulator from "./pages/BudgetSimulator.jsx";
import Portfolio from "./pages/Portfolio.jsx";
import MapView from "./pages/MapView.jsx";
import Copilot from "./pages/Copilot.jsx";
import Report from "./pages/Report.jsx";
import { useApp } from "./store/AppContext.jsx";

export default function App() {
  const { ready } = useApp();
  return (
    <Layout>
      {!ready ? (
        <div className="min-h-[60vh] grid place-items-center text-[var(--color-ink-soft)]">
          <div className="text-center">
            <div className="w-10 h-10 rounded-full border-3 border-[var(--color-evergreen)]/20 border-t-[var(--color-evergreen)] animate-spin mx-auto mb-3" />
            Loading public datasets…
          </div>
        </div>
      ) : (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/plan" element={<FixFirstPlan />} />
          <Route path="/budget" element={<BudgetSimulator />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/map" element={<MapView />} />
          <Route path="/copilot" element={<Copilot />} />
          <Route path="/report" element={<Report />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </Layout>
  );
}
