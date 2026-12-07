import { CURRENCIES, CURRENCY_SYMBOLS } from './constants';

export function formatCents(cents: number, currency = 'USD', showSign = false): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  const amount = safeCents / 100;
  try {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: CURRENCIES.includes(currency) ? currency : 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Math.abs(amount));
    if (safeCents < 0) return `-${formatted}`;
    if (showSign && safeCents > 0) return `+${formatted}`;
    return formatted;
  } catch {
    const sym = (CURRENCY_SYMBOLS as Record<string, string>)[currency] || '$';
    const prefix = safeCents < 0 ? '-' : showSign && safeCents > 0 ? '+' : '';
    return `${prefix}${sym}${Math.abs(amount).toFixed(2)}`;
  }
}

export function formatDate(isoString: string | undefined): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function toDateInputValue(isoString: string | undefined): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function toDateTimeLocalValue(isoString: string | undefined): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getCurrentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
