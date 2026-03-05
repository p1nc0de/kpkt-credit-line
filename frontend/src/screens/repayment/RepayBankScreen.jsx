import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import BankPicker from '../../components/BankPicker';
import { fmtMYR } from '../../components/AmountDisplay';

const LAST_BANK_KEY = 'kpkt_last_bank';

export default function RepayBankScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [selectedBank, setSelectedBank] = useState(localStorage.getItem(LAST_BANK_KEY) || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!state) { navigate('/repay/options'); return null; }
  const { payAmountCents, trancheId } = state;

  const handleProceed = async () => {
    if (!selectedBank) return;
    localStorage.setItem(LAST_BANK_KEY, selectedBank);
    setSubmitting(true);
    setError('');
    try {
      const payment = await api.initiatePayment({ tranche_id: trancheId, amount_cents: payAmountCents, method: 'FPX' });
      navigate('/repay/redirect', { state: { payment, bank: selectedBank, payAmountCents, trancheId } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/repay/options')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Select your bank</h1>
          <p className="screen-subtitle">FPX online banking — RM {fmtMYR(payAmountCents)}</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <BankPicker selected={selectedBank} onChange={setSelectedBank} />
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: '#FEE2E2', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>
          {error}
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        disabled={!selectedBank || submitting}
        onClick={handleProceed}
      >
        {submitting ? 'Redirecting...' : 'Proceed to FPX'}
      </button>
    </div>
  );
}
