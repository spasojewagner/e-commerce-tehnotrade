import { useId, useState, type FormEvent } from 'react';
import type { Facets, ProductQuery } from '../api/types';
import { number } from '../lib/text';

const SHOWN = 10;

/** Brand, price and stock. Every choice goes straight into the address. */
export function Filters({ query, facets, change }: { query: ProductQuery; facets?: Facets; change: (values: Record<string, string>) => void }) {
  const id = useId();
  const [all, setAll] = useState(false);
  const chosen = query.brands ?? [];
  const brands = facets?.brands ?? [];
  // A chosen brand stays in sight even when the list is folded.
  const shown = all ? brands : brands.filter((brand, i) => i < SHOWN || chosen.includes(brand.name));

  const toggle = (name: string) => change({ brand: (chosen.includes(name) ? chosen.filter((b) => b !== name) : [...chosen, name]).join(',') });
  const setPrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    change({ min: String(form.get('min')), max: String(form.get('max')) });
  };
  const any = chosen.length > 0 || query.min || query.max || query.inStock;

  return (
    <div className="space-y-8">
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" checked={!!query.inStock} onChange={(event) => change({ stock: event.target.checked ? '1' : '' })} className="size-5 accent-ink" />
        Samo na stanju
      </label>

      <form onSubmit={setPrice} key={`${query.min} ${query.max}`}>
        <fieldset>
          <legend className="font-bold">Cena u dinarima</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {(['min', 'max'] as const).map((name) => (
              <label key={name} htmlFor={`${id}-${name}`} className="text-sm text-soft">
                {name === 'min' ? 'Od' : 'Do'}
                <input
                  id={`${id}-${name}`}
                  name={name}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  defaultValue={query[name]}
                  placeholder={facets && facets[name] ? number(facets[name]) : ''}
                  className="input mt-1 h-11"
                />
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn-quiet mt-3 h-11 w-full">
          Primeni cenu
        </button>
      </form>

      {brands.length > 1 && (
        <fieldset>
          <legend className="font-bold">Brend</legend>
          <ul className="mt-2">
            {shown.map(({ name, count }) => (
              <li key={name}>
                <label className="flex min-h-10 items-center gap-3 hover:text-rust">
                  <input type="checkbox" checked={chosen.includes(name)} onChange={() => toggle(name)} className="size-5 shrink-0 accent-ink" />
                  <span className="grow">{name}</span>
                  <span className="text-sm text-soft tabular-nums">{number(count)}</span>
                </label>
              </li>
            ))}
          </ul>
          {brands.length > SHOWN && (
            <button type="button" className="link mt-2 min-h-10" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Prikaži manje' : `Svih ${brands.length}`}
            </button>
          )}
        </fieldset>
      )}

      {any && (
        <button type="button" className="btn-quiet w-full" onClick={() => change({ brand: '', min: '', max: '', stock: '' })}>
          Skloni filtere
        </button>
      )}
    </div>
  );
}
