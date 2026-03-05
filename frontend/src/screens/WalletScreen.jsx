import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { CUSTOMER_ID } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import { fmtMYR } from '../components/AmountDisplay';

const CATEGORY_META = {
  credit:    { icon: '💰', color: '#0d9488', label: 'Credit' },
  food:      { icon: '🍔', color: '#f59e0b', label: 'Food' },
  groceries: { icon: '🛒', color: '#16a34a', label: 'Groceries' },
  transport: { icon: '🚗', color: '#3b82f6', label: 'Transport' },
  shopping:  { icon: '🛍', color: '#8b5cf6', label: 'Shopping' },
  bills:     { icon: '💡', color: '#64748b', label: 'Bills' },
  health:    { icon: '💊', color: '#ec4899', label: 'Health' },
  other:     { icon: '📦', color: '#94a3b8', label: 'Other' },
};

function fmtDatetime(str) {
  if (!str) return '';
  return new Date(str).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

function groupByDate(transactions) {
  const groups = {};
  for (const t of transactions) {
    const day = t.created_at.split(' ')[0].split('T')[0];
    if (!groups[day]) groups[day] = [];
    groups[day].push(t);
  }
  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
}

export default function WalletScreen() {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    api.getWallet(CUSTOMER_ID).then(setWallet).finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingSpinner />;
  if (!wallet) return <div style={{ padding: 20 }}><p className="text-danger">Failed to load wallet.</p></div>;

  const { balance_cents, transactions } = wallet;
  const grouped = groupByDate(transactions);

  // Spending breakdown by category (debits only)
  const categoryTotals = {};
  for (const t of transactions) {
    if (t.amount_cents < 0) {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount_cents);
    }
  }
  const totalSpent = Object.values(categoryTotals).reduce((s, v) => s + v, 0);

  return (
    <div style={{ padding: '20px 16px' }}>
      {/* Balance hero */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
        color: 'white', textAlign: 'center', padding: '28px 20px', marginBottom: 16,
      }}>
        <p style={{ fontSize: 12, fontWeight: 600, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
          Wallet balance
        </p>
        <p style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-1.5px', lineHeight: 1 }}>
          <span style={{ fontSize: 18, fontWeight: 600, opacity: 0.85 }}>RM </span>
          {fmtMYR(balance_cents)}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 16 }}>
          <button
            className="btn"
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', fontSize: 13, padding: '10px 20px', borderRadius: 20 }}
            onClick={() => navigate('/draw/amount')}
          >
            + Add funds
          </button>
          <button
            className="btn"
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', fontSize: 13, padding: '10px 20px', borderRadius: 20 }}
            onClick={() => navigate('/repay/options')}
          >
            ↑ Repay
          </button>
        </div>
      </div>

      {/* Spending breakdown */}
      {totalSpent > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
            Spending breakdown
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(categoryTotals)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, cents]) => {
                const meta = CATEGORY_META[cat] || CATEGORY_META.other;
                const pct = (cents / totalSpent) * 100;
                return (
                  <div key={cat}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{meta.icon}</span>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{meta.label}</span>
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>RM {fmtMYR(cents)}</span>
                    </div>
                    <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
                      <div style={{ height: '100%', borderRadius: 2, background: meta.color, width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Transaction history */}
      <div className="card">
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
          Transactions
        </p>
        {grouped.length === 0 && (
          <p className="text-sm text-muted" style={{ padding: '20px 0', textAlign: 'center' }}>No transactions yet.</p>
        )}
        {grouped.map(([date, txns]) => (
          <div key={date}>
            <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', padding: '12px 0 4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {fmtDatetime(date + 'T00:00:00')}
            </p>
            {txns.map(t => {
              const meta = CATEGORY_META[t.category] || CATEGORY_META.other;
              const isCredit = t.amount_cents > 0;
              return (
                <div key={t.txn_id} className="list-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: 10,
                      background: isCredit ? '#CCFBF1' : `${meta.color}18`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 18, flexShrink: 0,
                    }}>
                      {isCredit ? '💰' : meta.icon}
                    </div>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{t.description}</p>
                      {t.merchant && (
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>{t.merchant}</p>
                      )}
                    </div>
                  </div>
                  <p style={{
                    fontSize: 15, fontWeight: 700,
                    color: isCredit ? '#0d9488' : 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                  }}>
                    {isCredit ? '+' : '-'} RM {fmtMYR(Math.abs(t.amount_cents))}
                  </p>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
