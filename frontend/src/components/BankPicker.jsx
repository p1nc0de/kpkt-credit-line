import { useState } from 'react';

const BANKS = [
  { id: 'maybank',     name: 'Maybank',      color: '#F5A623', short: 'MAY' },
  { id: 'cimb',        name: 'CIMB',          color: '#C8102E', short: 'CIMB' },
  { id: 'publicbank',  name: 'Public Bank',   color: '#003087', short: 'PBB' },
  { id: 'rhb',         name: 'RHB',           color: '#005DAA', short: 'RHB' },
  { id: 'hlb',         name: 'Hong Leong',    color: '#004C97', short: 'HLB' },
  { id: 'ambank',      name: 'AmBank',        color: '#E63900', short: 'AMB' },
];

export { BANKS };

export default function BankPicker({ selected, onChange }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
      {BANKS.map(bank => (
        <button
          key={bank.id}
          onClick={() => onChange(bank.id)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            padding: '16px 8px',
            background: selected === bank.id ? bank.color : 'var(--surface)',
            border: selected === bank.id ? `2px solid ${bank.color}` : '2px solid var(--border)',
            borderRadius: 12,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div style={{
            width: 40, height: 40, borderRadius: 8,
            background: selected === bank.id ? 'rgba(255,255,255,0.2)' : bank.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: 'white',
          }}>
            {bank.short}
          </div>
          <span style={{
            fontSize: 11, fontWeight: 600,
            color: selected === bank.id ? 'white' : 'var(--text-primary)',
          }}>
            {bank.name}
          </span>
        </button>
      ))}
    </div>
  );
}
