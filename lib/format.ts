const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatMoney = (n: number) => money.format(n);
export const formatHours = (h: number) => `${Number(h.toFixed(2))} h`;
export const price = (hours: number, rate: number) => Math.round(hours * rate * 100) / 100;
export const isValidHours = (h: number) => Number.isFinite(h) && h > 0 && h <= 1000;
export const STATUS_LABEL = {
  submitted: 'Submitted',
  estimated: 'Estimated',
  approved: 'Approved',
  declined: 'Declined',
} as const;
