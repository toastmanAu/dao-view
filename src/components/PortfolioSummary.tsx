import { shannonsToCkb } from "../lib/dao/math";
import type { PortfolioSummary as Summary } from "../lib/dao/portfolio";

interface Props {
  summary: Summary;
  totalEntries: number;
}

export function PortfolioSummary({ summary, totalEntries }: Props) {
  const stillLoading = summary.loadedCount < totalEntries;
  const loadingHint = stillLoading
    ? `${summary.loadedCount}/${totalEntries} loaded`
    : null;

  return (
    <div className="rounded border border-slate-800 bg-slate-900/30 p-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Deposits" value={`${totalEntries}`} hint={summarizeMix(summary)} />
        <Stat
          label="Total deposited"
          value={`${formatCkb(summary.totalDeposited)} CKB`}
          hint={loadingHint}
        />
        <Stat
          label="Total accrued"
          value={`+${formatCkb(summary.totalAccrued)} CKB`}
          valueClass="text-emerald-400"
          hint={loadingHint}
        />
      </div>
    </div>
  );
}

interface StatProps {
  label: string;
  value: string;
  hint?: string | null;
  valueClass?: string;
}

function Stat({ label, value, hint, valueClass }: StatProps) {
  return (
    <div className="space-y-0.5">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`font-mono text-sm ${valueClass ?? "text-slate-100"}`}>{value}</div>
      {hint && <div className="text-[10px] text-slate-500">{hint}</div>}
    </div>
  );
}

function summarizeMix(summary: Summary): string | null {
  if (summary.loadedCount === 0) return null;
  if (summary.phase1Count === 0) return `${summary.accruingCount} accruing`;
  if (summary.accruingCount === 0) return `${summary.phase1Count} phase-1`;
  return `${summary.accruingCount} accruing, ${summary.phase1Count} phase-1`;
}

/**
 * Display CKB with thousands separators and 4 fractional digits. The exact
 * shannon-precision string from `shannonsToCkb` is overkill for a header
 * stat — readers want a glanceable number.
 */
function formatCkb(shannons: bigint): string {
  const exact = shannonsToCkb(shannons);
  const [whole, frac = ""] = exact.split(".");
  const grouped = (whole ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const truncated = frac.slice(0, 4).padEnd(4, "0");
  return `${grouped}.${truncated}`;
}
