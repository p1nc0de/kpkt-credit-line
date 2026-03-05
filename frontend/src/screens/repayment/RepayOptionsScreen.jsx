import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import LoadingSpinner from '../../components/LoadingSpinner';
import { fmtMYR } from '../../components/AmountDisplay';

export default function RepayOptionsScreen() {
  const [customer, setCustomer] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('minimum'); // minimum | full | custom
  const [customMYR, setCustomMYR] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const c = await api.getCustomer(CUSTOMER_ID);
        setCustomer(c);
        if (c.active_tranche_id) {
          const sched = await api.getSchedule(c.active_tranche_id);
          setSchedule(sched);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;

  if (!customer?.active_tranche_id || !schedule) {
    return (
      <div style={{ padding: 20 }}>
        <div className="card text-center" style={{ padding: '40px 20px' }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>✓</p>
          <p style={{ fontWeight: 600 }}>No outstanding balance</p>
          <p className="text-sm text-muted mt-8">You're all caught up!</p>
          <button className="btn btn-outline btn-block" style={{ marginTop: 16 }} onClick={() => navigate('/dashboard')}>Back to dashboard</button>
        </div>
      </div>
    );
  }

  const unpaid = schedule.schedules.filter(s => s.status === 'UPCOMING');
  const minCents = unpaid.length > 0 ? unpaid[0].total_due : 0;
  const totalCents = unpaid.reduce((sum, s) => sum + s.total_due, 0);
  const customCents = Math.round((parseFloat(customMYR) || 0) * 100);

  const payAmountCents = mode === 'minimum' ? minCents : mode === 'full' ? totalCents : customCents;

  // Waterfall
  let simRem = payAmountCents;
  const simRows = unpaid.map(row => {
    if (simRem >= row.total_due) { simRem -= row.total_due; return { ...row, willPay: true }; }
    return { ...row, willPay: false };
  });

  const canProceed = payAmountCents > 0 && payAmountCents <= totalCents;

  const OPTIONS = [
    { id: 'minimum', label: 'Minimum', desc: `RM ${fmtMYR(minCents)} — 1 instalment`, },
    { id: 'full', label: 'Full balance', desc: `RM ${fmtMYR(totalCents)} — clear all`, },
    { id: 'custom', label: 'Custom', desc: 'Enter your amount', },
  ];

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Make a payment</h1>
          <p className="screen-subtitle">Outstanding: RM {fmtMYR(totalCents)}</p>
        </div>
      </div>

      {/* Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        {OPTIONS.map(opt => (
          <button
            key={opt.id}
            onClick={() => setMode(opt.id)}
            style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px',
              background: mode === opt.id ? '#CCFBF1' : 'var(--surface)',
              border: mode === opt.id ? '2px solid var(--primary)' : '2px solid var(--border)',
              borderRadius: 12, cursor: 'pointer', fontFamily: 'var(--font)', transition: 'all 0.2s',
            }}
          >
            <div style={{ textAlign: 'left' }}>
              <p style={{ fontWeight: 700, fontSize: 15, color: mode === opt.id ? 'var(--primary)' : 'var(--text-primary)' }}>{opt.label}</p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{opt.desc}</p>
            </div>
            <div style={{
              width: 20, height: 20, borderRadius: '50%',
              border: `2px solid ${mode === opt.id ? 'var(--primary)' : 'var(--border)'}`,
              background: mode === opt.id ? 'var(--primary)' : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {mode === opt.id && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'white' }} />}
            </div>
          </button>
        ))}
      </div>

      {/* Custom input */}
      {mode === 'custom' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p className="text-sm text-secondary font-semibold" style={{ marginBottom: 8 }}>Amount (RM)</p>
          <input type="number" className="input" placeholder="0.00" min="0" step="0.01" value={customMYR} onChange={e => setCustomMYR(e.target.value)} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
            <span className="text-sm text-muted">Min: RM {fmtMYR(minCents)}</span>
            <span className="text-sm text-muted">Max: RM {fmtMYR(totalCents)}</span>
          </div>
        </div>
      )}

      {/* Waterfall preview */}
      {payAmountCents > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Instalments covered
          </p>
          {simRows.map(row => (
            <div key={row.schedule_id} className="list-row" style={{ opacity: row.willPay ? 1 : 0.4 }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 500 }}>Instalment #{row.period_number}</p>
                <p className="text-sm text-muted" style={{ marginTop: 2 }}>
                  Due {new Date(row.due_date + 'T00:00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: 15, fontWeight: 700 }}>RM {fmtMYR(row.total_due)}</p>
                {row.willPay
                  ? <span className="badge badge-paid" style={{ marginTop: 4 }}>Will pay</span>
                  : <span className="badge badge-due" style={{ marginTop: 4 }}>Remaining</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        disabled={!canProceed}
        onClick={() => navigate('/repay/bank', { state: { payAmountCents, trancheId: customer.active_tranche_id } })}
      >
        Continue — RM {fmtMYR(payAmountCents)}
      </button>
    </div>
  );
}
