import type { Currency } from './types';

/** Formats a date string (ISO) for display, e.g. "12 Mar 2026". */
export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDuration(days: number): string {
  if (days <= 0) return 'Day tour';
  const nights = Math.max(days - 1, 0);
  return nights === 0 ? '1 day' : `${days} days · ${nights} night${nights > 1 ? 's' : ''}`;
}

/**
 * Converts an amount stored in LKR into the display currency and formats it
 * with the locale rules of that currency. Payments are always charged in LKR.
 */
export function formatMoney(
  amountLkr: number | null | undefined,
  currency: Currency | undefined,
): string {
  if (amountLkr === null || amountLkr === undefined || Number.isNaN(amountLkr)) return '—';
  const code = currency?.code ?? 'LKR';
  const rate = currency?.rate && currency.rate > 0 ? currency.rate : 1;
  const converted = amountLkr / rate;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: code === 'JPY' ? 0 : 2,
      maximumFractionDigits: code === 'JPY' ? 0 : 2,
    }).format(converted);
  } catch {
    return `${code} ${converted.toFixed(2)}`;
  }
}

/** Formats an amount already expressed in the target currency. */
export function formatPlain(amount: number, currencyCode = 'LKR'): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currencyCode,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

export function initials(name?: string): string {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}
