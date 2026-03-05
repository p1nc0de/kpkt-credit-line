const db = require('./db');
const { generateSchedule } = require('./utils/finance');

// Clear existing data and reset autoincrement counters
db.exec(`
  DELETE FROM auto_debit_mandates;
  DELETE FROM payments;
  DELETE FROM schedules;
  DELETE FROM tranches;
  DELETE FROM wallet_transactions;
  DELETE FROM customers;
  DELETE FROM sqlite_sequence WHERE name IN ('customers','tranches','schedules','payments','auto_debit_mandates','wallet_transactions');
`);

// Insert customer
const customer = db.prepare(`
  INSERT INTO customers (name, approved_limit, kyc_status, status)
  VALUES ('Aisha Binti Rahman', 1000000, 'VERIFIED', 'ACTIVE')
`).run();
const customerId = customer.lastInsertRowid;

// Insert active tranche: gross 500,000 cents (RM5,000), fee 5% = 25,000, net = 475,000
const grossPrincipal = 500000;
const feeRate = 0.05;
const feeAmount = Math.round(grossPrincipal * feeRate);
const netDisbursed = grossPrincipal - feeAmount;
const disbursedAt = '2026-01-05';

const tranche = db.prepare(`
  INSERT INTO tranches (
    customer_id, gross_principal, wallet_fee_rate, wallet_fee_amount,
    net_disbursed_to_wallet, refinance_settlement_amount, topup_to_wallet,
    apr, term_months, fee_interest_mode, status, signed_at, disbursed_at
  ) VALUES (?, ?, ?, ?, ?, 0, ?, 1800, 12, 'NON_INTEREST_BEARING', 'ACTIVE', ?, ?)
`).run(customerId, grossPrincipal, feeRate, feeAmount, netDisbursed, netDisbursed, disbursedAt, disbursedAt);
const trancheId = tranche.lastInsertRowid;

// Generate schedule
const schedule = generateSchedule(grossPrincipal, 1800, 12, disbursedAt);
const insertSched = db.prepare(`
  INSERT INTO schedules (tranche_id, period_number, due_date, principal_component, interest_component, fee_component, total_due, status)
  VALUES (?, ?, ?, ?, ?, 0, ?, ?)
`);
for (let i = 0; i < schedule.length; i++) {
  const row = schedule[i];
  insertSched.run(trancheId, row.installment_no, row.due_date, row.principal_cents, row.interest_cents, row.total_cents, i < 2 ? 'PAID' : 'UPCOMING');
}

