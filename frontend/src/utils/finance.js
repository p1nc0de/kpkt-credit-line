export const APR_BPS = 1800;   // 18% annual
export const FEE_RATE = 0.05;  // 5% processing fee

export function calcMonthlyPayment(principalCents, aprBps, termMonths) {
  const r = (aprBps / 10000) / 12;
  if (r === 0) return Math.ceil(principalCents / termMonths);
  const factor = Math.pow(1 + r, termMonths);
  return Math.ceil(principalCents * r * factor / (factor - 1));
}
