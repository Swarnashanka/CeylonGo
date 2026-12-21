import { describe, expect, it } from 'vitest';
import { cn, formatDate, formatDateTime, formatDuration, formatMoney, formatPlain, initials } from './format';
import type { Currency } from './types';

const lkr: Currency = { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs', rate: 1 };
const usd: Currency = { code: 'USD', name: 'US Dollar', symbol: '$', rate: 300, enabled: true };

describe('formatDate', () => {
  it('renders a plain ISO date without a time component', () => {
    expect(formatDate('2027-03-14')).toBe('14 Mar 2027');
  });

  it('returns an em dash for missing or unparseable values', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
  });
});

describe('formatDateTime', () => {
  it('renders a date and a time', () => {
    const value = formatDateTime('2027-03-14T09:30:00Z');
    expect(value).toMatch(/\d{1,2} Mar 2027/);
    expect(value).toMatch(/\d{2}:\d{2}/);
  });

  it('returns an em dash when there is nothing to format', () => {
    expect(formatDateTime(null)).toBe('—');
  });
});

describe('formatDuration', () => {
  it('describes day tours separately', () => {
    expect(formatDuration(0)).toBe('Day tour');
    expect(formatDuration(1)).toBe('1 day');
  });

  it('adds nights for multi-day tours', () => {
    expect(formatDuration(2)).toBe('2 days · 1 night');
    expect(formatDuration(5)).toBe('5 days · 4 nights');
  });
});

describe('formatMoney', () => {
  it('never prints an amount it cannot read', () => {
    expect(formatMoney(null, lkr)).toBe('—');
    expect(formatMoney(undefined, lkr)).toBe('—');
    expect(formatMoney(Number.NaN, lkr)).toBe('—');
  });

  it('formats LKR amounts', () => {
    expect(formatMoney(250000, lkr)).toContain('250,000');
    expect(formatMoney(0, undefined)).toContain('0.00');
  });

  it('converts for display only using the currency rate', () => {
    // 250,000 LKR at 300 LKR per USD displays as 833.33 USD.
    expect(formatMoney(250000, usd)).toContain('833.33');
  });

  it('formats an amount already expressed in the target currency', () => {
    expect(formatPlain(1234.5)).toContain('1,234.50');
  });
});

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('Cher')).toBe('C');
  });

  it('has a placeholder for missing names', () => {
    expect(initials(undefined)).toBe('?');
    expect(initials('')).toBe('?');
  });
});

describe('cn', () => {
  it('joins only the truthy class names', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b');
    expect(cn()).toBe('');
  });
});
