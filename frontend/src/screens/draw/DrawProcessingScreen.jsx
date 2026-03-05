import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function DrawProcessingScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();

  useEffect(() => {
    if (!state?.result) {
      navigate('/draw/amount', { replace: true });
      return;
    }
    const t = setTimeout(() => {
      navigate('/draw/success', { state, replace: true });
    }, 3000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 32 }}>
      <div style={{
        width: 72, height: 72,
        border: '6px solid var(--border)',
        borderTopColor: 'var(--primary)',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        marginBottom: 24,
      }} />
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Processing your draw</h2>
      <p className="text-secondary text-sm text-center">Disbursing funds to your wallet…</p>
    </div>
  );
}
