import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { departmentsQuery, facetsQuery, productsQuery } from '../api/queries';
import type { ProductQuery } from '../api/types';
import { Filters } from '../components/Filters';
import { Pages } from '../components/Pages';
import { Problem } from '../components/Problem';
import { ProductRow, RowsLoading } from '../components/ProductRow';
import { categoryLink } from '../lib/links';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { products as countProducts } from '../lib/text';

const SORTS = [
  ['price', 'Najjeftinije prvo'],
  ['-price', 'Najskuplje prvo'],
];

/** Every list in the store. What is shown lives in the address, so it can be shared, bookmarked and gone back to. */
export function Catalog() {
  const [params, setParams] = useSearchParams();
  const top = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const search = params.get('search') ?? '';
  const category = params.get('category') ?? '';
  const query: ProductQuery = {
    search,
    category,
    brands: params.get('brand')?.split(',').filter(Boolean) ?? [],
    min: Number(params.get('min')) || undefined,
    max: Number(params.get('max')) || undefined,
    inStock: params.get('stock') === '1' || undefined,
    sort: params.get('sort') ?? '',
    page: Number(params.get('page')) || 1,
  };
  const { data, error, refetch, isPlaceholderData } = useQuery(productsQuery(query));
  const { data: facets } = useQuery(facetsQuery({ search, category }));
  const { data: departments } = useQuery(departmentsQuery);

  const change = (changes: Record<string, string>) =>
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        for (const [key, value] of Object.entries({ page: '', ...changes })) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { preventScrollReset: true, replace: !('page' in changes) },
    );

  // Another page of the list starts at the top of the list.
  const page = query.page;
  const lastPage = useRef(page);
  useEffect(() => {
    if (lastPage.current !== page) top.current?.scrollIntoView();
    lastPage.current = page;
  }, [page]);

  const department = departments?.find((d) => d.name === category || d.categories.some((c) => c.name === category));
  const brand = query.brands?.length === 1 && !category && !search ? query.brands[0] : '';
  const title = search ? `Rezultati za „${search}”` : category || brand || 'Svi proizvodi';
  const used = [query.brands?.length, query.min, query.max, query.inStock].filter(Boolean).length;

  return (
    <>
      <title>{`${title} | TehnoTrade`}</title>
      <div className="wall">
        <div className="wrap flex min-h-44 items-end justify-between gap-6 py-6 sm:min-h-60 sm:py-9">
          <div className="min-w-0">
            {department && department.name !== category && (
              <Link to={categoryLink(department.name)} className="font-medium underline-offset-4 hover:underline">
                {department.name}
              </Link>
            )}
            <h1 className="title mt-1 break-words">{title}</h1>
            {data && <p className="mt-3 text-lg font-medium tabular-nums">{countProducts(data.total)}</p>}
            {department?.name === category && department.categories.length > 0 && (
              <ul className="mt-6 flex max-w-4xl flex-wrap gap-2 max-sm:-mx-4 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-1">
                {department.categories.map((c) => (
                  <li key={c.name} className="shrink-0">
                    <Link to={categoryLink(c.name)} className="flex h-10 items-center gap-2 rounded-control bg-white px-3.5 font-semibold transition-colors hover:bg-ink hover:text-white">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {category && (
            <img
              key={category}
              src={pictureUrl(pictureOf(department && department.name !== category ? [department.name, category] : [category]))}
              alt=""
              className="-my-9 size-44 shrink-0 drop-shadow-[0.5rem_1rem_0.8rem_rgb(120_26_0/0.38)] self-center [view-transition-name:picture] max-sm:hidden lg:-mt-14 lg:-mb-16 lg:size-80"
            />
          )}
        </div>
      </div>

      <div ref={top} className="wrap grid scroll-mt-20 gap-x-14 pt-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:pt-10">
        <div className="flex items-center justify-between gap-3 border-b border-ink pb-3 lg:col-start-2">
          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            aria-expanded={filtersOpen}
            aria-controls="filteri"
            className="btn-quiet h-11 px-4 aria-expanded:bg-ink aria-expanded:text-white lg:hidden"
          >
            <SlidersHorizontal className="size-5" aria-hidden="true" />
            Filteri
            {used > 0 && <span className="grid size-6 place-items-center rounded-full bg-orange text-sm text-ink">{used}</span>}
          </button>
          <p className="text-soft max-lg:sr-only" role="status">
            {data && (data.total ? `Strana ${page} od ${data.pages}` : '')}
          </p>
          <label className="flex items-center gap-3">
            <span className="text-soft max-sm:sr-only">Redosled</span>
            <select value={query.sort} onChange={(event) => change({ sort: event.target.value })} className="input h-11 w-auto pr-8">
              <option value="">{search ? 'Najbliže pretrazi' : 'Po nazivu'}</option>
              {SORTS.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        </div>
        <aside id="filteri" aria-label="Filteri" className={`lg:col-start-1 lg:row-span-2 lg:row-start-1 ${filtersOpen ? 'pt-4 max-lg:border-b max-lg:border-ink max-lg:pb-6 lg:pt-0' : 'max-lg:hidden'}`}>
          <Filters key={`${search} ${category}`} query={query} facets={facets} change={change} />
        </aside>
        <section aria-labelledby="proizvodi" className="min-w-0 lg:col-start-2">
          <h2 id="proizvodi" className="sr-only">
            Proizvodi
          </h2>
          {error ? (
            <Problem error={error} retry={refetch} />
          ) : !data ? (
            <RowsLoading />
          ) : data.total === 0 ? (
            <Nothing search={search} filtered={used > 0} clear={() => change({ brand: '', min: '', max: '', stock: '' })} />
          ) : (
            <>
              <ul className={`transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
                {data.products.map((product) => (
                  // One category is one kind of thing. A picture helps only where they are mixed.
                  <ProductRow key={product.sku} product={product} picture={!category || department?.name === category} />
                ))}
              </ul>
              <Pages page={page!} pages={data.pages} />
            </>
          )}
        </section>
      </div>
    </>
  );
}

function Nothing({ search, filtered, clear }: { search: string; filtered: boolean; clear: () => void }) {
  return (
    <div className="py-14">
      <h2 className="text-2xl font-bold">Nema takvih proizvoda</h2>
      <p className="mt-3 max-w-prose text-soft">
        {filtered
          ? 'Filteri su preuski za ovaj odeljak.'
          : search
            ? 'Probaj sa manje reči ili samo sa brendom, na primer „bosch”.'
            : 'Ovaj odeljak je trenutno prazan.'}
      </p>
      {filtered ? (
        <button type="button" className="btn-dark mt-6" onClick={clear}>
          Skloni filtere
        </button>
      ) : (
        <Link to="/products" className="btn-dark mt-6">
          Svi proizvodi
        </Link>
      )}
    </div>
  );
}
