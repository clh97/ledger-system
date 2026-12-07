import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { CURRENCY_SYMBOLS } from '../utils';

interface CurrencyInputProps {
  valueCents: number | '' | null | undefined;
  onChangeCents: (value: number) => void;
  currency?: string;
  allowNegative?: boolean;
  placeholder?: string;
  required?: boolean;
}

export function CurrencyInput({ valueCents, onChangeCents, currency = 'USD', allowNegative = false, placeholder = '0.00', required = false }: CurrencyInputProps) {
  const [text, setText] = useState(() =>
    valueCents !== undefined && valueCents !== null && valueCents !== ''
      ? (valueCents / 100).toFixed(2)
      : ''
  );

  useEffect(() => {
    const parsed = Math.round(parseFloat(text) * 100);
    if (Number.isNaN(parsed) && (valueCents === 0 || valueCents === '')) return;
    if (parsed !== valueCents && (document.activeElement as HTMLElement | null)?.dataset?.currencyInput !== 'active') {
      setText(valueCents !== undefined && valueCents !== null ? (Number(valueCents) / 100).toFixed(2) : '');
    }
  }, [valueCents]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const regex = allowNegative ? /^-?\d*\.?\d{0,2}$/ : /^\d*\.?\d{0,2}$/;
    if (raw === '' || raw === '-' || regex.test(raw)) {
      setText(raw);
      const num = parseFloat(raw);
      if (!Number.isNaN(num)) {
        onChangeCents(Math.round(num * 100));
      } else {
        onChangeCents(0);
      }
    }
  };

  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-sm font-medium pointer-events-none">
        {(CURRENCY_SYMBOLS as Record<string, string>)[currency] || '$'}
      </span>
      <input
        type="text"
        inputMode="decimal"
        data-currency-input="active"
        value={text}
        onChange={handleChange}
        placeholder={placeholder}
        required={required}
        className="w-full pl-9 pr-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 tabular-nums"
      />
    </div>
  );
}
