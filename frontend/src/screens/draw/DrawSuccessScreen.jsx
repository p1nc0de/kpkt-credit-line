import { useNavigate, useLocation } from 'react-router-dom';
import { fmtMYR } from '../../components/AmountDisplay';

function fmtDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function DrawSuccessScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  if (!state?.result) { navigate('/dashboard', { replace: true }); return null; }
  const result = state.result;

  return (
    <div style={{ padding: '40px 16px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%',
        background: '#CCFBF1', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 32, marginBottom: 20,
      }}>
        ✓
      </div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8, textAlign: 'center' }}>Funds on their way!</h2>
      <p className="text-secondary text-sm text-center" style={{ marginBottom: 28 }}>
        Your draw has been approved and funds are being disbursed.
      </p>

      <div className="card" style={{ width: '100%', marginBottom: 20 }}>
        <div className="list-row" style={{ paddingTop: 0 }}>
          <span className="text-sm text-secondary">Net disbursed</span>
          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>RM {fmtMYR(result.net_disbursed)}</span>
        </div>
        <div className="list-row">
          <span className="text-sm text-secondary">Monthly payment</span>
          <span style={{ fontWeight: 600 }}>RM {fmtMYR(result.monthly_payment_cents)}</span>
        </div>
        <div className="list-row" style={{ paddingBottom: 0 }}>
          <span className="text-sm text-secondary">First due date</span>
          <span style={{ fontWeight: 600 }}>{fmtDate(result.first_due_date)}</span>
        </div>
      </div>

      <button
        className="btn btn-primary btn-block"
        style={{ marginBottom: 10 }}
        onClick={() => navigate('/autodebit/pitch')}
      >
        Set up auto-debit
      </button>
      <button
        className="btn btn-outline btn-block"
        onClick={() => navigate('/dashboard')}
      >
        Back to dashboard
      </button>
    </div>
  );
}
