import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import { fmtMYR } from '../../components/AmountDisplay';
import { BANKS } from '../../components/BankPicker';
import LoadingSpinner from '../../components/LoadingSpinner';

const OPTIONS = [
  { id: 'MINIMUM', label: 'Minimum payment', desc: 'Pay the minimum due each month — keeps you on track.', icon: '✓' },
  { id: 'FULL', label: 'Full balance', desc: 'Clear everything monthly — no interest accrues.', icon: '⭐' },
  { id: 'FIXED', label: 'Fixed amount', desc: 'Set a custom amount to debit each month.', icon: '⚙' },
];

export default function AutoDebitPitchScreen() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [selected, setSelected] = useState('MINIMUM');
  const [fixedAmount, setFixedAmount] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.getCustomer(CUSTOMER_ID).then(setCustomer).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const mandate = customer?.mandate;
  const bankName = mandate ? (BANKS.find(b => b.id === mandate.bank)?.name || mandate.bank) : null;
  const amountLabel = { MINIMUM: 'Minimum payment', FULL: 'Full balance', FIXED: `RM ${fmtMYR(mandate?.fixed_amount)}` };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.deleteMandate(CUSTOMER_ID);
      const refreshed = await api.getCustomer(CUSTOMER_ID);
      setCustomer(refreshed);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 className="screen-title">Auto-debit</h1>
        <p className="screen-subtitle">Never miss a payment — set it and forget it.</p>
      </div>

      {/* Active mandate banner */}
      {mandate && (
        <div style={{
          padding: '14px 16px', background: '#F0FDF4',
          border: '1px solid #86EFAC',
          borderRadius: 'var(--radius-sm)', marginBottom: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Active mandate</p>
              <p style={{ fontSize: 14, fontWeight: 600, color: '#166534' }}>
                {bankName} · {amountLabel[mandate.amount_type] || mandate.amount_type}
              </p>
            </div>
            <button
              onClick={handleCancel}
              disabled={cancelling}
              style={{
                padding: '6px 12px', background: 'white',
                border: '1px solid #DC2626', borderRadius: 6,
                color: '#DC2626', fontSize: 12, fontWeight: 600,
                cursor: 'pointer', fontFamily: 'var(--font)',
              }}
            >
              {cancelling ? '…' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>
        {mandate ? 'Update your mandate:' : 'Choose debit amount:'}
      </p>

      {/* Amount type cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        {OPTIONS.map(opt => (
          <button
            key={opt.id}
            onClick={() => setSelected(opt.id)}
            style={{
              display: 'flex', gap: 14, alignItems: 'flex-start',
              padding: '16px',
              background: selected === opt.id ? '#CCFBF1' : 'var(--surface)',
              border: selected === opt.id ? '2px solid var(--primary)' : '2px solid var(--border)',
              borderRadius: 12, cursor: 'pointer', fontFamily: 'var(--font)', textAlign: 'left',
              transition: 'all 0.2s',
            }}
          >
            <span style={{ fontSize: 20 }}>{opt.icon}</span>
            <div>
              <p style={{ fontWeight: 700, fontSize: 15, color: selected === opt.id ? 'var(--primary)' : 'var(--text-primary)' }}>{opt.label}</p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>{opt.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {selected === 'FIXED' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p className="text-sm text-secondary font-semibold" style={{ marginBottom: 8 }}>Fixed amount (RM)</p>
          <input type="number" className="input" placeholder="0.00" min="0" step="0.01" value={fixedAmount} onChange={e => setFixedAmount(e.target.value)} />
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        disabled={selected === 'FIXED' && !parseFloat(fixedAmount)}
        onClick={() => navigate('/autodebit/bank', { state: { amountType: selected, fixedAmount: selected === 'FIXED' ? Math.round(parseFloat(fixedAmount) * 100) : null } })}
      >
        {mandate ? 'Update mandate →' : 'Choose bank →'}
      </button>
    </div>
  );
}
