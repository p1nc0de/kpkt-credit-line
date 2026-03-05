const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/mandates/:customer_id
router.get('/:customer_id', (req, res) => {
  const { customer_id } = req.params;
  const mandate = db.prepare(`
    SELECT * FROM auto_debit_mandates WHERE customer_id = ? AND active = 1 LIMIT 1
  `).get(customer_id);
  res.json(mandate || null);
});

// POST /api/mandates
router.post('/', (req, res) => {
  const { customer_id, bank, amount_type, fixed_amount } = req.body;

  if (!customer_id || !bank || !amount_type) {
    return res.status(400).json({ error: 'customer_id, bank, amount_type are required' });
  }

  // Deactivate existing mandates
  db.prepare(`UPDATE auto_debit_mandates SET active = 0 WHERE customer_id = ?`).run(customer_id);

  const mandate = db.prepare(`
    INSERT INTO auto_debit_mandates (customer_id, bank, amount_type, fixed_amount, active)
    VALUES (?, ?, ?, ?, 1)
  `).run(customer_id, bank, amount_type, fixed_amount || null);

  res.json({
    mandate_id: mandate.lastInsertRowid,
    customer_id,
    bank,
    amount_type,
    fixed_amount: fixed_amount || null,
    active: 1,
  });
});

// DELETE /api/mandates/:customer_id
router.delete('/:customer_id', (req, res) => {
  const { customer_id } = req.params;
  db.prepare(`UPDATE auto_debit_mandates SET active = 0 WHERE customer_id = ?`).run(customer_id);
  res.json({ success: true });
});

module.exports = router;
