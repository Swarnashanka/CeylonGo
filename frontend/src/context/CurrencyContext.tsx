import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import api from '../lib/api';
import { formatMoney } from '../lib/format';
import type { Currency } from '../lib/types';

interface CurrencyContextValue {
  currencies: Currency[];
  selected: Currency | undefined;
  selectedCode: string;
  select: (code: string) => void;
  /** Formats an LKR amount in the currently selected display currency. */
  format: (amountLkr: number | null | undefined) => string;
  convert: (amountLkr: number) => number;
  loading: boolean;
}

const STORAGE_KEY = 'touristpay.currency';
const FALLBACK = 'USD';

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY) ?? FALLBACK,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get<Currency[]>('/currencies')
      .then(({ data }) => {
        if (!active) return;
        setCurrencies(data);
        if (!data.some((c) => c.code === selectedCode)) {
          const fallback = data.find((c) => c.code === FALLBACK) ?? data[0];
          if (fallback) setSelectedCode(fallback.code);
        }
      })
      .catch(() => {
        // prices stay displayed in LKR if rates cannot be loaded
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = useCallback((code: string) => {
    setSelectedCode(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // storage may be unavailable (private mode) - selection is still applied
    }
  }, []);

  const selected = useMemo(
    () => currencies.find((c) => c.code === selectedCode),
    [currencies, selectedCode],
  );

  const convert = useCallback(
    (amountLkr: number) => {
      if (!selected || !selected.rate || selected.rate <= 0) return amountLkr;
      return amountLkr / selected.rate;
    },
    [selected],
  );

  const format = useCallback(
    (amountLkr: number | null | undefined) => formatMoney(amountLkr, selected),
    [selected],
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({ currencies, selected, selectedCode, select, format, convert, loading }),
    [currencies, selected, selectedCode, select, format, convert, loading],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used inside <CurrencyProvider>');
  return context;
}
