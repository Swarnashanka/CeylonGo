import { useCallback, useEffect, useState } from 'react';
import { Coins, Pencil, RefreshCw } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../lib/api';
import type { Currency } from '../../lib/types';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageLoader } from '../../components/Spinner';
import { Modal } from '../../components/Modal';

/**
 * Exchange rates are display-only: every charge is made in LKR. Editing a rate
 * here changes how prices are shown to tourists, never what they pay.
 */
export function AdminCurrencies() {
  const { push } = useToast();
  const { loading: ratesLoading } = useCurrency();

  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const [target, setTarget] = useState<Currency | null>(null);
  const [form, setForm] = useState({ rate: '', name: '', symbol: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<Currency[]>('/admin/currencies')
      .then(({ data }) => setCurrencies(data))
      .catch((error) => push('error', errorMessage(error)))
      .finally(() => setLoading(false));
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  function openEditor(currency: Currency) {
    setTarget(currency);
    setErrors({});
    setForm({
      rate: String(currency.rate),
      name: currency.name,
      symbol: currency.symbol,
    });
  }

  async function save() {
    if (!target) return;
    setErrors({});
    setSaving(true);
    try {
      await api.put(`/admin/currencies/${target.code}`, {
        code: target.code,
        name: form.name.trim(),
        symbol: form.symbol.trim(),
        rate: form.rate,
        enabled: target.enabled ?? true,
      });
      push('success', `${target.code} updated to LKR ${form.rate} per unit.`);
      setTarget(null);
      load();
    } catch (error) {
      setErrors(fieldErrors(error));
      push('error', errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(currency: Currency) {
    setBusyCode(currency.code);
    try {
      await api.put(`/admin/currencies/${currency.code}`, {
        code: currency.code,
        rate: currency.rate,
        enabled: !(currency.enabled ?? true),
      });
      push(
        'info',
        `${currency.code} ${currency.enabled ? 'hidden from' : 'shown in'} the currency picker.`,
      );
      load();
    } catch (error) {
      push('error', errorMessage(error));
    } finally {
      setBusyCode(null);
    }
  }

  if ((loading && currencies.length === 0) || ratesLoading) {
    return <PageLoader label="Loading currencies" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Currencies</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Rates are <strong>LKR per 1 unit</strong> and only affect how prices are displayed.
            Every booking and payment is charged in LKR regardless of the picker.
          </p>
        </div>
        <Button variant="secondary" onClick={load}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          Refresh
        </Button>
      </div>

      {currencies.length === 0 ? (
        <EmptyState
          title="No currencies configured"
          description="Seed data should have inserted the standard currency list."
          icon={<Coins className="h-6 w-6" />}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3.5 font-semibold">Code</th>
                <th className="px-5 py-3.5 font-semibold">Name</th>
                <th className="px-5 py-3.5 font-semibold">Symbol</th>
                <th className="px-5 py-3.5 font-semibold">Rate (LKR)</th>
                <th className="px-5 py-3.5 font-semibold">Visible</th>
                <th className="px-5 py-3.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currencies.map((currency) => (
                <tr key={currency.code} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-sm font-bold text-slate-800">
                      {currency.code}
                    </span>
                    {currency.code === 'LKR' && (
                      <Badge className="ml-2 bg-brand-50 text-brand-700 ring-brand-200">
                        Base
                      </Badge>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{currency.name}</td>
                  <td className="px-5 py-3.5 text-slate-500">{currency.symbol}</td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {Number(currency.rate).toLocaleString(undefined, {
                      maximumFractionDigits: 6,
                    })}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      disabled={currency.code === 'LKR' || busyCode === currency.code}
                      onClick={() => void toggle(currency)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        currency.enabled ?? true
                          ? 'bg-brand-50 text-brand-700 ring-brand-200'
                          : 'bg-slate-100 text-slate-500 ring-slate-200'
                      }`}
                      title={currency.code === 'LKR' ? 'The base currency is always visible' : 'Toggle visibility'}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          currency.enabled ?? true ? 'bg-brand-500' : 'bg-slate-400'
                        }`}
                        aria-hidden
                      />
                      {(currency.enabled ?? true) ? 'Shown' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Button
                      variant="secondary"
                      className="!px-2.5 !py-1.5 text-xs"
                      onClick={() => openEditor(currency)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Edit rate
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-slate-400">
        Tip: run a currency sync job or update rates manually before peak season — displayed
        prices drift from the LKR charge otherwise.
      </p>

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={`Edit ${target?.code ?? ''} — ${target?.name ?? ''}`}
      >
        <div className="space-y-4">
          <Field
            label="Rate (LKR per 1 unit)"
            required
            error={errors.rate}
            hint={`Tourists see LKR ${Number(target?.rate ?? 0).toLocaleString()} per ${target?.code} today`}
          >
            <Input
              type="number"
              step="0.000001"
              min="0.000001"
              value={form.rate}
              onChange={(event) => setForm((c) => ({ ...c, rate: event.target.value }))}
              invalid={Boolean(errors.rate)}
              required
            />
          </Field>

          <Field label="Display name" error={errors.name}>
            <Input
              value={form.name}
              onChange={(event) => setForm((c) => ({ ...c, name: event.target.value }))}
              invalid={Boolean(errors.name)}
              maxLength={60}
            />
          </Field>

          <Field label="Symbol" error={errors.symbol}>
            <Input
              value={form.symbol}
              onChange={(event) => setForm((c) => ({ ...c, symbol: event.target.value }))}
              invalid={Boolean(errors.symbol)}
              maxLength={8}
            />
          </Field>

          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Changing a rate updates displayed prices immediately. Amounts already charged or
            booked stay at their original LKR value.
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={() => setTarget(null)}>
            Cancel
          </Button>
          <Button type="button" loading={saving} onClick={() => void save()}>
            Save rate
          </Button>
        </div>
      </Modal>
    </div>
  );
}
