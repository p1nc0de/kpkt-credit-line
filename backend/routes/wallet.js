const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/wallet/:customer_id
router.get('/:customer_id', (req, res) => {
  const { customer_id } = req.params;

  const balanceRow = db.prepare(`
    SELECT COALESCE(SUM(amount_cents), 0) as balance
    FROM wallet_transactions WHERE customer_id = ?
  `).get(customer_id);

  const transactions = db.prepare(`
    SELECT * FROM wallet_transactions
    WHERE customer_id = ?
    ORDER BY created_at DESC
    LIMIT 50
  `).all(customer_id);

  res.json({
    customer_id: Number(customer_id),
    balance_cents: balanceRow.balance,
    transactions,
  });
});

// POST /api/wallet/spend  — simulate a spending transaction
router.post('/spend', (req, res) => {
  const { customer_id, amount_cents, description, category, merchant } = req.body;

  if (!customer_id || !amount_cents || !description) {
    return res.status(400).json({ error: 'customer_id, amount_cents, description are required' });
  }

  const balanceRow = db.prepare(`
    SELECT COALESCE(SUM(amount_cents), 0) as balance
    FROM wallet_transactions WHERE customer_id = ?
  `).get(customer_id);

  if (balanceRow.balance < amount_cents) {
    return res.status(400).json({ error: 'Insufficient wallet balance' });
  }

  const txn = db.prepare(`
    INSERT INTO wallet_transactions (customer_id, amount_cents, description, category, merchant, ref_type)
    VALUES (?, ?, ?, ?, ?, 'SPEND')
  `).run(customer_id, -amount_cents, description, category || 'other', merchant || null);

  res.json({
    txn_id: txn.lastInsertRowid,
    balance_cents: balanceRow.balance - amount_cents,
  });
});

module.exports = router;
