const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'kpkt.db');

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    approved_limit INTEGER NOT NULL,
    kyc_status TEXT NOT NULL DEFAULT 'VERIFIED',
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tranches (
    tranche_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    gross_principal INTEGER NOT NULL,
    wallet_fee_rate REAL NOT NULL DEFAULT 0.05,
    wallet_fee_amount INTEGER NOT NULL,
    net_disbursed_to_wallet INTEGER NOT NULL,
    refinance_settlement_amount INTEGER NOT NULL DEFAULT 0,
    topup_to_wallet INTEGER NOT NULL DEFAULT 0,
    apr INTEGER NOT NULL DEFAULT 1800,
    term_months INTEGER NOT NULL,
    fee_interest_mode TEXT NOT NULL DEFAULT 'NON_INTEREST_BEARING',
    status TEXT NOT NULL DEFAULT 'DRAFT',
    signed_at TEXT,
    disbursed_at TEXT,
    closed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS schedules (
    schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
    tranche_id INTEGER NOT NULL REFERENCES tranches(tranche_id),
    period_number INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    principal_component INTEGER NOT NULL,
    interest_component INTEGER NOT NULL,
    fee_component INTEGER NOT NULL DEFAULT 0,
    total_due INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'UPCOMING'
  );

  CREATE TABLE IF NOT EXISTS payments (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    tranche_id INTEGER NOT NULL REFERENCES tranches(tranche_id),
    amount INTEGER NOT NULL,
    method TEXT NOT NULL,
    reference TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    received_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS auto_debit_mandates (
    mandate_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    bank TEXT NOT NULL,
    amount_type TEXT NOT NULL,
    fixed_amount INTEGER,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS wallet_transactions (
    txn_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    amount_cents INTEGER NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    merchant TEXT,
    ref_type TEXT,
    ref_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

module.exports = db;
