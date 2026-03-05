const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  getCustomer: (id) => request(`/customers/${id}`),

  draw: (body) => request('/tranches/draw', { method: 'POST', body: JSON.stringify(body) }),
  refuel: (body) => request('/tranches/refuel', { method: 'POST', body: JSON.stringify(body) }),
  getSchedule: (trancheId) => request(`/tranches/${trancheId}/schedule`),

  initiatePayment: (body) => request('/payments/initiate', { method: 'POST', body: JSON.stringify(body) }),
  webhookPayment: (body) => request('/payments/webhook', { method: 'POST', body: JSON.stringify(body) }),

  getMandate: (customerId) => request(`/mandates/${customerId}`),
  setMandate: (body) => request('/mandates', { method: 'POST', body: JSON.stringify(body) }),
  deleteMandate: (customerId) => request(`/mandates/${customerId}`, { method: 'DELETE' }),

  getWallet: (customerId) => request(`/wallet/${customerId}`),
  spend: (body) => request('/wallet/spend', { method: 'POST', body: JSON.stringify(body) }),

  reset: () => request('/reset', { method: 'POST' }),
};
