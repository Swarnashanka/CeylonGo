import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Power, Trash2, Map } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../lib/api';
import type { PageResponse, TourCategory, TourDetail, TourSummary } from '../../lib/types';
import { formatDuration } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Input';
import { Badge, categoryLabel } from '../../components/ui/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageLoader } from '../../components/Spinner';
import { Pagination } from '../../components/Pagination';
import { Modal } from '../../components/Modal';
import { TourImage } from '../../components/TourImage';

const categories: TourCategory[] = ['BEACH', 'CULTURE', 'WILDLIFE', 'ADVENTURE', 'HILL_COUNTRY', 'MIXED'];

interface TourFormState {
  title: string;
  slug: string;
  summary: string;
  description: string;
  destination: string;
  category: TourCategory;
  durationDays: string;
  durationNights: string;
  maxGuests: string;
  priceLkr: string;
  discountPercent: string;
  depositPercent: string;
  highlights: string;
  itinerary: string;
  includesList: string;
  excludesList: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
}

const emptyForm: TourFormState = {
  title: '',
  slug: '',
  summary: '',
  description: '',
  destination: '',
  category: 'MIXED',
  durationDays: '1',
  durationNights: '0',
  maxGuests: '8',
  priceLkr: '',
  discountPercent: '0',
  depositPercent: '20',
  highlights: '',
  itinerary: '',
  includesList: '',
  excludesList: '',
  imageUrl: '',
  featured: false,
  active: true,
};

/** Splits the API's '|'-separated list into editable lines. */
const toLines = (value?: string[] | null) => (value ?? []).join('\n');
/** Joins editable lines back into the API's '|'-separated format. */
const fromLines = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('|');

function toPayload(form: TourFormState) {
  return {
    title: form.title.trim(),
    slug: form.slug.trim(),
    summary: form.summary.trim(),
    description: form.description.trim(),
    destination: form.destination.trim(),
    category: form.category,
    durationDays: Number(form.durationDays) || 1,
    durationNights: Number(form.durationNights) || 0,
    maxGuests: Number(form.maxGuests) || 1,
    priceLkr: form.priceLkr,
    discountPercent: form.discountPercent || '0',
    depositPercent: form.depositPercent || '0',
    highlights: fromLines(form.highlights),
    itinerary: fromLines(form.itinerary),
    includesList: fromLines(form.includesList),
    excludesList: fromLines(form.excludesList),
    imageUrl: form.imageUrl.trim(),
    featured: form.featured,
    active: form.active,
  };
}

