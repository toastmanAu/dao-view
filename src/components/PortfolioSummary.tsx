import { shannonsToCkb } from "../lib/dao/math";
import type { PortfolioSummary as Summary } from "../lib/dao/portfolio";

interface Props {
  summary: Summary;
  totalEntries: number;
}

export function PortfolioSummary({ summary, totalEntries }: Props) {
  const stillLoading = summary.loadedCount < totalEntries && totalEntries > 0;
  const loadingHint = stillLoading
    ? `${summary.loadedCount}/${totalEntries} loaded`
    : null;

  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-6">
      <Stat
        label="Deposits"
        value={`${totalEntries}`}
        hint={summarizeMix(summary, totalEntries)}
      />
      <Stat
        label="Total deposited"
        value={formatCkb(summary.totalDeposited)}
        unit="CKB"
        hint={loadingHint}
      />
      <Stat
        label="Total accrued"
        value={`+${formatCkb(summary.totalAccrued)}`}
        unit="CKB"
        valueClass="text-emerald-300"
        hint={loadingHint}
      />
    </div>
  );
}

interface StatProps {
  label: string;
  value: string;
  unit?: string;
  hint?: string | null;
  valueClass?: string;
}

function Stat({ label, value, unit, hint, valueClass }: StatProps) {
  return (
    <div className="min-w-0 space-y-0.5">
      <div className="truncate text-[10px] uppercase tracking-wide text-slate-500 sm:text-xs">
        {label}
      </div>
      <div
        className={`flex min-w-0 items-baseline gap-1 font-mono ${valueClass ?? "text-slate-100"}`}
      >
        <span className="truncate text-base sm:text-lg" title={value}>
          {value}
        </span>
        {unit && (
          <span className="shrink-0 text-[10px] uppercase tracking-wide text-slate-500 sm:text-xs">
            {unit}
          </span>
        )}
      </div>
      {hint && (
        <div className="truncate text-[9px] text-slate-500 sm:text-[10px]">{hint}</div>
      )}
    </div>
  );
}

function summarizeMix(summary: Summary, totalEntries: number): string | null {
  if (totalEntries === 0) return "none yet";
  if (summary.loadedCount === 0) return null;
  if (summary.phase1Count === 0) return `${summary.accruingCount} accruing`;
  if (summary.accruingCount === 0) return `${summary.phase1Count} phase-1`;
  return `${summary.accruingCount} accruing, ${summary.phase1Count} phase-1`;
}

/**
 * Display CKB with thousands separators. Drops fractional digits when the
 * whole-number part is large, so big balances stay readable inside narrow
 * stat columns. Full-precision value is preserved in the title attribute.
 */
function formatCkb(shannons: bigint): string {
  const exact = shannonsToCkb(shannons);
  const [whole, frac = ""] = exact.split(".");
  const grouped = (whole ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  // Adaptive decimals: 4 for small balances, 2 for >999, 0 for >999,999
  const wholeNum = (whole ?? "0").length;
  const fracDigits = wholeNum > 6 ? 0 : wholeNum > 3 ? 2 : 4;
  if (fracDigits === 0) return grouped;
  const truncated = frac.slice(0, fracDigits).padEnd(fracDigits, "0");
  return `${grouped}.${truncated}`;
}
