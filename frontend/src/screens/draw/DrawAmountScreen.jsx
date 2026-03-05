import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import LoadingSpinner from '../../components/LoadingSpinner';
import { fmtMYR } from '../../components/AmountDisplay';
import { calcMonthlyPayment, APR_BPS, FEE_RATE } from '../../utils/finance';

const TERMS = [6, 12, 18, 24];
const MIN_DRAW_CENTS = 5000;

export default function DrawAmountScreen() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amountCents, setAmountCents] = useState(MIN_DRAW_CENTS);
  const [termMonths, setTermMonths] = useState(12);
  const navigate = useNavigate();

  useEffect(() => {
    api.getCustomer(CUSTOMER_ID).then(c => {
      setCustomer(c);
      const initial = Math.min(50000, Math.max(MIN_DRAW_CENTS, c.available_cents));
      setAmountCents(initial);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const maxCents = customer?.available_cents || 0;

  if (maxCents < MIN_DRAW_CENTS) {
    return (
      <div style={{ padding: '20px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
          <h1 className="screen-title">Get funds</h1>
        </div>
        <div className="card text-center" style={{ padding: '40px 20px' }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>🔒</p>
          <p style={{ fontWeight: 700, marginBottom: 8 }}>Insufficient available credit</p>
          <p className="text-sm text-muted">Your available credit is below the minimum draw of RM 50. Make a payment to free up credit.</p>
          <button className="btn btn-primary btn-block" style={{ marginTop: 20 }} onClick={() => navigate('/repay/options')}>Make a payment</button>
        </div>
      </div>
    );
  }

  const feeCents = Math.round(amountCents * FEE_RATE);
  const netCents = amountCents - feeCents;
  const monthly = calcMonthlyPayment(amountCents, APR_BPS, termMonths);

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">How much do you need?</h1>
          <p className="screen-subtitle">Up to RM {fmtMYR(maxCents)} available</p>
        </div>
      </div>

      {/* Amount display */}
      <div className="card" style={{ textAlign: 'center', padding: '28px 20px', marginBottom: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>Draw amount</p>
        <p style={{ fontSize: 40, fontWeight: 800, color: 'var(--primary)', letterSpacing: '-1.5px' }}>
          RM {fmtMYR(amountCents)}
        </p>
      </div>

      {/* Slider */}
      <div className="card" style={{ marginBottom: 16 }}>
        <input
          type="range"
          className="slider"
          min={MIN_DRAW_CENTS}
          max={maxCents}
          step={5000}
          value={amountCents}
          onChange={e => setAmountCents(Number(e.target.value))}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span className="text-sm text-muted">RM 50</span>
          <span className="text-sm text-muted">RM {fmtMYR(maxCents)}</span>
        </div>
      </div>

      {/* Term selector */}
      <div className="card" style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Repayment period
        </p>
        <div className="toggle-group">
          {TERMS.map(t => (
            <button
              key={t}
              className={`toggle-option ${termMonths === t ? 'active' : ''}`}
              onClick={() => setTermMonths(t)}
            >
              {t}m
            </button>
          ))}
        </div>
      </div>

      {/* Cost preview */}
      <div className="card" style={{ marginBottom: 20, background: 'var(--surface-2)' }}>
        <div className="list-row" style={{ paddingTop: 0 }}>
          <span className="text-sm text-secondary">Processing fee (5%)</span>
          <span className="text-sm font-semibold">RM {fmtMYR(feeCents)}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">You receive</span>
          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>RM {fmtMYR(netCents)}</span>
        </div>
        <div className="list-row" style={{ paddingBottom: 0 }}>
          <span className="text-sm text-secondary">Monthly payment</span>
          <span style={{ fontWeight: 700 }}>RM {fmtMYR(monthly)}</span>
        </div>
      </div>

      <button
        className="btn btn-primary btn-block"
        onClick={() => navigate('/draw/terms', { state: { amountCents, termMonths, feeCents, netCents, monthly } })}
      >
        Review terms →
      </button>
    </div>
  );
}
