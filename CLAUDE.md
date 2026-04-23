# CLAUDE.md — DAO View

Project-specific guidance for Claude Code working in this repo.

## Purpose

Browser tool for Nervos DAO holders to track deposits and see accrued compensation. Key inputs per deposit: `tx_hash` + `output_index`. Math is deterministic from RFC-0023 given the deposit cell, deposit block header, and target block header.

## Architecture (committed decisions)

- **Identity:** JoyID login + signing. No email, no password store.
- **Registry storage:** local-first (browser `localStorage`) with opt-in CKBFS sync. Users work immediately with zero tx friction; "sync to chain" creates/updates a CKBFS file under their JoyID lock for portability and self-custody.
- **Chain access:** `@ckb-ccc/core`. Public RPC + optional user-supplied endpoint.
- **Accrual math:** hand-rolled in `src/lib/dao/math.ts` from RFC-0023. Independent of CCC for auditability. BigInt throughout — never use `number` for shannon math.
- **Stack:** Vite + React 18 + TypeScript + Tailwind + Vitest.

## v1 scope

- Manual calculator (user pastes capacities + AR values directly)
- Lookup by tx_hash + output_index (derive everything from chain)
- Forecast-by-date (requires an AR estimation approach — see below)
- JoyID login
- Local registry with add/remove/label
- Auto-detect deposits under connected JoyID lock

## Deferred to v2+

- CKBFS sync (round-trip registry JSON to/from a JoyID-locked CKBFS file)
- Signed registry updates
- Phase-1 withdrawal transaction construction
- Phase-2 unlock transaction construction
- Export/import

## Forecast AR model (implemented)

Uses the exact CKB AR update rule `AR_{i+1} = AR_i × (1 + S / free_capacity_i)` per epoch. Protocol constants in `src/lib/dao/issuance.ts`:

- Primary: 16.8B CKB era 0, halves each 4-year era (`ERA_0_PRIMARY_EPOCH_REWARD = 191_780_821_917_808n` shannons/epoch)
- Secondary: 1.344B CKB/yr = 5.376B/era, constant across eras (`SECONDARY_EPOCH_REWARD = 61_369_863_013_698n` shannons/epoch)
- Genesis supply: 33.6B CKB
- Epoch duration target: 14,400s

Forecast compounds forward from a known current AR (chain tip) to the target epoch. Occupied capacity is an observed input, held flat forward — the one unavoidable modelling assumption, called out in the UI. Horizons <4yr track reality closely; beyond that the occupied-flat assumption drifts.

Rejected alternatives (and why):
- **Historical delta extrapolation** — linearizes a compound process; wrong long-term.
- **Fixed APY assumption** — invented, not protocol-derived.

## Coding rules (from ~/.claude/CLAUDE.md)

- Immutability: never mutate in place
- Many small files (<400 lines typical, 800 max)
- Tests first (TDD), 80%+ coverage
- Validate at system boundaries; trust internal code
- BigInt for all shannon and AR math
- Payment/signing code gets security review before merge — CKB script code handles real value

## Project layout

```
src/
  lib/
    dao/           — RFC-0023 math + types (pure, no deps)
    registry/      — local + CKBFS storage (v2)
    joyid/         — JoyID auth (v1)
    ckb/           — CCC client + lookup (v1)
  components/      — React UI
```

## RFC-0023 formula (reference)

```
compensation = (c_t - c_o) × AR_n / AR_m - (c_t - c_o)
             ≡ (c_t - c_o) × (AR_n - AR_m) / AR_m   (equivalent under integer division)

max_withdrawable = counted_capacity + compensation + occupied_capacity
```

Where `c_t` is total capacity, `c_o` is occupied capacity, `AR_m` is AR at deposit block, `AR_n` is AR at target block.

## Security notes

- This tool reads chain state and constructs transactions. Transaction construction for phase-1/phase-2 withdrawal must be reviewed against the same CKB transaction-construction rules as other financial code before shipping.
- Never assume tx hash alone identifies a deposit — a single tx can contain multiple DAO deposit cells (RFC-0023).
