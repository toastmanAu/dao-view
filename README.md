# DAO View

Nervos DAO deposit tracker. Enter `tx_hash` + `output_index` (or use manual mode) to see accrued compensation and forecast future accrual.

## Status

Early scaffold. v1 focus:
- Manual calculator (exact math from RFC-0023)
- JoyID login
- Lookup mode: deposit outpoint → chain-derived accrual
- Local-first registry with CKBFS sync

## Architecture

Local-first registry with optional CKBFS sync for durable self-custody. See `CLAUDE.md` for the full decision record.

- Identity: JoyID connect + signing
- Chain access: `@ckb-ccc/core`
- Storage: browser `localStorage` with opt-in CKBFS file sync
- Math: RFC-0023 formulas in `src/lib/dao/math.ts`

## Dev

```bash
npm install
npm run dev       # Vite dev server
npm test          # Vitest
npm run typecheck # tsc --noEmit
```

## References

- [RFC-0023 DAO deposit/withdraw](https://github.com/nervosnetwork/rfcs/blob/master/rfcs/0023-dao-deposit-withdraw/0023-dao-deposit-withdraw.md)
