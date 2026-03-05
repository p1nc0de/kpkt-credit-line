const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/customers/:id
router.get('/:id', (req, res) => {
  const { id } = req.params;

  const customer = db.prepare(`SELECT * FROM customers WHERE customer_id = ?`).get(id);
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  // Active tranche
  const activeTranche = db.prepare(`
    SELECT * FROM tranches WHERE customer_id = ? AND status = 'ACTIVE' LIMIT 1
  `).get(id);

  // Outstanding: sum of all UPCOMING schedule rows across all ACTIVE tranches
  const outstandingRow = db.prepare(`
    SELECT COALESCE(SUM(s.total_due), 0) as total
    FROM schedules s
    JOIN tranches t ON s.tranche_id = t.tranche_id
    WHERE t.customer_id = ? AND t.status = 'ACTIVE' AND s.status = 'UPCOMING'
  `).get(id);
  const outstandingCents = outstandingRow.total;

  const availableCents = Math.max(0, customer.approved_limit - outstandingCents);

  // Next due date and amount
  let nextDueDate = null;
  let nextDueAmountCents = null;
  let isOverdue = false;

  if (activeTranche) {
    const nextDue = db.prepare(`
      SELECT * FROM schedules
      WHERE tranche_id = ? AND status = 'UPCOMING'
      ORDER BY period_number ASC LIMIT 1
    `).get(activeTranche.tranche_id);

    if (nextDue) {
      nextDueDate = nextDue.due_date;
      nextDueAmountCents = nextDue.total_due;
      isOverdue = new Date(nextDue.due_date) < new Date(new Date().toISOString().split('T')[0]);
    }
  }

  // Active mandate
  const mandate = db.prepare(`
    SELECT * FROM auto_debit_mandates WHERE customer_id = ? AND active = 1 LIMIT 1
  `).get(id);

  res.json({
    customer_id: customer.customer_id,
    name: customer.name,
    outstanding_cents: outstandingCents,
    available_cents: availableCents,
    active_tranche_id: activeTranche ? activeTranche.tranche_id : null,
    next_due_date: nextDueDate,
    next_due_amount_cents: nextDueAmountCents,
    is_overdue: isOverdue,
    mandate: mandate || null,
  });
});

module.exports = router;
