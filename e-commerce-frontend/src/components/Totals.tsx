import type { ReactNode } from 'react';
import { FREE_FROM } from '../lib/shipping';
import { din } from '../lib/text';

export function Totals({ subtotal, shipping, total, children }: { subtotal: number; shipping: number; total: number; children?: ReactNode }) {
  return (
    <section aria-label="Ukupno" className="rounded-panel bg-panel p-6 lg:sticky lg:top-24">
      <dl className="space-y-3">
        <div className="flex justify-between gap-4">
          <dt className="text-soft">Proizvodi</dt>
          <dd className="font-semibold tabular-nums">{din(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-soft">Dostava</dt>
          <dd className="font-semibold tabular-nums">{shipping ? din(shipping) : 'besplatna'}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 pt-3">
          <dt className="font-bold">Ukupno</dt>
          <dd className="text-3xl font-extrabold tabular-nums">{din(total)}</dd>
        </div>
      </dl>
      {shipping > 0 && subtotal > 0 && <p className="mt-3 text-sm text-soft">Još {din(FREE_FROM - subtotal)} do besplatne dostave.</p>}
      {children}
    </section>
  );
}