// Seed wallet transactions
// Initial disbursement + realistic daily spending over Jan–Feb 2026
const insertTxn = db.prepare(`
  INSERT INTO wallet_transactions (customer_id, amount_cents, description, category, merchant, ref_type, ref_id, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const spending = [
  // Credits
  { amount:  475000, desc: 'Credit line draw',      cat: 'credit',    merchant: 'KPKT Credit',   ref_type: 'DRAW',  ref_id: trancheId, at: '2026-01-05 09:00:00' },
  // Jan spending
  { amount:  -4550,  desc: 'Grab Food',             cat: 'food',      merchant: 'Grab',          ref_type: 'SPEND', ref_id: null,      at: '2026-01-06 12:30:00' },
  { amount:  -12000, desc: 'Tesco groceries',       cat: 'groceries', merchant: 'Tesco',         ref_type: 'SPEND', ref_id: null,      at: '2026-01-08 18:45:00' },
  { amount:  -6800,  desc: 'Petronas petrol',       cat: 'transport', merchant: 'Petronas',      ref_type: 'SPEND', ref_id: null,      at: '2026-01-10 08:15:00' },
  { amount:  -3200,  desc: 'Grab ride',             cat: 'transport', merchant: 'Grab',          ref_type: 'SPEND', ref_id: null,      at: '2026-01-11 09:00:00' },
  { amount:  -8500,  desc: 'Dinner at Makan Place', cat: 'food',      merchant: 'Makan Place',   ref_type: 'SPEND', ref_id: null,      at: '2026-01-12 20:00:00' },
  { amount:  -20000, desc: 'Shopee order',          cat: 'shopping',  merchant: 'Shopee',        ref_type: 'SPEND', ref_id: null,      at: '2026-01-15 14:00:00' },
  { amount:  -5500,  desc: 'McDonald\'s',           cat: 'food',      merchant: 'McDonald\'s',   ref_type: 'SPEND', ref_id: null,      at: '2026-01-17 13:00:00' },
  { amount:  -8500,  desc: 'Uniqlo',                cat: 'shopping',  merchant: 'Uniqlo',        ref_type: 'SPEND', ref_id: null,      at: '2026-01-18 16:30:00' },
  { amount:  -4200,  desc: 'Touch \'n Go reload',  cat: 'transport', merchant: 'Touch \'n Go',  ref_type: 'SPEND', ref_id: null,      at: '2026-01-20 08:00:00' },
  { amount:  -18000, desc: 'TNB electricity bill',  cat: 'bills',     merchant: 'TNB',           ref_type: 'SPEND', ref_id: null,      at: '2026-01-22 10:00:00' },
  { amount:  -3800,  desc: 'Grab Food',             cat: 'food',      merchant: 'Grab',          ref_type: 'SPEND', ref_id: null,      at: '2026-01-24 19:30:00' },
  { amount:  -6200,  desc: 'Guardian pharmacy',     cat: 'health',    merchant: 'Guardian',      ref_type: 'SPEND', ref_id: null,      at: '2026-01-26 15:00:00' },
  { amount:  -9500,  desc: 'Grab Food',             cat: 'food',      merchant: 'Grab',          ref_type: 'SPEND', ref_id: null,      at: '2026-02-01 12:00:00' },
  // Feb spending
  { amount:  -15000, desc: 'Parkson sale',          cat: 'shopping',  merchant: 'Parkson',       ref_type: 'SPEND', ref_id: null,      at: '2026-02-05 14:00:00' },
  { amount:  -7500,  desc: 'Shell petrol',          cat: 'transport', merchant: 'Shell',         ref_type: 'SPEND', ref_id: null,      at: '2026-02-10 07:45:00' },
  { amount:  -22000, desc: 'Valentine\'s dinner',   cat: 'food',      merchant: 'Nobu KL',       ref_type: 'SPEND', ref_id: null,      at: '2026-02-14 20:00:00' },
  { amount:  -4500,  desc: 'Watsons',               cat: 'health',    merchant: 'Watsons',       ref_type: 'SPEND', ref_id: null,      at: '2026-02-17 16:00:00' },
  { amount:  -8800,  desc: 'Grab Food',             cat: 'food',      merchant: 'Grab',          ref_type: 'SPEND', ref_id: null,      at: '2026-02-20 12:30:00' },
  { amount:  -11000, desc: 'Aeon groceries',        cat: 'groceries', merchant: 'Aeon',          ref_type: 'SPEND', ref_id: null,      at: '2026-02-22 17:00:00' },
  { amount:  -5000,  desc: 'Netflix & Spotify',     cat: 'bills',     merchant: 'Subscriptions', ref_type: 'SPEND', ref_id: null,      at: '2026-02-25 00:00:00' },
  { amount:  -6500,  desc: 'Grab ride',             cat: 'transport', merchant: 'Grab',          ref_type: 'SPEND', ref_id: null,      at: '2026-03-01 09:00:00' },
  { amount:  -4200,  desc: 'Starbucks',             cat: 'food',      merchant: 'Starbucks',     ref_type: 'SPEND', ref_id: null,      at: '2026-03-03 08:30:00' },
];

for (const t of spending) {
  insertTxn.run(customerId, t.amount, t.desc, t.cat, t.merchant, t.ref_type, t.ref_id, t.at);
}

const walletBalance = spending.reduce((sum, t) => sum + t.amount, 0);

console.log(`Seeded: customer_id=${customerId}, tranche_id=${trancheId}`);
console.log(`  Approved limit:  RM${(1000000/100).toFixed(2)}`);
console.log(`  Gross principal: RM${(grossPrincipal/100).toFixed(2)}`);
console.log(`  Fee (5%):        RM${(feeAmount/100).toFixed(2)}`);
console.log(`  Net disbursed:   RM${(netDisbursed/100).toFixed(2)}`);
console.log(`  Schedule:        2 PAID, ${schedule.length - 2} UPCOMING`);
console.log(`  Wallet balance:  RM${(walletBalance/100).toFixed(2)} (${spending.length - 1} transactions)`);
