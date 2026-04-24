<p align="center">
  <img src="public/logo.png" alt="DAO View" width="128" />
</p>

<h1 align="center">DAO View</h1>

<p align="center">
  <b>Nervos DAO deposit tracker.</b><br/>
  See exactly how much your deposits have accrued. Forecast forward with the real protocol math.
</p>

<p align="center">
  <a href="https://daoview.org"><b>daoview.org</b></a>
</p>

<p align="center">
  <img src="images/dvScreen.png" alt="DAO View on mobile showing a tracked deposit accruing compensation" width="320" />
</p>

---

## What it does

- **Track deposits without signing.** Paste a transaction hash + output index, get every deposit cell in that transaction with current accrued compensation. No wallet connection required for read-only lookups.
- **Auto-discover under JoyID.** Connect with JoyID and the app scans the lock for live DAO deposit cells, auto-populating the registry.
- **Local-first registry.** Labels and bookmarks live in `localStorage` — zero friction, zero network writes for managing your own list.
- **Forecast future accrual.** Projects compensation forward to any target date using the exact CKB AR update rule per epoch, not a linearised APY.
- **Exact RFC-0023 math.** All compensation calculations use BigInt arithmetic; never `Number`. Auditable, byte-for-byte, against the protocol RFC.
- **Mobile-first UI.** Responsive layout, iOS Safari quirks handled, JoyID connect flow detects mobile and uses the same-device passkey path.

## Status

