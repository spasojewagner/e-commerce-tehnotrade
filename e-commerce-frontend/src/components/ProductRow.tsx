import { Link } from 'react-router-dom';
import type { Product } from '../api/types';
import { productLink } from '../lib/links';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { describe, din, plural } from '../lib/text';
import { useCart } from '../store/cart';
import { Specs } from './Specs';

/** A product as a line in a catalog: what it is, what it can do, what it costs. */
export function ProductRow({ product, picture = false }: { product: Product; picture?: boolean }) {
  const add = useCart((cart) => cart.add);
  const { title, specs } = describe(product.name);
  const inStock = product.stock > 0;

  return (
    <li className="group relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 border-t border-line py-5 first:border-t-0 sm:gap-x-8 md:grid-cols-[1fr_9.5rem_7.5rem]">
      <div className="flex min-w-0 items-center gap-4 max-md:col-span-2">
        {picture && <img src={pictureUrl(pictureOf(product.categories))} alt="" loading="lazy" className="size-16 shrink-0" />}
        <div className="min-w-0">
          <h3 className="text-lg leading-snug font-bold">
            {/* The whole row leads to the product; the button lies above the link. */}
            <Link to={productLink(product.sku)} viewTransition className="group-hover:text-rust before:absolute before:inset-0">
              {title}
            </Link>
          </h3>
          <Specs specs={specs} />
        </div>
      </div>
      <p className="md:text-right">
        <span className="block text-xl font-bold tabular-nums">{din(product.price)}</span>
        <span className={`text-sm ${product.stock > 0 && product.stock <= 3 ? 'font-semibold text-rust' : 'text-soft'}`}>
          {!inStock ? 'Nema na stanju' : product.stock <= 3 ? `Još ${plural(product.stock, 'komad', 'komada', 'komada')}` : 'Na stanju'}
        </span>
      </p>
      <button
        type="button"
        disabled={!inStock}
        onClick={() => add(product)}
        aria-label={`U korpu: ${title}`}
        className="btn-quiet relative h-11 px-4 group-hover:bg-orange hover:bg-ink hover:text-white disabled:invisible"
      >
        U korpu
      </button>
    </li>
  );
}

export function RowsLoading({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-8 border-t border-line py-5 first:border-t-0">
          <div className="grow">
            <div className="skeleton h-6 w-3/5" />
            <div className="skeleton mt-3 h-4 w-4/5" />
          </div>
          <div className="skeleton h-11 w-32" />
        </div>
      ))}
    </div>
  );
}
