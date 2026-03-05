import { useNavigate, useLocation } from 'react-router-dom';

const TABS = [
  { path: '/dashboard', label: 'Home', icon: '🏠' },
  { path: '/repay/options', label: 'Pay', icon: '💳' },
  { path: '/autodebit/pitch', label: 'Auto-debit', icon: '🔄' },
  { path: '/manual-transfer', label: 'Transfer', icon: '🏦' },
];

export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav style={{
      position: 'sticky',
      bottom: 0,
      height: 'var(--nav-height)',
      background: 'var(--surface)',
      borderTop: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      boxShadow: '0 -4px 20px rgba(0,0,0,0.06)',
      zIndex: 100,
    }}>
      {TABS.map(tab => {
        const active = pathname.startsWith(tab.path);
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '8px 0',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font)',
            }}
          >
            <span style={{ fontSize: 20 }}>{tab.icon}</span>
            <span style={{
              fontSize: 10,
              fontWeight: 600,
              color: active ? 'var(--primary)' : 'var(--text-muted)',
            }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
