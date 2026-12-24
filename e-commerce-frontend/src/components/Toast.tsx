import { X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { describe } from '../lib/text';
import { useCart } from '../store/cart';

/** Says what went into the cart. */
export function Toast() {
  const { added, dismiss } = useCart();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [added, dismiss]);
  useEffect(dismiss, [pathname, dismiss]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-4 sm:justify-end sm:p-6">
      {added && (
        <div
          key={added.at}
          className="pointer-events-auto flex w-full max-w-md items-center gap-4 rounded-panel bg-ink py-3 pr-3 pl-5 text-white shadow-xl shadow-ink/20 transition duration-300 ease-out starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none"
        >
          <p className="min-w-0 grow">
            <span className="block text-sm text-white/75">U korpi je</span>
            <span className="block truncate font-semibold">{describe(added.name).title}</span>
          </p>
          <Link to="/cart" className="btn h-10 bg-orange px-4 text-ink hover:bg-white focus-visible:outline-white">
            Korpa
          </Link>
          <button type="button" onClick={dismiss} aria-label="Zatvori" className="grid size-10 shrink-0 place-items-center rounded-control hover:bg-white/15 focus-visible:outline-white">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
