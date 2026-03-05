import { fmtMYR } from './AmountDisplay';

const SIZE = 220;
const STROKE = 18;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;
// Use only 75% of circle (270 deg) so there's a gap at the bottom
const ARC = CIRC * 0.75;

export default function CreditGauge({ outstandingCents, availableCents }) {
  const total = outstandingCents + availableCents;
  const usedRatio = total > 0 ? outstandingCents / total : 0;

  const usedArc = ARC * usedRatio;
  const freeArc = ARC - usedArc;

  // Rotate so gap is at bottom: start at 135deg (bottom-left)
  const startAngle = 135;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 0 0' }}>
      <div style={{ position: 'relative', width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} style={{ transform: `rotate(${startAngle}deg)` }}>
          {/* Track (grey background) */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={STROKE}
            strokeDasharray={`${ARC} ${CIRC - ARC}`}
            strokeLinecap="round"
          />
          {/* Used arc (grey) */}
          {usedArc > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={STROKE}
              strokeDasharray={`${usedArc} ${CIRC - usedArc}`}
              strokeLinecap="round"
            />
          )}
          {/* Available arc (teal) */}
          {freeArc > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke="#0d9488"
              strokeWidth={STROKE}
              strokeDasharray={`${freeArc} ${CIRC - freeArc}`}
              strokeDashoffset={-usedArc}
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Centre text */}
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
            Available
          </p>
          <p style={{ fontSize: 28, fontWeight: 800, color: '#0d9488', letterSpacing: '-1px', lineHeight: 1 }}>
            RM {fmtMYR(availableCents)}
          </p>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 24, marginTop: -8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#94A3B8' }} />
          <span style={{ fontSize: 12, color: '#64748B' }}>Used RM {fmtMYR(outstandingCents)}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#0d9488' }} />
          <span style={{ fontSize: 12, color: '#64748B' }}>Free RM {fmtMYR(availableCents)}</span>
        </div>
      </div>
    </div>
  );
}
