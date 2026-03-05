import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import { fmtMYR } from '../../components/AmountDisplay';

export default function RefuelTermsScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!state) { navigate('/refuel/amount'); return null; }
  const { newCashCents, termMonths, grossNew, feeCents, netDisbursed, topupToWallet, monthly, outstandingCents } = state;
  const totalRepay = monthly * termMonths;
  const totalInterest = totalRepay - grossNew;

  const handleConfirm = async () => {
    if (!agreed) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await api.refuel({ customer_id: CUSTOMER_ID, new_cash_cents: newCashCents, term_months: termMonths });
      navigate('/refuel/success', { state: { result } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/refuel/amount')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Refuel disclosure</h1>
          <p className="screen-subtitle">Review before confirming</p>
        </div>
      </div>

      <div style={{ padding: '12px 16px', background: '#FEF3C7', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: 12, color: '#92400E' }}>
        Your existing balance of RM {fmtMYR(outstandingCents)} will be settled and rolled into the new loan. One loan, fresh start.
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        {[
          ['Existing balance settled', `RM ${fmtMYR(outstandingCents)}`],
          ['New cash disbursed', `RM ${fmtMYR(newCashCents)}`],
          ['New gross principal', `RM ${fmtMYR(grossNew)}`],
          ['Processing fee (5%)', `RM ${fmtMYR(feeCents)}`],
          ['Top-up to your wallet', `RM ${fmtMYR(topupToWallet)}`],
          ['Annual interest rate (APR)', '18.00%'],
          ['Repayment period', `${termMonths} months`],
          ['New monthly payment', `RM ${fmtMYR(monthly)}`],
          ['Total repayment', `RM ${fmtMYR(totalRepay)}`],
          ['Total interest', `RM ${fmtMYR(totalInterest)}`],
        ].map(([label, value]) => (
          <div key={label} className="list-row" style={label === 'Existing balance settled' ? { paddingTop: 0 } : {}}>
            <span className="text-sm text-secondary">{label}</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{value}</span>
          </div>
        ))}
        <div className="list-row" style={{ paddingBottom: 0 }}>
          <span className="text-sm text-secondary">Fee structure</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Non-interest-bearing</span>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <label className="checkbox-row" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            I understand my existing loan will be fully settled and a new loan will be created with the above terms. Licence: KPKT-2024-ML-0042.
          </span>
        </label>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: '#FEE2E2', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>
          {error}
        </div>
      )}

      <button className="btn btn-primary btn-block" disabled={!agreed || submitting} onClick={handleConfirm}>
        {submitting ? 'Processing...' : 'Confirm refuel'}
      </button>
    </div>
  );
}
