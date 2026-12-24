import { useId, type InputHTMLAttributes } from 'react';

/** A labelled input. The browser checks it; the message appears below once the form was sent or the field left. */
export function Field({ label, hint, error, className = '', ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="font-semibold">
        {label}
        {!input.required && <span className="font-normal text-soft"> (ako želiš)</span>}
      </label>
      <input id={id} className="input mt-1.5" aria-invalid={!!error} aria-describedby={note ? `${id}-note` : undefined} {...input} />
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'font-semibold text-rust' : 'text-soft'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
