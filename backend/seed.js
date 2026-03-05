const db = require('./db');
const { generateSchedule } = require('./utils/finance');

// Clear existing data and reset autoincrement counters
db.exec(`
  DELETE FROM auto_debit_mandates;
  DELETE FROM payments;
  DELETE FROM schedules;
  DELETE FROM tranches;
  DELETE FROM customers;
  DELETE FROM sqlite_sequence WHERE name IN ('customers','tranches','schedules','payments','auto_debit_mandates');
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

// Generate schedule on gross principal (fee is non-interest-bearing, not added to amortisation)
const schedule = generateSchedule(grossPrincipal, 1800, 12, disbursedAt);

const insertSched = db.prepare(`
  INSERT INTO schedules (tranche_id, period_number, due_date, principal_component, interest_component, fee_component, total_due, status)
  VALUES (?, ?, ?, ?, ?, 0, ?, ?)
`);

for (let i = 0; i < schedule.length; i++) {
  const row = schedule[i];
  const status = i < 2 ? 'PAID' : 'UPCOMING';
  insertSched.run(trancheId, row.installment_no, row.due_date, row.principal_cents, row.interest_cents, row.total_cents, status);
}

console.log(`Seeded: customer_id=${customerId}, tranche_id=${trancheId}`);
console.log(`  Approved limit: RM${(1000000 / 100).toFixed(2)}`);
console.log(`  Gross principal: RM${(grossPrincipal / 100).toFixed(2)}`);
console.log(`  Fee (5%): RM${(feeAmount / 100).toFixed(2)}`);
console.log(`  Net disbursed: RM${(netDisbursed / 100).toFixed(2)}`);
console.log(`  Schedule: 2 PAID, ${schedule.length - 2} UPCOMING`);
