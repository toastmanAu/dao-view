import { useEffect, useMemo, useState } from "react";
import { computeDaoAccrual, ckbToShannons, shannonsToCkb } from "../lib/dao/math";
import type { DaoDepositInfo } from "../lib/ckb/types";

interface FormState {
  totalCkb: string;
  occupiedCkb: string;
  depositAr: string;
  targetAr: string;
}

const DEFAULT_STATE: FormState = {
  totalCkb: "",
  occupiedCkb: "102",
  depositAr: "",
  targetAr: "",
};

interface Props {
  prefill?: DaoDepositInfo | null;
}

export function ManualCalculator({ prefill }: Props) {
  const [form, setForm] = useState<FormState>(DEFAULT_STATE);

  useEffect(() => {
    if (!prefill) return;
    const referenceHeader =
      prefill.status.kind === "phase-1-withdraw" && prefill.withdrawHeader
        ? prefill.withdrawHeader
        : prefill.tipHeader;
    setForm({
      totalCkb: shannonsToCkb(prefill.totalCapacity),
      occupiedCkb: shannonsToCkb(prefill.occupiedCapacity),
      depositAr: prefill.depositHeader.ar.toString(),
      targetAr: referenceHeader.ar.toString(),
    });
  }, [prefill]);

  const result = useMemo(() => {
    try {
      const total = Number.parseFloat(form.totalCkb);
      const occupied = Number.parseFloat(form.occupiedCkb);
      if (!form.totalCkb || !form.occupiedCkb || !form.depositAr || !form.targetAr) {
        return null;
      }
      return computeDaoAccrual({
        totalCapacity: ckbToShannons(total),
        occupiedCapacity: ckbToShannons(occupied),
        depositAr: BigInt(form.depositAr),
        targetAr: BigInt(form.targetAr),
      });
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
        <h2 className="text-lg font-semibold">Accrued-to-date</h2>
        <p className="text-sm text-slate-400">
          Exact RFC-0023 compensation. When a lookup is active, reference AR is tip (or phase-1
          withdraw block if the deposit is already withdrawing).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Total capacity (CKB)" value={form.totalCkb} onChange={update("totalCkb")} placeholder="1000" />
        <Field label="Occupied capacity (CKB)" value={form.occupiedCkb} onChange={update("occupiedCkb")} placeholder="102" />
        <Field label="Deposit AR (AR_m)" value={form.depositAr} onChange={update("depositAr")} placeholder="10000000000000000" mono />
        <Field label="Reference AR (AR_n)" value={form.targetAr} onChange={update("targetAr")} placeholder="10100000000000000" mono />
      </div>

      <ResultPanel result={result} />
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  mono,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-300">{label}</span>
      <input
        inputMode="decimal"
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

type ResultState = ReturnType<typeof computeDaoAccrual> | { error: string } | null;

function ResultPanel({ result }: { result: ResultState }) {
  if (!result) {
    return <p className="text-sm text-slate-500">Enter all four fields to see compensation.</p>;
  }
  if ("error" in result) {
    return <p className="text-sm text-rose-400">Error: {result.error}</p>;
  }
  return (
    <dl className="grid grid-cols-1 gap-2 rounded border border-slate-800 bg-slate-900 p-4 text-sm sm:grid-cols-[max-content_1fr]">
      <dt className="text-slate-400">Counted capacity</dt>
      <dd className="font-mono">{shannonsToCkb(result.countedCapacity)} CKB</dd>
      <dt className="text-slate-400">Compensation earned</dt>
      <dd className="font-mono text-emerald-400">{shannonsToCkb(result.compensation)} CKB</dd>
      <dt className="text-slate-400">Max withdrawable</dt>
      <dd className="font-mono">{shannonsToCkb(result.maxWithdrawable)} CKB</dd>
    </dl>
  );
}
