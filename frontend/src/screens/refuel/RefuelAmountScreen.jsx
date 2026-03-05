import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import LoadingSpinner from '../../components/LoadingSpinner';
import { fmtMYR } from '../../components/AmountDisplay';
import { calcMonthlyPayment, APR_BPS, FEE_RATE } from '../../utils/finance';

const TERMS = [6, 12, 18, 24];
const MIN_DRAW_CENTS = 5000;

export default function RefuelAmountScreen() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newCashCents, setNewCashCents] = useState(MIN_DRAW_CENTS);
  const [termMonths, setTermMonths] = useState(12);
  const navigate = useNavigate();

  useEffect(() => {
    api.getCustomer(CUSTOMER_ID).then(c => {
      setCustomer(c);
      const initial = Math.min(50000, Math.max(MIN_DRAW_CENTS, c.available_cents));
      setNewCashCents(initial);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!customer?.active_tranche_id) {
    navigate('/draw/amount');
    return null;
  }

  const maxNewCash = customer.available_cents;
  const outstandingCents = customer.outstanding_cents;

  if (maxNewCash < MIN_DRAW_CENTS) {
    return (
      <div style={{ padding: '20px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
          <h1 className="screen-title">Refuel</h1>
        </div>
        <div className="card text-center" style={{ padding: '40px 20px' }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>🔒</p>
          <p style={{ fontWeight: 700, marginBottom: 8 }}>No room to refuel</p>
          <p className="text-sm text-muted">Your available credit is below RM 50. Pay down your balance first to free up room.</p>
          <button className="btn btn-primary btn-block" style={{ marginTop: 20 }} onClick={() => navigate('/repay/options')}>Make a payment</button>
        </div>
      </div>
    );
  }

  const grossNew = outstandingCents + newCashCents;
  const feeCents = Math.round(grossNew * FEE_RATE);
  const netDisbursed = grossNew - feeCents;
  const topupToWallet = netDisbursed - outstandingCents;
  const monthly = calcMonthlyPayment(grossNew, APR_BPS, termMonths);

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Refuel your credit</h1>
          <p className="screen-subtitle">Roll in balance + get more cash</p>
        </div>
      </div>

      {/* Current balance info */}
      <div style={{ padding: '12px 16px', background: '#F0FDF4', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: 13, color: '#166534' }}>
        Current balance rolling in: <strong>RM {fmtMYR(outstandingCents)}</strong>. Choose how much extra cash you need.
      </div>

      {/* New cash amount */}
      <div className="card" style={{ textAlign: 'center', padding: '28px 20px', marginBottom: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>Additional cash</p>
        <p style={{ fontSize: 40, fontWeight: 800, color: 'var(--primary)', letterSpacing: '-1.5px' }}>
          RM {fmtMYR(newCashCents)}
        </p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <input
          type="range"
          className="slider"
          min={MIN_DRAW_CENTS}
          max={maxNewCash}
          step={5000}
          value={newCashCents}
          onChange={e => setNewCashCents(Number(e.target.value))}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span className="text-sm text-muted">RM 50</span>
          <span className="text-sm text-muted">RM {fmtMYR(maxNewCash)}</span>
        </div>
      </div>

      {/* Term selector */}
      <div className="card" style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          New repayment period
        </p>
        <div className="toggle-group">
          {TERMS.map(t => (
            <button key={t} className={`toggle-option ${termMonths === t ? 'active' : ''}`} onClick={() => setTermMonths(t)}>
              {t}m
            </button>
          ))}
        </div>
      </div>

      {/* Preview */}
      <div className="card" style={{ marginBottom: 20, background: 'var(--surface-2)' }}>
        <div className="list-row" style={{ paddingTop: 0 }}>
          <span className="text-sm text-secondary">Existing balance rolled in</span>
          <span style={{ fontWeight: 600 }}>RM {fmtMYR(outstandingCents)}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">New gross principal</span>
          <span style={{ fontWeight: 600 }}>RM {fmtMYR(grossNew)}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">Processing fee (5%)</span>
          <span style={{ fontWeight: 600 }}>RM {fmtMYR(feeCents)}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">Top-up to wallet</span>
          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>RM {fmtMYR(topupToWallet)}</span>
        </div>
        <div className="list-row" style={{ paddingBottom: 0 }}>
          <span className="text-sm text-secondary">New monthly payment</span>
          <span style={{ fontWeight: 700 }}>RM {fmtMYR(monthly)}</span>
        </div>
      </div>

      <button
        className="btn btn-primary btn-block"
        onClick={() => navigate('/refuel/terms', { state: { newCashCents, termMonths, grossNew, feeCents, netDisbursed, topupToWallet, monthly, outstandingCents } })}
      >
        Review terms →
      </button>
    </div>
  );
}
