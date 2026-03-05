import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { CUSTOMER_ID } from '../App';
import CreditGauge from '../components/CreditGauge';
import LoadingSpinner from '../components/LoadingSpinner';
import { fmtMYR } from '../components/AmountDisplay';
import { BANKS } from '../components/BankPicker';

function fmtDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysUntil(str) {
  if (!str) return null;
  const today = new Date(new Date().toISOString().split('T')[0]);
  const due = new Date(str);
  return Math.round((due - today) / (1000 * 60 * 60 * 24));
}

export default function DashboardScreen() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getCustomer(CUSTOMER_ID).then(setCustomer).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!customer) return <div className="p-20"><p className="text-danger">Failed to load.</p></div>;

  const { outstanding_cents, available_cents, active_tranche_id, next_due_date, next_due_amount_cents, is_overdue, mandate } = customer;
  const days = daysUntil(next_due_date);
  const dueSoon = days !== null && days <= 3 && !is_overdue;

  let dueColor = 'var(--text-primary)';
  if (is_overdue) dueColor = 'var(--danger)';
  else if (dueSoon) dueColor = 'var(--warning)';

  const bankLabel = mandate ? (BANKS.find(b => b.id === mandate.bank)?.name || mandate.bank) : null;
  const amountTypeLabel = { MINIMUM: 'Min payment', FULL: 'Full balance', FIXED: `RM ${fmtMYR(mandate?.fixed_amount)}` };

  const canDraw = available_cents > 0;
  const canPay = outstanding_cents > 0;

  return (
    <div style={{ padding: '20px 16px 8px' }}>
      {/* Hero gauge */}
      <div className="card" style={{ padding: '20px 16px 16px', marginBottom: 12 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
          Your backup fund
        </p>
        <CreditGauge outstandingCents={outstanding_cents} availableCents={available_cents} />
      </div>

      {/* Outstanding */}
      {outstanding_cents > 0 && (
        <div
          className="card"
          style={{ marginBottom: 12, cursor: active_tranche_id ? 'pointer' : 'default' }}
          onClick={() => active_tranche_id && navigate(`/repay/options`)}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Outstanding</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-secondary)', marginTop: 2 }}>
                RM {fmtMYR(outstanding_cents)}
              </p>
            </div>
            {active_tranche_id && <span style={{ fontSize: 18, color: 'var(--text-muted)' }}>›</span>}
          </div>
        </div>
      )}

      {/* Next payment */}
      {next_due_date && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Next Payment</p>
              <p style={{ fontSize: 20, fontWeight: 700, color: dueColor, marginTop: 2 }}>
                RM {fmtMYR(next_due_amount_cents)}
              </p>
              <p style={{ fontSize: 12, color: dueColor, marginTop: 2 }}>
                {is_overdue ? 'Overdue — ' : ''}Due {fmtDate(next_due_date)}
                {!is_overdue && days !== null && ` (${days === 0 ? 'today' : `${days}d`})`}
              </p>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate('/repay/options')}
            >
              Pay now
            </button>
          </div>
        </div>
      )}

      {/* Auto-debit chip */}
      <div
        className="card"
        style={{ marginBottom: 12, cursor: 'pointer' }}
        onClick={() => navigate('/autodebit/pitch')}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Auto-debit</p>
            {mandate ? (
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                {bankLabel} · {amountTypeLabel[mandate.amount_type] || mandate.amount_type}
              </p>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>Set up automatic payments</p>
            )}
          </div>
          <span style={{ fontSize: 18, color: mandate ? 'var(--success)' : 'var(--primary)' }}>
            {mandate ? '✓' : '›'}
          </span>
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <button
          className="btn btn-primary col"
          disabled={!canDraw}
          onClick={() => navigate(active_tranche_id ? '/refuel/amount' : '/draw/amount')}
        >
          {active_tranche_id ? '↑ Refuel' : '+ Get funds'}
        </button>
        <button
          className="btn btn-outline col"
          disabled={!canPay}
          onClick={() => navigate('/repay/options')}
        >
          Make payment
        </button>
      </div>

      <p className="app-footer">Licence No. KPKT-2024-ML-0042</p>
    </div>
  );
}
