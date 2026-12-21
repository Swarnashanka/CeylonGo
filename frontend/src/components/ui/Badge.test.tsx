import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BookingBadge, CategoryBadge, PaymentBadge, categoryLabel } from './Badge';

describe('BookingBadge', () => {
  it('renders the status text with its colour class', () => {
    render(<BookingBadge status="CONFIRMED" />);
    const badge = screen.getByText('CONFIRMED');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-brand-50');
    expect(badge.className).toContain('text-brand-700');
  });

  it('uses a warning style for pending bookings', () => {
    render(<BookingBadge status="PENDING" />);
    expect(screen.getByText('PENDING').className).toContain('bg-amber-50');
  });

  it('uses a danger style for cancelled bookings', () => {
    render(<BookingBadge status="CANCELLED" />);
    expect(screen.getByText('CANCELLED').className).toContain('bg-rose-50');
  });
});

describe('PaymentBadge', () => {
  it('renders every payment state', () => {
    const { rerender } = render(<PaymentBadge status="PENDING" />);
    expect(screen.getByText('PENDING')).toBeInTheDocument();

    rerender(<PaymentBadge status="PAID" />);
    expect(screen.getByText('PAID').className).toContain('bg-brand-50');

    rerender(<PaymentBadge status="REFUNDED" />);
    expect(screen.getByText('REFUNDED').className).toContain('bg-ocean-50');
  });
});

describe('CategoryBadge', () => {
  it('shows a human readable label', () => {
    render(<CategoryBadge category="WILDLIFE" />);
    expect(screen.getByText('Wildlife')).toBeInTheDocument();
  });

  it('maps every category used by the seed data', () => {
    expect(categoryLabel('BEACH')).toBe('Beach');
    expect(categoryLabel('CULTURE')).toBe('Culture');
    expect(categoryLabel('WILDLIFE')).toBe('Wildlife');
    expect(categoryLabel('ADVENTURE')).toBe('Adventure');
    expect(categoryLabel('HILL_COUNTRY')).toBe('Hill country');
    expect(categoryLabel('MIXED')).toBe('Grand tour');
  });
});
