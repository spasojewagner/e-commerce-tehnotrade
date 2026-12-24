import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { facetsQuery, productsQuery } from '../api/queries';
import { useDebounced } from '../lib/hooks';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { din, plural } from '../lib/text';
import { Problem } from './Problem';
import { ProductRow, RowsLoading } from './ProductRow';

const CHOICES = [
  { category: 'Laptopovi', label: 'Laptop', budget: 60_000 },
  { category: 'Mobilni telefoni', label: 'Telefon', budget: 30_000 },
  { category: 'Televizori', label: 'Televizor', budget: 50_000 },
  { category: 'Veš mašine', label: 'Veš mašina', budget: 40_000 },
  { category: 'Klime', label: 'Klima', budget: 45_000 },
];
const STEP = 1000;

/** What fits a given amount, most expensive first. */
export function Budget() {
  const id = useId();
  const [choice, setChoice] = useState(CHOICES[0]);
  const [budget, setBudget] = useState(choice.budget);
  const max = useDebounced(budget, 200);
  const { data: facets } = useQuery(facetsQuery({ category: choice.category }));
  const { data, error, refetch } = useQuery(productsQuery({ category: choice.category, max, inStock: true, sort: '-price' }));

  // Prices thin out quickly: the slider ends where four fifths of the range would only hold a few models.
  const from = Math.ceil((facets?.min ?? 0) / STEP) * STEP;
  const to = Math.min(Math.ceil((facets?.max ?? 200_000) / STEP) * STEP, choice.budget * 4);

  return (
    <section className="wrap grid gap-x-16 gap-y-10 pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-28" aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className="title">
          Koliko hoćeš da potrošiš?
        </h2>
        <div role="radiogroup" aria-label="Šta kupuješ" className="mt-8 flex flex-wrap gap-2">
          {CHOICES.map((option) => (
            <label
              key={option.category}
              className="flex h-11 items-center rounded-control bg-panel px-4 font-semibold transition-colors hover:bg-line has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name={`${id}-choice`}
                className="sr-only"
                checked={option === choice}
                onChange={() => {
                  setChoice(option);
                  setBudget(option.budget);
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
        <label htmlFor={`${id}-budget`} className="mt-10 block">
          <span className="text-soft">{choice.label} do</span>
          <output htmlFor={`${id}-budget`} className="block text-5xl font-extrabold tracking-tight tabular-nums [font-stretch:112%] sm:text-6xl">
            {din(budget)}
          </output>
        </label>
        <input
          id={`${id}-budget`}
          type="range"
          min={from}
          max={to}
          step={STEP}
          value={budget}
          onChange={(event) => setBudget(Number(event.target.value))}
          aria-valuetext={din(budget)}
          className="slider mt-6 w-full"
        />
        <img
          key={choice.category}
          src={pictureUrl(pictureOf([choice.category]))}
          alt=""
          loading="lazy"
          className="mx-auto mt-8 size-72 transition duration-500 ease-out max-lg:hidden motion-safe:starting:translate-y-4 starting:opacity-0"
        />
      </div>
      <div>
        {error ? (
          <Problem error={error} retry={refetch} />
        ) : (
          <>
            <p className="text-lg text-soft" role="status">
              {data && (data.total ? `${plural(data.total, 'model staje', 'modela staju', 'modela staje')} u tu cenu. Najskuplji među njima:` : 'Ništa na stanju ne staje u tu cenu. Pomeri iznos udesno.')}
            </p>
            {data ? <ul className="mt-3">{data.products.slice(0, 5).map((product) => <ProductRow key={product.sku} product={product} />)}</ul> : <RowsLoading rows={5} />}
            {!!data?.total && data.total > 5 && (
              <Link
                to={`/products?${new URLSearchParams({ category: choice.category, max: String(budget), stock: '1', sort: '-price' })}`}
                className="btn-dark mt-4"
              >
                Pogledaj sve
              </Link>
            )}
          </>
        )}
      </div>
    </section>
  );
}
