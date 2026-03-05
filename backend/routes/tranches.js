const express = require('express');
const router = express.Router();
const db = require('../db');
const { generateSchedule, calcMonthlyPayment } = require('../utils/finance');

// POST /api/tranches/draw
router.post('/draw', (req, res) => {
  const { customer_id, draw_amount_cents, term_months } = req.body;

  if (!customer_id || !draw_amount_cents || !term_months) {
    return res.status(400).json({ error: 'customer_id, draw_amount_cents, term_months are required' });
  }

  if (draw_amount_cents < 5000) {
    return res.status(400).json({ error: 'Minimum draw amount is RM50 (5000 cents)' });
  }

  const customer = db.prepare(`SELECT * FROM customers WHERE customer_id = ?`).get(customer_id);
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  // Check for existing active tranche
  const existingActive = db.prepare(`
    SELECT tranche_id FROM tranches WHERE customer_id = ? AND status = 'ACTIVE' LIMIT 1
  `).get(customer_id);
  if (existingActive) {
    return res.status(400).json({ error: 'Active tranche already exists. Use refuel to top up.' });
  }

  // Check available credit
  const outstandingRow = db.prepare(`
    SELECT COALESCE(SUM(s.total_due), 0) as total
    FROM schedules s
    JOIN tranches t ON s.tranche_id = t.tranche_id
    WHERE t.customer_id = ? AND t.status = 'ACTIVE' AND s.status = 'UPCOMING'
  `).get(customer_id);
  const outstandingCents = outstandingRow.total;
  const availableCents = Math.max(0, customer.approved_limit - outstandingCents);

  if (draw_amount_cents > availableCents) {
    return res.status(400).json({ error: `Draw amount exceeds available credit (${availableCents} cents available)` });
  }

  const draw = db.transaction(() => {
    const feeRate = 0.05;
    const feeAmount = Math.round(draw_amount_cents * feeRate);
    const netDisbursed = draw_amount_cents - feeAmount;
    const now = new Date().toISOString().split('T')[0];

    const tranche = db.prepare(`
      INSERT INTO tranches (
        customer_id, gross_principal, wallet_fee_rate, wallet_fee_amount,
        net_disbursed_to_wallet, refinance_settlement_amount, topup_to_wallet,
        apr, term_months, fee_interest_mode, status, signed_at, disbursed_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, 1800, ?, 'NON_INTEREST_BEARING', 'ACTIVE', ?, ?)
    `).run(customer_id, draw_amount_cents, feeRate, feeAmount, netDisbursed, netDisbursed, term_months, now, now);
    const trancheId = tranche.lastInsertRowid;

    const schedule = generateSchedule(draw_amount_cents, 1800, term_months, now);
    const insertSched = db.prepare(`
      INSERT INTO schedules (tranche_id, period_number, due_date, principal_component, interest_component, fee_component, total_due, status)
      VALUES (?, ?, ?, ?, ?, 0, ?, 'UPCOMING')
    `);
    for (const row of schedule) {
      insertSched.run(trancheId, row.installment_no, row.due_date, row.principal_cents, row.interest_cents, row.total_cents);
    }

    // Credit wallet
    db.prepare(`
      INSERT INTO wallet_transactions (customer_id, amount_cents, description, category, ref_type, ref_id)
      VALUES (?, ?, 'Credit line draw', 'credit', 'DRAW', ?)
    `).run(customer_id, netDisbursed, trancheId);

    const firstDue = schedule[0];
    return {
      tranche_id: trancheId,
      gross_principal: draw_amount_cents,
      fee_amount: feeAmount,
      net_disbursed: netDisbursed,
      monthly_payment_cents: calcMonthlyPayment(draw_amount_cents, 1800, term_months),
      first_due_date: firstDue.due_date,
      term_months,
    };
  });

  try {
    const result = draw();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tranches/refuel
router.post('/refuel', (req, res) => {
  const { customer_id, new_cash_cents, term_months } = req.body;

  if (!customer_id || !new_cash_cents || !term_months) {
    return res.status(400).json({ error: 'customer_id, new_cash_cents, term_months are required' });
  }

  const customer = db.prepare(`SELECT * FROM customers WHERE customer_id = ?`).get(customer_id);
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  const refuel = db.transaction(() => {
    const activeTranche = db.prepare(`
      SELECT * FROM tranches WHERE customer_id = ? AND status = 'ACTIVE' LIMIT 1
    `).get(customer_id);

    if (!activeTranche) throw new Error('No active tranche found. Use draw instead.');

    // Calculate outstanding on active tranche
    const outstandingRow = db.prepare(`
      SELECT COALESCE(SUM(total_due), 0) as total FROM schedules
      WHERE tranche_id = ? AND status = 'UPCOMING'
    `).get(activeTranche.tranche_id);
    const outstandingCents = outstandingRow.total;

    // New gross = outstanding + new cash
    const grossNew = outstandingCents + new_cash_cents;
    if (grossNew > customer.approved_limit) {
      throw new Error(`New gross (${grossNew}) exceeds approved limit (${customer.approved_limit})`);
    }

    // Record internal refinance payment on old tranche
    db.prepare(`
      INSERT INTO payments (tranche_id, amount, method, reference, status)
      VALUES (?, ?, 'INTERNAL_REFINANCE', 'REFUEL', 'SUCCESS')
    `).run(activeTranche.tranche_id, outstandingCents);

    // Mark all old schedules as PAID
    db.prepare(`
      UPDATE schedules SET status = 'PAID' WHERE tranche_id = ? AND status = 'UPCOMING'
    `).run(activeTranche.tranche_id);

    // Close old tranche
    db.prepare(`
      UPDATE tranches SET status = 'CLOSED', closed_at = datetime('now') WHERE tranche_id = ?
    `).run(activeTranche.tranche_id);

    // Create new tranche
    const feeRate = 0.05;
    const feeAmount = Math.round(grossNew * feeRate);
    const netDisbursed = grossNew - feeAmount;
    const topupToWallet = netDisbursed - outstandingCents;
    const now = new Date().toISOString().split('T')[0];

    const newTranche = db.prepare(`
      INSERT INTO tranches (
        customer_id, gross_principal, wallet_fee_rate, wallet_fee_amount,
        net_disbursed_to_wallet, refinance_settlement_amount, topup_to_wallet,
        apr, term_months, fee_interest_mode, status, signed_at, disbursed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1800, ?, 'NON_INTEREST_BEARING', 'ACTIVE', ?, ?)
    `).run(customer_id, grossNew, feeRate, feeAmount, netDisbursed, outstandingCents, topupToWallet, term_months, now, now);
    const newTrancheId = newTranche.lastInsertRowid;

    const schedule = generateSchedule(grossNew, 1800, term_months, now);
    const insertSched = db.prepare(`
      INSERT INTO schedules (tranche_id, period_number, due_date, principal_component, interest_component, fee_component, total_due, status)
      VALUES (?, ?, ?, ?, ?, 0, ?, 'UPCOMING')
    `);
    for (const row of schedule) {
      insertSched.run(newTrancheId, row.installment_no, row.due_date, row.principal_cents, row.interest_cents, row.total_cents);
    }

    // Credit wallet with the top-up portion only (existing balance rolled over, not re-credited)
    db.prepare(`
      INSERT INTO wallet_transactions (customer_id, amount_cents, description, category, ref_type, ref_id)
      VALUES (?, ?, 'Refuel top-up', 'credit', 'REFUEL', ?)
    `).run(customer_id, topupToWallet, newTrancheId);

    const firstDue = schedule[0];
    return {
      tranche_id: newTrancheId,
      gross_principal: grossNew,
      fee_amount: feeAmount,
      net_disbursed: netDisbursed,
      refinance_settlement_amount: outstandingCents,
      topup_to_wallet: topupToWallet,
      monthly_payment_cents: calcMonthlyPayment(grossNew, 1800, term_months),
      first_due_date: firstDue.due_date,
      term_months,
    };
  });

  try {
    const result = refuel();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/tranches/:id/schedule
router.get('/:id/schedule', (req, res) => {
  const { id } = req.params;

  const tranche = db.prepare(`SELECT * FROM tranches WHERE tranche_id = ?`).get(id);
  if (!tranche) return res.status(404).json({ error: 'Tranche not found' });

  const schedules = db.prepare(`
    SELECT * FROM schedules WHERE tranche_id = ? ORDER BY period_number ASC
  `).all(id);

  res.json({ ...tranche, schedules });
});

module.exports = router;
