import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import { fmtMYR } from '../../components/AmountDisplay';

export default function DrawTermsScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!state) { navigate('/draw/amount'); return null; }
  const { amountCents, termMonths, feeCents, netCents, monthly } = state;
  const totalRepay = monthly * termMonths;
  const totalInterest = totalRepay - amountCents;

  const handleConfirm = async () => {
    if (!agreed) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await api.draw({ customer_id: CUSTOMER_ID, draw_amount_cents: amountCents, term_months: termMonths });
      navigate('/draw/processing', { state: { result } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/draw/amount')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Loan disclosure</h1>
          <p className="screen-subtitle">Review before confirming</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        {[
          ['Gross principal', `RM ${fmtMYR(amountCents)}`],
          ['Processing fee (5%)', `RM ${fmtMYR(feeCents)}`],
          ['Net disbursed to wallet', `RM ${fmtMYR(netCents)}`],
          ['Annual interest rate (APR)', '18.00%'],
          ['Repayment period', `${termMonths} months`],
          ['Monthly payment', `RM ${fmtMYR(monthly)}`],
          ['Total repayment', `RM ${fmtMYR(totalRepay)}`],
          ['Total interest', `RM ${fmtMYR(totalInterest)}`],
        ].map(([label, value]) => (
          <div key={label} className="list-row" style={label === 'Gross principal' ? { paddingTop: 0 } : {}}>
            <span className="text-sm text-secondary">{label}</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{value}</span>
          </div>
        ))}
        <div className="list-row" style={{ paddingBottom: 0 }}>
          <span className="text-sm text-secondary">Fee structure</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Non-interest-bearing</span>
        </div>
      </div>

      <div style={{ padding: '12px 16px', background: '#F0FDF4', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: 12, color: '#166534' }}>
        Your processing fee of RM {fmtMYR(feeCents)} is charged upfront and is not subject to interest. The APR of 18% applies only to the gross principal.
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <label className="checkbox-row" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            I have read and agree to the loan terms. I understand the repayment schedule and that late payments may incur additional charges. Licence: KPKT-2024-ML-0042.
          </span>
        </label>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: '#FEE2E2', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>
          {error}
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        disabled={!agreed || submitting}
        onClick={handleConfirm}
      >
        {submitting ? 'Processing...' : 'Confirm & draw funds'}
      </button>
    </div>
  );
}
