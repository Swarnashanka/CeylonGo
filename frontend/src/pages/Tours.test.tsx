import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import api from '../lib/api';
import type { Currency, PageResponse, TourSummary } from '../lib/types';
import { CurrencyProvider } from '../context/CurrencyContext';
import { Tours } from './Tours';

const dayTour: TourSummary = {
  id: 1,
  slug: 'galle-fort-day-trip',
  title: 'Galle Fort Day Trip',
  summary: 'Walk the ramparts of the old fort with a local guide.',
  destination: 'Galle',
  category: 'CULTURE',
  durationDays: 1,
  durationNights: 0,
  maxGuests: 8,
  priceLkr: 12000,
  discountPercent: 0,
  discountedPriceLkr: 12000,
  rating: 4.7,
  reviewCount: 42,
  imageUrl: '/images/tours/culture.svg',
  featured: true,
  active: true,
};

const safari: TourSummary = {
  ...dayTour,
  id: 2,
  slug: 'yala-safari-escape',
  title: 'Yala Safari Escape',
  summary: 'Two mornings of jeep safari and a night under the stars.',
  destination: 'Yala National Park',
  category: 'WILDLIFE',
  durationDays: 3,
  durationNights: 2,
  priceLkr: 86000,
  discountedPriceLkr: 78000,
  discountPercent: 9,
  rating: 4.9,
  reviewCount: 143,
};

const currencies: Currency[] = [
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs', rate: 1 },
  { code: 'USD', name: 'US Dollar', symbol: '$', rate: 300, enabled: true },
];

type GetArgs = [url: string, config?: { params?: Record<string, string | number> }];

function renderTours(entry = '/tours', tours: TourSummary[] = [dayTour, safari]) {
  const page: PageResponse<TourSummary> = {
    content: tours,
    page: 0,
    size: 9,
    totalElements: tours.length,
    totalPages: 1,
  };

  const get = vi.fn((url: string) => {
    if (url === '/currencies') return Promise.resolve({ data: currencies });
    return Promise.resolve({ data: page });
  });

  vi.spyOn(api, 'get').mockImplementation(get as never);

  render(
    <MemoryRouter initialEntries={[entry]}>
      <CurrencyProvider>
        <Tours />
      </CurrencyProvider>
    </MemoryRouter>,
  );

  return { get: get as unknown as { mock: { calls: GetArgs[] } } };
}

function tourCall(get: { mock: { calls: GetArgs[] } }) {
  return get.mock.calls.find(([url]) => url === '/tours');
}

describe('Tours page', () => {
  it('loads a default page of tours and renders every card', async () => {
    const { get } = renderTours();

    expect(await screen.findByText('Galle Fort Day Trip')).toBeInTheDocument();
    expect(screen.getByText('Yala Safari Escape')).toBeInTheDocument();
    expect(screen.getByText('2 tours available')).toBeInTheDocument();

    expect(tourCall(get)?.[1]?.params).toEqual({ page: 0, size: 9 });
  });

  it('sends the active filters to the API', async () => {
    const { get } = renderTours('/tours?search=yala&category=WILDLIFE&maxPrice=50000');

    await screen.findByText('Yala Safari Escape');
    expect(tourCall(get)?.[1]?.params).toEqual({
      page: 0,
      size: 9,
      search: 'yala',
      category: 'WILDLIFE',
      maxPrice: 50000,
    });
  });

  it('applies the length filter to the loaded page', async () => {
    renderTours('/tours?duration=1');

    expect(await screen.findByText('Galle Fort Day Trip')).toBeInTheDocument();
    // The 3-day safari is filtered out client side.
    expect(screen.queryByText('Yala Safari Escape')).not.toBeInTheDocument();
  });

  it('shows an empty result instead of crashing when the API fails', async () => {
    vi.spyOn(api, 'get').mockImplementation(((url: string) =>
      url === '/currencies'
        ? Promise.resolve({ data: currencies })
        : Promise.reject(new Error('offline'))) as never);

    render(
      <MemoryRouter initialEntries={['/tours']}>
        <CurrencyProvider>
          <Tours />
        </CurrencyProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('0 tours available')).toBeInTheDocument();
  });
});
