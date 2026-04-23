import { ManualCalculator } from "./components/ManualCalculator";
import { ForecastPanel } from "./components/ForecastPanel";

export function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 px-6 py-4">
        <h1 className="text-xl font-semibold">DAO View</h1>
        <p className="text-sm text-slate-400">Nervos DAO deposit tracker</p>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-8">
        <ManualCalculator />
        <ForecastPanel />
      </main>
    </div>
  );
}
