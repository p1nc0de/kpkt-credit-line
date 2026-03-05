# KPKT Credit Line Prototype

Malaysian revolving credit line demo (Licence No. KPKT-2024-ML-0042).

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/template/kpkt-credit-line?referralCode=p1nc0de)

> **For colleagues:** Click the button above → sign in with GitHub → deploy. You get your own private instance with a fresh database. Takes ~2 minutes.

## What you can test

- **Draw funds** — borrow from your RM10,000 credit line (Aisha's account, pre-seeded)
- **Wallet** — see where the money went; mock daily spending (Grab, Tesco, TNB…)
- **Repay** — FPX mock with countdown, waterfall schedule repayment
- **Refuel** — roll your outstanding balance into a new tranche + draw more cash
- **Auto-debit** — set up e-Mandate (min / full / fixed amount)
- **Manual transfer** — DuitNow copy-paste flow

## Local dev

```bash
npm install
npm run seed   # creates kpkt.db with Aisha + active tranche + 22 wallet txns
npm run dev    # backend :3001 + frontend :5173
```

## Reset your instance

To wipe data and start fresh, just re-run:

```bash
npm run seed
```

This deletes all rows and re-seeds from scratch.

## Stack

- **Frontend:** React + Vite
- **Backend:** Express + better-sqlite3
- **Deployment:** Railway (single service, SQLite on ephemeral disk)
