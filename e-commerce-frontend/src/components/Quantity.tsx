import { Minus, Plus } from 'lucide-react';

const BUTTON = 'grid h-full w-11 place-items-center rounded-control transition-colors hover:bg-line disabled:text-soft/50 disabled:hover:bg-transparent';

export function Quantity({ value, max, onChange, of }: { value: number; max: number; onChange: (value: number) => void; of: string }) {
  return (
    <div role="group" aria-label={`Količina: ${of}`} className="inline-flex h-12 items-center rounded-control bg-panel">
      <button type="button" aria-label="Manje" disabled={value <= 1} onClick={() => onChange(value - 1)} className={BUTTON}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <output className="min-w-8 text-center font-bold tabular-nums">{value}</output>
      <button type="button" aria-label="Više" disabled={value >= max} onClick={() => onChange(value + 1)} className={BUTTON}>
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
