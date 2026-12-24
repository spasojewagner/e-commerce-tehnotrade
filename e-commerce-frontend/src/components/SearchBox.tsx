import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useDeferredValue, useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { productsQuery, useCategoryCounts } from '../api/queries';
import { useDebounced } from '../lib/hooks';
import { categoryLink, productLink, searchLink } from '../lib/links';
import { describe, din, fold, products as countProducts } from '../lib/text';

interface Suggestion {
  to: string;
  text: string;
  note: string;
}

/** Search with suggestions: categories first, then products. */
export function SearchBox() {
  const id = useId();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(-1);
  const query = useDebounced(useDeferredValue(text.trim()), 150);
  const { data } = useQuery({ ...productsQuery({ search: query }), enabled: query.length > 1 });
  const counts = useCategoryCounts();

  // The field shows what is being looked at, also after going back.
  useEffect(() => {
    setText(pathname === '/products' ? (params.get('search') ?? '') : '');
    setOpen(false);
  }, [pathname, search, params]);

  const words = fold(query).split(/\s+/);
  const suggestions: Suggestion[] =
    query.length > 1
      ? [
          ...[...counts]
            .filter(([name]) => words.every((word) => fold(name).includes(word)))
            .slice(0, 3)
            .map(([name, count]) => ({ to: categoryLink(name), text: name, note: countProducts(count) })),
          ...(data?.products.slice(0, 6) ?? []).map((p) => ({
            to: productLink(p.sku),
            text: describe(p.name).title,
            note: din(p.price),
          })),
        ]
      : [];
  const shown = open && suggestions.length > 0;

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (shown && suggestions[picked]) go(suggestions[picked].to);
    else if (text.trim()) go(searchLink(text.trim()));
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false);
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    setOpen(true);
    // -1 is the field itself
    const next = picked + (event.key === 'ArrowDown' ? 1 : -1);
    setPicked(next >= suggestions.length ? -1 : next < -1 ? suggestions.length - 1 : next);
  };

  return (
    <form role="search" onSubmit={submit} className="relative min-w-0 grow" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
      <input
        type="search"
        role="combobox"
        aria-label="Pretraga proizvoda"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-activedescendant={shown && picked >= 0 ? `${id}-${picked}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Traži: frižider bosch, 27&quot; monitor"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setPicked(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={keys}
        className="input h-11 pr-12 [&::-webkit-search-cancel-button]:hidden"
      />
      <button type="submit" aria-label="Traži" className="absolute top-0.5 right-0.5 grid size-10 place-items-center rounded-control hover:bg-panel">
        <Search className="size-5" aria-hidden="true" />
      </button>
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label="Predlozi"
        hidden={!shown}
        className="absolute top-full right-0 z-40 mt-2 max-h-[70dvh] w-full overflow-y-auto rounded-panel border border-line bg-white p-2 shadow-xl shadow-ink/10 max-md:w-[calc(100vw-2rem)]"
      >
        {suggestions.map((suggestion, i) => (
          <li
            key={suggestion.to}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === picked}
            // Keeps the focus in the field, so the list doesn't close before the click.
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => go(suggestion.to)}
            onPointerMove={() => setPicked(i)}
            className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-control px-3 py-1.5 aria-selected:bg-panel"
          >
            <span className="min-w-0 truncate font-semibold">{suggestion.text}</span>
            <span className="shrink-0 text-sm text-soft tabular-nums">{suggestion.note}</span>
          </li>
        ))}
      </ul>
    </form>
  );
}
