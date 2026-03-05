export function fmtMYR(cents) {
  if (cents == null) return '—';
  return (cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function AmountDisplay({ cents, size = 'lg', color, prefix = 'RM' }) {
  const cls = size === 'lg' ? 'amount-lg' : 'amount-md';
  return (
    <span className={cls} style={color ? { color } : {}}>
      <span className="currency-label">{prefix}</span>
      {fmtMYR(cents)}
    </span>
  );
}
