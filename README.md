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
cp .env.example .env.local   # then edit VITE_JOYID_RELAY_URL
npm run dev                  # Vite dev server
npm test                     # Vitest
npm run typecheck            # tsc --noEmit
```

### JoyID relay Worker

JoyID login uses `@byterent/joyid-connect` which needs a small Cloudflare
Worker relay (the phone→PC handshake bridge that sidesteps Chrome's flaky
WebAuthn hybrid transport). Deploy your own from
[`@byterent/joyid-relay`](https://github.com/toastmanAu/joyid-ckb-connector)
and set `VITE_JOYID_RELAY_URL` in `.env.local` to the deployed URL. Without
this, the app runs but the Connect JoyID flow will fail to reach the relay.

## References

- [RFC-0023 DAO deposit/withdraw](https://github.com/nervosnetwork/rfcs/blob/master/rfcs/0023-dao-deposit-withdraw/0023-dao-deposit-withdraw.md)
