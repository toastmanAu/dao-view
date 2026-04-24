import { useEffect, useMemo, useState } from "react";
import { ckbToShannons, shannonsToCkb, computeDaoAccrual } from "../lib/dao/math";
import { forecastAr, dateToEpoch } from "../lib/dao/forecast";
import type { DaoDepositInfo } from "../lib/ckb/types";

interface FormState {
  currentAr: string;
  currentEpoch: string;
  observedOccupiedCkb: string;
  snapshotIso: string;
  depositAr: string;
  totalCkb: string;
  occupiedCkb: string;
  targetDateIso: string;
}

const DEFAULT_STATE: FormState = {
  currentAr: "",
  currentEpoch: "",
  observedOccupiedCkb: "",
  snapshotIso: new Date().toISOString().slice(0, 16),
  depositAr: "",
  totalCkb: "",
  occupiedCkb: "102",
  targetDateIso: "",
};

interface Props {
  prefill?: DaoDepositInfo | null;
}

export function ForecastPanel({ prefill }: Props) {
  const [form, setForm] = useState<FormState>(DEFAULT_STATE);

  useEffect(() => {
    if (!prefill) return;
    setForm((prev) => ({
      ...prev,
      currentAr: prefill.tipHeader.ar.toString(),
      currentEpoch: prefill.tipHeader.epochNumber.toString(),
      observedOccupiedCkb: shannonsToCkb(prefill.tipHeader.occupiedCapacity),
      snapshotIso: new Date(prefill.tipHeader.timestamp).toISOString().slice(0, 16),
      depositAr: prefill.depositHeader.ar.toString(),
      totalCkb: shannonsToCkb(prefill.totalCapacity),
      occupiedCkb: shannonsToCkb(prefill.occupiedCapacity),
    }));
  }, [prefill]);

  const result = useMemo(() => {
    try {
      const allFilled = Object.values(form).every((v) => v.trim() !== "");
      if (!allFilled) return null;

      const currentAr = BigInt(form.currentAr);
      const currentEpoch = BigInt(form.currentEpoch);
      const observedOccupied = ckbToShannons(Number.parseFloat(form.observedOccupiedCkb));
      const snapshotMs = new Date(form.snapshotIso).getTime();
      const targetDate = new Date(form.targetDateIso);
      const depositAr = BigInt(form.depositAr);
      const totalCapacity = ckbToShannons(Number.parseFloat(form.totalCkb));
      const occupiedCapacity = ckbToShannons(Number.parseFloat(form.occupiedCkb));

      if (Number.isNaN(snapshotMs) || Number.isNaN(targetDate.getTime())) {
        return { error: "invalid date" };
      }

      const targetEpoch = dateToEpoch(targetDate, currentEpoch, snapshotMs);
      const projectedAr = forecastAr({
        fromAr: currentAr,
        fromEpoch: currentEpoch,
        toEpoch: targetEpoch,
        observedOccupied,
      });

      const accrual = computeDaoAccrual({
        totalCapacity,
        occupiedCapacity,
        depositAr,
        targetAr: projectedAr,
      });

      return { targetEpoch, projectedAr, accrual };
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }, [form]);

  const update = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  return (
    <section className="mt-12 space-y-6 border-t border-slate-800 pt-8">
      <div>
        <h2 className="text-lg font-semibold">Forecast</h2>
        <p className="max-w-2xl text-sm text-slate-400">
          Projects AR forward from the chain tip using the exact CKB AR update rule
          <code className="ml-1 text-slate-300">AR × (1 + S / free_capacity)</code> per epoch.
          Occupied stays flat at the observed tip value — longer horizons drift with real network growth.
        </p>
      </div>

      <Group title="Chain snapshot">
        <Field label="Current AR" value={form.currentAr} onChange={update("currentAr")} placeholder="20000000000000000000" mono />
        <Field label="Current epoch" value={form.currentEpoch} onChange={update("currentEpoch")} placeholder="12000" />
        <Field label="Observed total occupied (CKB)" value={form.observedOccupiedCkb} onChange={update("observedOccupiedCkb")} placeholder="15000000000" />
        <Field label="Snapshot timestamp" type="datetime-local" value={form.snapshotIso} onChange={update("snapshotIso")} />
      </Group>

      <Group title="Your deposit">
        <Field label="Deposit AR (AR_m)" value={form.depositAr} onChange={update("depositAr")} placeholder="10000000000000000000" mono />
        <Field label="Total capacity (CKB)" value={form.totalCkb} onChange={update("totalCkb")} placeholder="10000" />
        <Field label="Occupied capacity (CKB)" value={form.occupiedCkb} onChange={update("occupiedCkb")} placeholder="102" />
      </Group>

      <Group title="Forecast target">
        <Field label="Target date" type="date" value={form.targetDateIso} onChange={update("targetDateIso")} />
      </Group>

      <ResultPanel result={result} />
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-400">{title}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  mono,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  mono?: boolean;
  type?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-slate-300">{label}</span>
      <input
        type={type}
        inputMode={type === "text" ? "decimal" : undefined}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 focus:border-slate-500 focus:outline-none ${
          mono ? "font-mono text-sm" : ""
        }`}
      />
    </label>
  );
}

type ResultState =
  | { targetEpoch: bigint; projectedAr: bigint; accrual: ReturnType<typeof computeDaoAccrual> }
  | { error: string }
  | null;

function ResultPanel({ result }: { result: ResultState }) {
  if (!result) {
    return <p className="text-sm text-slate-500">Fill all fields to see the forecast.</p>;
  }
  if ("error" in result) {
    return <p className="text-sm text-rose-400">Error: {result.error}</p>;
  }
  return (
    <dl className="grid grid-cols-1 gap-2 rounded border border-slate-800 bg-slate-900 p-4 text-sm sm:grid-cols-[max-content_1fr]">
      <dt className="text-slate-400">Target epoch</dt>
      <dd className="font-mono">{result.targetEpoch.toString()}</dd>
      <dt className="text-slate-400">Projected AR at target</dt>
      <dd className="font-mono text-xs">{result.projectedAr.toString()}</dd>
      <dt className="text-slate-400">Counted capacity</dt>
      <dd className="font-mono">{shannonsToCkb(result.accrual.countedCapacity)} CKB</dd>
      <dt className="text-slate-400">Projected compensation</dt>
      <dd className="font-mono text-emerald-400">{shannonsToCkb(result.accrual.compensation)} CKB</dd>
      <dt className="text-slate-400">Projected max withdrawable</dt>
      <dd className="font-mono">{shannonsToCkb(result.accrual.maxWithdrawable)} CKB</dd>
    </dl>
  );
}