**v1 — shipped.** Read-only deposit tracking + forecast. See the [roadmap](#roadmap) for what's deferred.

## Use

Open **[daoview.org](https://daoview.org)** — no install needed.

1. **Lookup mode.** Paste a DAO deposit transaction hash and output index. The app fetches the cell, its deposit-time header, and the tip header, then shows current compensation and max-withdrawable.
2. **Manual calculator.** Have the raw numbers from somewhere else? Paste total/occupied capacity and `AR_m` / `AR_n` directly. Useful for auditing or cross-checking.
3. **Forecast panel.** Pick a target date; the app compounds AR forward from the current chain tip using the protocol's per-epoch update rule.
4. **Connect JoyID** (optional) to auto-detect every DAO deposit under your lock and add them to the local registry with labels.

## Build locally

```bash
git clone https://github.com/toastmanAu/dao-view.git
cd dao-view
npm install
cp .env.example .env.local   # then edit VITE_JOYID_RELAY_URL
npm run dev                  # http://localhost:5174
npm test                     # Vitest
npm run typecheck            # tsc --noEmit
npm run build                # production build → dist/
```

### ⚠ Pre-release dependency

JoyID auth uses [`@byterent/joyid-connect`](https://github.com/toastmanAu/joyid-ckb-connector), a custom CCC connector that works around Chrome/Linux caBLE flakiness with a Cloudflare Worker redirect-relay. That package is currently referenced by relative path (`file:../joyid-ckb-connector/...`) until it ships to npm. If you're cloning this repo standalone, expect `npm install` to fail on that dep — clone the connector repo as a sibling directory first.

### JoyID relay Worker

The desktop redirect-relay flow needs a small Cloudflare Worker (phone→PC handshake bridge). Deploy your own from [`@byterent/joyid-relay`](https://github.com/toastmanAu/joyid-ckb-connector) and set `VITE_JOYID_RELAY_URL` in `.env.local`. Mobile skips this path entirely — it uses JoyID's same-device redirect.

## Architecture

```
src/
  lib/
    dao/        RFC-0023 math + types (pure, no deps)
    ckb/        @ckb-ccc client + deposit lookup
    registry/   local-first storage, CKBFS sync (v2)
    joyid/      mobile/desktop detection + storage key
    settings/   custom RPC endpoints per network
  components/   React UI
```

**Stack:** Vite + React 18 + TypeScript + Tailwind + Vitest.
**Chain access:** [`@ckb-ccc/core`](https://github.com/ckb-devrel/ccc).
**Identity:** JoyID via the custom redirect-relay connector (desktop) or same-device passkey flow (mobile).
**Storage:** browser `localStorage`; opt-in CKBFS file sync is planned for v2.

## RFC-0023 math

For a DAO deposit cell with total capacity `c_t` and occupied capacity `c_o`, deposited at a block with accumulated rate `AR_m` and viewed at a block with rate `AR_n`:

```
counted          = c_t − c_o
compensation     = counted × AR_n / AR_m − counted
max_withdrawable = c_t + compensation
```

Implemented in [`src/lib/dao/math.ts`](src/lib/dao/math.ts). Everything is `BigInt` — floating-point is a shannon-level footgun.

Reference: [RFC-0023 — DAO deposit/withdraw](https://github.com/nervosnetwork/rfcs/blob/master/rfcs/0023-dao-deposit-withdraw/0023-dao-deposit-withdraw.md).

## Forecast model

Future AR is compounded epoch-by-epoch using the exact CKB update rule:

```
AR_{i+1} = AR_i × (1 + S / free_capacity_i)
```

where `S` is per-epoch issuance (primary halves every 4-year era, secondary constant) and `free_capacity_i` is observed-occupied held flat.

**Why not a fixed APY?** APY is an artefact of the protocol, not an input. Linearising it throws away the halving every era.

**Horizon guidance:** under ~4 years tracks reality closely. Beyond that, the occupied-capacity-held-flat assumption drifts with real network growth — the UI flags this.

Implemented in [`src/lib/dao/forecast.ts`](src/lib/dao/forecast.ts) with constants in [`src/lib/dao/issuance.ts`](src/lib/dao/issuance.ts).

## Roadmap

**Shipped (v1)**

- [x] Manual calculator with exact RFC-0023 math
- [x] Lookup by transaction hash + output index
- [x] Forecast with per-epoch compounding
- [x] JoyID login (desktop redirect-relay + mobile same-device)
- [x] Local registry with labels
- [x] Auto-detect deposits under connected JoyID lock
- [x] Mobile-first responsive UI

**Deferred (v2+)**

- [ ] Phase-1 withdrawal transaction construction
- [ ] Phase-2 unlock transaction construction
- [ ] CKBFS sync of registry (round-trip JSON to a JoyID-locked file)
- [ ] Signed registry updates
- [ ] Export / import
- [ ] Portfolio summary across all tracked deposits

## Security

This app reads chain state today. Once withdrawal transaction construction lands in v2, it handles real value — at which point every transaction-construction path goes through the same review gate as other financial code (fee estimation, witness sizing, molecule layout, lock-script compatibility).

**Never assume a transaction hash alone identifies a deposit** — a single transaction can contain multiple DAO deposit cells per RFC-0023. The lookup API here always takes `tx_hash + output_index`.

If you spot a security issue, please open a GitHub issue or reach out before disclosing publicly.

## Deploy your own

The app is a static SPA — any CDN works. daoview.org runs on Cloudflare Pages:

```bash
npm run build
CLOUDFLARE_API_TOKEN=<token> wrangler pages deploy dist --project-name=<your-project>
```

Environment variables at build time:

| Variable | Default | Purpose |
|---|---|---|
| `VITE_JOYID_RELAY_URL` | `https://dao-view-relay.example.workers.dev` | Your deployed JoyID relay Worker URL |
| `VITE_APP_ICON_URL` | `https://daoview.org/logo.png` | Public HTTPS icon shown on JoyID's phone auth screen and in CCC's wallet picker |

## Built on

- [Nervos CKB](https://www.nervos.org/) — the Common Knowledge Base blockchain
- [CCC](https://github.com/ckb-devrel/ccc) — Common Chains Connector
- [JoyID](https://joy.id/) — passkey-based wallet

## License

[MIT](LICENSE) © Phill
