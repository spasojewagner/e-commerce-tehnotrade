import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';

const LINK = 'grid h-11 min-w-11 place-items-center rounded-control px-2 font-semibold tabular-nums transition-colors hover:bg-panel';

export function Pages({ page, pages }: { page: number; pages: number }) {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  if (pages < 2) return null;

  const to = (n: number) => {
    const next = new URLSearchParams(params);
    if (n === 1) next.delete('page');
    else next.set('page', String(n));
    return `${pathname}?${next}`;
  };
  // The first, the last and the ones around the current page.
  const numbers = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);

  return (
    <nav aria-label="Strane" className="mt-8 flex items-center gap-1">
      {page > 1 && (
        <Link to={to(page - 1)} preventScrollReset className={LINK} aria-label="Prethodna strana">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>
      )}
      {numbers.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - numbers[i - 1] > 1 && <span className="px-1 text-soft">…</span>}
          <Link to={to(n)} preventScrollReset aria-current={n === page ? 'page' : undefined} aria-label={`Strana ${n}`} className={`${LINK} aria-[current]:bg-ink aria-[current]:text-white`}>
            {n}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link to={to(page + 1)} preventScrollReset className={LINK} aria-label="Sledeća strana">
          <ChevronRight className="size-5" aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}
