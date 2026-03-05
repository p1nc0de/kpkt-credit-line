import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import BankPicker from '../../components/BankPicker';
import { fmtMYR } from '../../components/AmountDisplay';

const LAST_BANK_KEY = 'kpkt_last_bank';

export default function AutoDebitBankScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [selectedBank, setSelectedBank] = useState(localStorage.getItem(LAST_BANK_KEY) || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!state) { navigate('/autodebit/pitch'); return null; }
  const { amountType, fixedAmount } = state;

  const handleAuthorise = async () => {
    if (!selectedBank) return;
    localStorage.setItem(LAST_BANK_KEY, selectedBank);
    setSubmitting(true);
    setError('');
    try {
      const mandate = await api.setMandate({ customer_id: CUSTOMER_ID, bank: selectedBank, amount_type: amountType, fixed_amount: fixedAmount });
      navigate('/autodebit/confirm', { state: { mandate, amountType, fixedAmount } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const amountLabel = amountType === 'MINIMUM' ? 'Minimum payment' : amountType === 'FULL' ? 'Full balance' : `RM ${fmtMYR(fixedAmount)}`;

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/autodebit/pitch')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Select debit account</h1>
          <p className="screen-subtitle">{amountLabel} will be debited monthly</p>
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
        onClick={handleAuthorise}
      >
        {submitting ? 'Authorising…' : 'Authorise e-Mandate'}
      </button>
    </div>
  );
}
