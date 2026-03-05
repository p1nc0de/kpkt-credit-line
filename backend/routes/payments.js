const express = require('express');
const router = express.Router();
const db = require('../db');

// POST /api/payments/initiate
router.post('/initiate', (req, res) => {
  const { tranche_id, amount_cents, method } = req.body;

  if (!tranche_id || !amount_cents || !method) {
    return res.status(400).json({ error: 'tranche_id, amount_cents, method are required' });
  }

  const tranche = db.prepare(`SELECT * FROM tranches WHERE tranche_id = ?`).get(tranche_id);
  if (!tranche) return res.status(404).json({ error: 'Tranche not found' });

  const reference = `REF-${tranche.customer_id}-${tranche_id}-${Date.now()}`;

  const payment = db.prepare(`
    INSERT INTO payments (tranche_id, amount, method, reference, status)
    VALUES (?, ?, ?, ?, 'PENDING')
  `).run(tranche_id, amount_cents, method, reference);

  res.json({
    payment_id: payment.lastInsertRowid,
    reference,
    amount_cents,
    status: 'PENDING',
  });
});

// POST /api/payments/webhook
router.post('/webhook', (req, res) => {
  const { payment_id, status } = req.body;

  if (!payment_id || !status) {
    return res.status(400).json({ error: 'payment_id and status are required' });
  }

  const payment = db.prepare(`SELECT * FROM payments WHERE payment_id = ?`).get(payment_id);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });

  if (status !== 'success') {
    db.prepare(`UPDATE payments SET status = 'FAILED' WHERE payment_id = ?`).run(payment_id);
    return res.json({ success: false, status: 'FAILED' });
  }

  const apply = db.transaction(() => {
    db.prepare(`UPDATE payments SET status = 'SUCCESS' WHERE payment_id = ?`).run(payment_id);

    // Apply waterfall: mark schedule rows PAID in order until amount exhausted
    const unpaidRows = db.prepare(`
      SELECT * FROM schedules WHERE tranche_id = ? AND status = 'UPCOMING'
      ORDER BY period_number ASC
    `).all(payment.tranche_id);

    let remaining = payment.amount;
    let periodsPaid = 0;

    for (const row of unpaidRows) {
      if (remaining >= row.total_due) {
        db.prepare(`UPDATE schedules SET status = 'PAID' WHERE schedule_id = ?`).run(row.schedule_id);
        remaining -= row.total_due;
        periodsPaid++;
      } else {
        break;
      }
    }

    // Check if tranche is fully paid
    const remaining_schedules = db.prepare(`
      SELECT COUNT(*) as cnt FROM schedules WHERE tranche_id = ? AND status = 'UPCOMING'
    `).get(payment.tranche_id);

    if (remaining_schedules.cnt === 0) {
      db.prepare(`
        UPDATE tranches SET status = 'CLOSED', closed_at = datetime('now') WHERE tranche_id = ?
      `).run(payment.tranche_id);
    }

    return { periods_paid: periodsPaid };
  });

  try {
    const result = apply();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
