import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from 'react';
import { cn } from '../../lib/format';

interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}

/** Label + control + validation message, used by every form control. */
export function Field({ label, error, hint, required, children }: FieldProps) {
  return (
    <div>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(
        'w-full rounded-xl border-slate-200 bg-white text-sm placeholder:text-slate-400',
        'focus:border-brand-500 focus:ring-brand-500',
        invalid && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border-slate-200 bg-white text-sm placeholder:text-slate-400',
        'focus:border-brand-500 focus:ring-brand-500',
        invalid && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      className={cn(
        'w-full rounded-xl border-slate-200 bg-white text-sm placeholder:text-slate-400',
        'focus:border-brand-500 focus:ring-brand-500',
        invalid && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  );
}
