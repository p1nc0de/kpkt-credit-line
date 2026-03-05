import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { CUSTOMER_ID } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';

const DUITNOW_ID = '011-12345678';
const ACCOUNT_NUMBER = '5123 4567 8901';
const BANK_NAME = 'Maybank — KPKT Credit Sdn Bhd';

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{label}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 8, fontFamily: 'monospace', fontSize: 14, color: 'var(--text-primary)' }}>
          {value}
        </div>
        <button
          onClick={handleCopy}
          style={{
            padding: '10px 14px', background: copied ? '#CCFBF1' : 'var(--surface)',
            border: `1px solid ${copied ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600,
            color: copied ? 'var(--primary)' : 'var(--text-secondary)', fontFamily: 'var(--font)',
          }}
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

export default function ManualTransferScreen() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.getCustomer(CUSTOMER_ID).then(setCustomer).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const trancheId = customer?.active_tranche_id;
  const reference = `REF-${CUSTOMER_ID}-${trancheId || 'NONE'}`;

  const handleTransferred = async () => {
    if (!trancheId) return;
    setSubmitting(true);
    setError('');
    try {
      await api.initiatePayment({ tranche_id: trancheId, amount_cents: customer.next_due_amount_cents || 0, method: 'MANUAL_TRANSFER' });
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div style={{ padding: '40px 16px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: '#CCFBF1', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 32, marginBottom: 20,
        }}>
          ✓
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Transfer noted</h2>
        <p className="text-secondary text-sm text-center" style={{ marginBottom: 28 }}>
          We'll verify your payment and update your account within 1 business day.
        </p>
        <button className="btn btn-primary btn-block" onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>←</button>
        <div>
          <h1 className="screen-title">Manual transfer</h1>
          <p className="screen-subtitle">DuitNow or bank transfer</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <CopyField label="DuitNow ID (Phone)" value={DUITNOW_ID} />
        <CopyField label="Account number" value={ACCOUNT_NUMBER} />
        <CopyField label="Bank" value={BANK_NAME} />
        <CopyField label="Unique payment reference" value={reference} />
      </div>

      <div className="card" style={{ marginBottom: 16, background: 'var(--surface-2)' }}>
        <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>How to transfer:</p>
        {[
          'Open your banking app',
          'Select DuitNow Transfer or Interbank GIRO',
          'Enter the DuitNow ID or account number above',
          'Enter your payment amount',
          `Enter "${reference}" in the reference/description field`,
          'Confirm and send',
        ].map((step, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'flex-start' }}>
            <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--primary)', color: 'white', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
              {i + 1}
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{step}</span>
          </div>
        ))}
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: '#FEE2E2', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>
          {error}
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        disabled={submitting || !trancheId}
        onClick={handleTransferred}
      >
        {submitting ? 'Noting transfer…' : "I've made the transfer"}
      </button>
    </div>
  );
}
