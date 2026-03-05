import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api';
import { BANKS } from '../../components/BankPicker';
import { fmtMYR } from '../../components/AmountDisplay';

const REDIRECT_SECS = 4;

export default function RepayRedirectScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [countdown, setCountdown] = useState(REDIRECT_SECS);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!state) { navigate('/repay/options'); return null; }
  const { payment, bank, payAmountCents } = state;
  const bankName = BANKS.find(b => b.id === bank)?.name || bank;

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(interval);
          setDone(true);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!done) return;
    api.webhookPayment({ payment_id: payment.payment_id, status: 'success' })
      .then(() => navigate('/repay/confirm', { state: { payment, payAmountCents } }))
      .catch(err => setError(err.message || 'Payment confirmation failed. Please check your bank app.'));
  }, [done]);

  const progress = ((REDIRECT_SECS - countdown) / REDIRECT_SECS) * 100;

  if (error) {
    return (
      <div style={{ padding: '40px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 32, marginBottom: 20,
        }}>
          ✕
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Payment not confirmed</h2>
        <p className="text-secondary text-sm text-center" style={{ marginBottom: 24 }}>{error}</p>
        <button className="btn btn-primary btn-block" style={{ marginBottom: 10 }} onClick={() => navigate('/repay/bank', { state: { payAmountCents, trancheId: payment.tranche_id } })}>
          Try again
        </button>
        <button className="btn btn-outline btn-block" onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 16 }}>FPX SECURE PAYMENT</p>

      <div style={{
        width: 80, height: 80, borderRadius: 16,
        background: 'var(--surface-2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 32, marginBottom: 20,
      }}>
        🏦
      </div>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Connecting to {bankName}</h2>
      <p className="text-secondary text-sm text-center" style={{ marginBottom: 24 }}>
        Redirecting to online banking…<br />
        RM {fmtMYR(payAmountCents)}
      </p>

      <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 3, marginBottom: 12 }}>
        <div style={{
          height: '100%', borderRadius: 3,
          background: 'var(--primary)',
          width: `${progress}%`,
          transition: 'width 1s linear',
        }} />
      </div>
      <p className="text-sm text-muted">{countdown > 0 ? `${countdown}s…` : 'Processing…'}</p>
    </div>
  );
}
