import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import { CUSTOMER_ID } from '../../App';
import { fmtMYR } from '../../components/AmountDisplay';
import LoadingSpinner from '../../components/LoadingSpinner';

function fmtDate(str) {
  if (!str) return null;
  return new Date(str + 'T00:00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function RepayConfirmScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getCustomer(CUSTOMER_ID).then(setCustomer).finally(() => setLoading(false));
  }, []);

  if (!state) { navigate('/dashboard'); return null; }
  const { payment, payAmountCents } = state;

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ padding: '40px 16px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%',
        background: '#CCFBF1', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 32, marginBottom: 20,
      }}>
        ✓
      </div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Payment confirmed</h2>
      <p className="text-secondary text-sm text-center" style={{ marginBottom: 28 }}>
        Your payment has been received.
      </p>

      <div className="card" style={{ width: '100%', marginBottom: 20 }}>
        <div className="list-row" style={{ paddingTop: 0 }}>
          <span className="text-sm text-secondary">Amount paid</span>
          <span style={{ fontWeight: 700, color: 'var(--success)' }}>RM {fmtMYR(payAmountCents)}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">Reference</span>
          <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{payment?.reference}</span>
        </div>
        {customer && (
          <>
            <div className="list-row">
              <span className="text-sm text-secondary">Available credit</span>
              <span style={{ fontWeight: 700, color: 'var(--primary)' }}>RM {fmtMYR(customer.available_cents)}</span>
            </div>
            <div className="list-row" style={{ paddingBottom: 0 }}>
              <span className="text-sm text-secondary">Next due</span>
              <span style={{ fontWeight: 600 }}>
                {customer.next_due_date ? `RM ${fmtMYR(customer.next_due_amount_cents)} · ${fmtDate(customer.next_due_date)}` : 'All paid!'}
              </span>
            </div>
          </>
        )}
      </div>

      <button className="btn btn-primary btn-block" onClick={() => navigate('/dashboard')}>
        Back to dashboard
      </button>
    </div>
  );
}
