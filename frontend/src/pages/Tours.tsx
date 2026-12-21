import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../lib/api';
import type { PageResponse, TourCategory, TourSummary } from '../lib/types';
import { cn } from '../lib/format';
import { categoryLabel } from '../components/ui/Badge';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { Pagination } from '../components/Pagination';
import { TourCard } from '../components/TourCard';

const categories: Array<TourCategory | 'ALL'> = [
  'ALL',
  'BEACH',
  'CULTURE',
  'WILDLIFE',
  'ADVENTURE',
  'HILL_COUNTRY',
  'MIXED',
];

const durations = [
  { label: 'Any length', value: '' },
  { label: 'Day tours', value: '1' },
  { label: '2–3 days', value: '2-3' },
  { label: '4+ days', value: '4+' },
];

interface SearchParams {
  page: number;
  size: number;
  category?: string;
  q?: string;
  maxPrice?: number;
  sort: string;
}

export function Tours() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<PageResponse<TourSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const page = Number(params.get('page') ?? 0);
  const category = params.get('category') ?? 'ALL';
  const q = params.get('q') ?? '';
  const duration = params.get('duration') ?? '';
  const sort = params.get('sort') ?? 'rating,desc';
  const maxPrice = params.get('maxPrice') ?? '';

  // Local mirror of the search box so typing is not throttled by the router.
  const [query, setQuery] = useState(q);
  useEffect(() => setQuery(q), [q]);

  const request = useMemo<SearchParams>(() => {
    const next: SearchParams = { page, size: 9, sort };
    if (q) next.q = q;
    if (category !== 'ALL') next.category = category;
    if (maxPrice) next.maxPrice = Number(maxPrice);
    return next;
  }, [page, category, q, sort, maxPrice]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const query2: Record<string, string | number> = {
      page: request.page,
      size: request.size,
      sort: request.sort,
    };
    if (request.q) query2.q = request.q;
    if (request.category) query2.category = request.category;
    if (request.maxPrice) query2.maxPrice = request.maxPrice;

    api
      .get<PageResponse<TourSummary>>('/tours', { params: query2 })
      .then(({ data }) => active && setData(data))
      .catch(() => active && setData({ content: [], page: 0, size: 9, totalElements: 0, totalPages: 0 }))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [request]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    const isDefault = !value || (key === 'category' && value === 'ALL');
    if (isDefault) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setParams(next);
  }

  function clearFilters() {
    setParams(new URLSearchParams());
  }

  const activeFilterCount =
    (category !== 'ALL' ? 1 : 0) + (q ? 1 : 0) + (duration ? 1 : 0) + (maxPrice ? 1 : 0);

  // Day-tour / multi-day filters are applied client side on top of the API page.
  const visibleTours = (data?.content ?? []).filter((tour) => {
    if (duration === '1') return tour.durationDays === 1;
    if (duration === '2-3') return tour.durationDays >= 2 && tour.durationDays <= 3;
    if (duration === '4+') return tour.durationDays >= 4;
    return true;
  });

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Explore Sri Lanka</h1>
          <p className="mt-2 text-slate-500">
            {data
              ? `${data.totalElements} tour${data.totalElements === 1 ? '' : 's'} available`
              : 'Loading tours…'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          className="btn-secondary lg:hidden"
          aria-expanded={filtersOpen}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Filters
          {activeFilterCount > 0 && (
            <span className="badge bg-brand-600 text-white ring-0">{activeFilterCount}</span>
          )}
        </button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_1fr]">
        {/* ------------------------------------------------------- sidebar */}
        <aside
          className={cn(
            'space-y-6 lg:sticky lg:top-24 lg:block',
            filtersOpen ? 'block' : 'hidden',
          )}
          aria-label="Tour filters"
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              update('q', query.trim());
            }}
          >
            <label className="label" htmlFor="tour-search">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                id="tour-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. safari, beach…"
                className="input !pl-9"
              />
            </div>
          </form>

          <div>
            <p className="label">Category</p>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => update('category', value)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-semibold transition',
                    category === value
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {value === 'ALL' ? 'All' : categoryLabel(value as TourCategory)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Duration</p>
            <div className="space-y-1.5">
              {durations.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <input
                    type="radio"
                    name="duration"
                    checked={duration === option.value}
                    onChange={() => update('duration', option.value)}
                    className="h-4 w-4 border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Max price per person</p>
            <select
              value={maxPrice}
              onChange={(event) => update('maxPrice', event.target.value)}
              className="input"
            >
              <option value="">Any price</option>
              <option value="15000">Under LKR 15,000</option>
              <option value="30000">Under LKR 30,000</option>
              <option value="60000">Under LKR 60,000</option>
              <option value="100000">Under LKR 100,000</option>
            </select>
          </div>

          <div>
            <p className="label">Sort by</p>
            <select value={sort} onChange={(event) => update('sort', event.target.value)} className="input">
              <option value="rating,desc">Top rated</option>
              <option value="priceLkr,asc">Price: low to high</option>
              <option value="priceLkr,desc">Price: high to low</option>
              <option value="durationDays,asc">Shortest first</option>
              <option value="title,asc">A → Z</option>
            </select>
          </div>

          {activeFilterCount > 0 && (
            <button type="button" onClick={clearFilters} className="btn-ghost w-full !justify-start !px-2 text-rose-600">
              <X className="h-4 w-4" aria-hidden />
              Clear all filters
            </button>
          )}
        </aside>

        {/* ---------------------------------------------------------- grid */}
        <section aria-label="Tour results">
          {loading ? (
            <PageLoader label="Finding tours" />
          ) : visibleTours.length === 0 ? (
            <EmptyState
              title="No tours match your filters"
              description="Try widening the price range, clearing the search term or picking another category."
              action={
                <button type="button" onClick={clearFilters} className="btn-primary">
                  Reset filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visibleTours.map((tour) => (
                  <TourCard key={tour.id} tour={tour} />
                ))}
              </div>
              <Pagination
                page={data?.page ?? 0}
                totalPages={data?.totalPages ?? 0}
                onChange={(next) => update('page', String(next))}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