export function AdminTours() {
  const { push } = useToast();
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<TourSummary> | null>(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<TourSummary | 'new' | null>(null);
  const [form, setForm] = useState<TourFormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<PageResponse<TourSummary>>('/admin/tours', { params: { page, size: 20 } })
      .then(({ data }) => setData(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, push]);

  useEffect(() => {
    load();
  }, [load]);

  async function openEditor(target: TourSummary | 'new') {
    setErrors({});
    setEditing(target);
    if (target === 'new') {
      setForm(emptyForm);
      return;
    }
    try {
      const { data } = await api.get<TourDetail>(`/admin/tours/${target.id}`);
      setForm({
        title: data.title,
        slug: data.slug,
        summary: data.summary,
        description: data.description,
        destination: data.destination,
        category: data.category,
        durationDays: String(data.durationDays),
        durationNights: String(data.durationNights),
        maxGuests: String(data.maxGuests),
        priceLkr: String(data.priceLkr),
        discountPercent: String(data.discountPercent ?? 0),
        depositPercent: String(data.depositPercent ?? 20),
        highlights: toLines(data.highlights),
        itinerary: toLines(data.itinerary),
        includesList: toLines(data.includes),
        excludesList: toLines(data.excludes),
        imageUrl: data.imageUrl ?? '',
        featured: data.featured,
        active: data.active,
      });
    } catch (error) {
      push('error', errorMessage(error));
      setEditing(null);
    }
  }

  function set<K extends keyof TourFormState>(key: K, value: TourFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editing === 'new') {
        await api.post('/admin/tours', payload);
        push('success', `Tour "${payload.title}" created.`);
      } else if (editing) {
        await api.put(`/admin/tours/${editing.id}`, payload);
        push('success', `Tour "${payload.title}" updated.`);
      }
      setEditing(null);
      load();
    } catch (error) {
      setErrors(fieldErrors(error));
      push('error', errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(tour: TourSummary) {
    if (!window.confirm(`Deactivate "${tour.title}"? It disappears from public listings.`)) return;
    setBusyId(tour.id);
    try {
      await api.delete(`/admin/tours/${tour.id}`);
      push('info', `"${tour.title}" deactivated.`);
      load();
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  async function purge(tour: TourSummary) {
    if (!window.confirm(`Permanently delete "${tour.title}"? This cannot be undone.`)) return;
    setBusyId(tour.id);
    try {
      await api.delete(`/admin/tours/${tour.id}/purge`);
      push('info', `"${tour.title}" deleted.`);
      load();
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !data) return <PageLoader label="Loading tours" />;

  const tours = data?.content ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Tour packages</h1>
          <p className="mt-1 text-sm text-slate-500">
            {data ? `${data.totalElements} packages · ${tours.filter((t) => t.active).length} visible on this page` : ''}
          </p>
        </div>
        <Button onClick={() => void openEditor('new')}>
          <Plus className="h-4 w-4" aria-hidden />
          New tour
        </Button>
      </div>

      {tours.length === 0 ? (
        <EmptyState
          title="No tours yet"
          description="Create your first package to start taking bookings."
          icon={<Map className="h-6 w-6" />}
          action={
            <Button onClick={() => void openEditor('new')}>
              <Plus className="h-4 w-4" aria-hidden />
              New tour
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {tours.map((tour) => (
              <article key={tour.id} className="card flex flex-col overflow-hidden">
                <TourImage
                  src={tour.imageUrl}
                  alt={tour.title}
                  category={tour.category}
                  className="h-32 w-full"
                />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      className={
                        tour.active
                          ? 'bg-brand-50 text-brand-700 ring-brand-200'
                          : 'bg-slate-100 text-slate-600 ring-slate-200'
                      }
                    >
                      {tour.active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge className="bg-slate-100 text-slate-600 ring-slate-200">
                      {categoryLabel(tour.category)}
                    </Badge>
                    {tour.featured && (
                      <Badge className="bg-amber-50 text-amber-700 ring-amber-200">Featured</Badge>
                    )}
                  </div>

                  <h2 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900">{tour.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {tour.destination} · {formatDuration(tour.durationDays)}
                  </p>

                  <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-3">
                    <span className="text-lg font-extrabold text-brand-700">
                      LKR {Number(tour.priceLkr).toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400">up to {tour.maxGuests}</span>
                  </div>

                  <div className="mt-3 flex gap-1.5">
                    <Button
                      variant="secondary"
                      className="flex-1 !py-2 text-xs"
                      onClick={() => void openEditor(tour)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Edit
                    </Button>
                    {tour.active ? (
                      <Button
                        variant="secondary"
                        className="!py-2 text-xs"
                        loading={busyId === tour.id}
                        onClick={() => void deactivate(tour)}
                        title="Deactivate"
                      >
                        <Power className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    ) : (
                      <Button
                        variant="danger"
                        className="!py-2 text-xs"
                        loading={busyId === tour.id}
                        onClick={() => void purge(tour)}
                        title="Delete permanently"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
        </>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        wide
        title={editing === 'new' ? 'Create tour package' : 'Edit tour package'}
      >
        <form onSubmit={(event) => void save(event)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" required error={errors.title}>
              <Input
                value={form.title}
                onChange={(event) => set('title', event.target.value)}
                invalid={Boolean(errors.title)}
                placeholder="Yala Safari & Beach Escape"
                required
              />
            </Field>
            <Field
              label="Slug"
              required
              error={errors.slug}
              hint="Lowercase letters, digits and hyphens"
            >
              <Input
                value={form.slug}
                onChange={(event) => set('slug', event.target.value.toLowerCase())}
                invalid={Boolean(errors.slug)}
                placeholder="yala-safari-beach"
                required
              />
            </Field>
          </div>

          <Field label="Short summary" required error={errors.summary}>
            <Input
              value={form.summary}
              onChange={(event) => set('summary', event.target.value)}
              invalid={Boolean(errors.summary)}
              placeholder="One line shown on the tour card"
              maxLength={500}
              required
            />
          </Field>

          <Field label="Description" required error={errors.description}>
            <Textarea
              rows={5}
              value={form.description}
              onChange={(event) => set('description', event.target.value)}
              invalid={Boolean(errors.description)}
              placeholder="Full description of the experience…"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Destination" required error={errors.destination}>
              <Input
                value={form.destination}
                onChange={(event) => set('destination', event.target.value)}
                invalid={Boolean(errors.destination)}
                placeholder="Yala National Park"
                required
              />
            </Field>
            <Field label="Category" required error={errors.category}>
              <Select
                value={form.category}
                onChange={(event) => set('category', event.target.value as TourCategory)}
              >
                {categories.map((value) => (
                  <option key={value} value={value}>
                    {categoryLabel(value)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Days" required error={errors.durationDays}>
              <Input
                type="number"
                min={1}
                value={form.durationDays}
                onChange={(event) => set('durationDays', event.target.value)}
                invalid={Boolean(errors.durationDays)}
              />
            </Field>
            <Field label="Nights" error={errors.durationNights}>
              <Input
                type="number"
                min={0}
                value={form.durationNights}
                onChange={(event) => set('durationNights', event.target.value)}
              />
            </Field>
            <Field label="Max guests" required error={errors.maxGuests}>
              <Input
                type="number"
                min={1}
                value={form.maxGuests}
                onChange={(event) => set('maxGuests', event.target.value)}
                invalid={Boolean(errors.maxGuests)}
              />
            </Field>
            <Field label="Price (LKR)" required error={errors.priceLkr}>
              <Input
                type="number"
                min={1000}
                step="0.01"
                value={form.priceLkr}
                onChange={(event) => set('priceLkr', event.target.value)}
                invalid={Boolean(errors.priceLkr)}
                required
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Discount %" error={errors.discountPercent}>
              <Input
                type="number"
                min={0}
                max={90}
                value={form.discountPercent}
                onChange={(event) => set('discountPercent', event.target.value)}
                invalid={Boolean(errors.discountPercent)}
              />
            </Field>
            <Field label="Deposit %" error={errors.depositPercent} hint="Collected to confirm a booking">
              <Input
                type="number"
                min={0}
                max={100}
                value={form.depositPercent}
                onChange={(event) => set('depositPercent', event.target.value)}
                invalid={Boolean(errors.depositPercent)}
              />
            </Field>
          </div>

          <Field label="Highlights" error={errors.highlights} hint="One per line">
            <Textarea
              rows={3}
              value={form.highlights}
              onChange={(event) => set('highlights', event.target.value)}
              invalid={Boolean(errors.highlights)}
              placeholder={'Leopard spotting\nSunset at the beach'}
            />
          </Field>

          <Field label="Itinerary" error={errors.itinerary} hint="One day per line, in order">
            <Textarea
              rows={4}
              value={form.itinerary}
              onChange={(event) => set('itinerary', event.target.value)}
              invalid={Boolean(errors.itinerary)}
              placeholder={'Pickup from your hotel, drive to Yala…\nMorning jeep safari…'}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Includes" error={errors.includesList} hint="One per line">
              <Textarea
                rows={4}
                value={form.includesList}
                onChange={(event) => set('includesList', event.target.value)}
                invalid={Boolean(errors.includesList)}
                placeholder={'Transport\nEntrance tickets'}
              />
            </Field>
            <Field label="Excludes" error={errors.excludesList} hint="One per line">
              <Textarea
                rows={4}
                value={form.excludesList}
                onChange={(event) => set('excludesList', event.target.value)}
                invalid={Boolean(errors.excludesList)}
                placeholder={'Lunch\nPersonal expenses'}
              />
            </Field>
          </div>

          <Field label="Image" error={errors.imageUrl} hint="/images/tours/example.svg or an https:// URL">
            <Input
              value={form.imageUrl}
              onChange={(event) => set('imageUrl', event.target.value)}
              invalid={Boolean(errors.imageUrl)}
              placeholder="/images/tours/yala.svg"
            />
          </Field>

          <div className="flex flex-wrap gap-5 rounded-xl bg-slate-50 p-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) => set('featured', event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Featured on the homepage
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => set('active', event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Active (bookable)
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" type="button" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing === 'new' ? 'Create tour' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
