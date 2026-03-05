import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import { BANKS } from '../../components/BankPicker';
import { fmtMYR } from '../../components/AmountDisplay';

function nextMonthFirst() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AutoDebitConfirmScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [cancelling, setCancelling] = useState(false);

  if (!state) { navigate('/dashboard'); return null; }
  const { mandate, amountType, fixedAmount } = state;

  if (!mandate || !amountType) { navigate('/dashboard'); return null; }

  const bankName = BANKS.find(b => b.id === mandate.bank)?.name || mandate.bank;
  const amountLabel = amountType === 'MINIMUM' ? 'Minimum payment' : amountType === 'FULL' ? 'Full balance' : `RM ${fmtMYR(fixedAmount)} (fixed)`;

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.deleteMandate(CUSTOMER_ID);
      navigate('/dashboard');
    } catch {
      setCancelling(false);
    }
  };

  return (
    <div style={{ padding: '40px 16px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%',
        background: '#CCFBF1', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 32, marginBottom: 20,
      }}>
        🔄
      </div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Auto-debit active</h2>
      <p className="text-secondary text-sm text-center" style={{ marginBottom: 28 }}>
        We'll debit your account automatically each month.
      </p>

      <div className="card" style={{ width: '100%', marginBottom: 20 }}>
        <div className="list-row" style={{ paddingTop: 0 }}>
          <span className="text-sm text-secondary">Bank</span>
          <span style={{ fontWeight: 600 }}>{bankName}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">Debit amount</span>
          <span style={{ fontWeight: 600 }}>{amountLabel}</span>
        </div>
        <div className="list-row" style={{ paddingBottom: 0 }}>
          <span className="text-sm text-secondary">First debit</span>
          <span style={{ fontWeight: 600 }}>{nextMonthFirst()}</span>
        </div>
      </div>

      <button className="btn btn-primary btn-block" style={{ marginBottom: 10 }} onClick={() => navigate('/dashboard')}>
        Back to dashboard
      </button>
      <button
        className="btn btn-outline btn-block"
        disabled={cancelling}
        onClick={handleCancel}
        style={{ borderColor: '#DC2626', color: '#DC2626' }}
      >
        {cancelling ? 'Cancelling…' : 'Cancel auto-debit'}
      </button>
    </div>
  );
}
