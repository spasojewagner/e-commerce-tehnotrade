import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { productQuery, productsQuery } from '../api/queries';
import type { Product } from '../api/types';
import { ProductRow } from '../components/ProductRow';
import { Quantity } from '../components/Quantity';
import { brandLink, categoryLink } from '../lib/links';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { FREE_FROM, shippingFor } from '../lib/shipping';
import { colorOf, describe, din, plural } from '../lib/text';
import { useCart } from '../store/cart';
import { Missing } from './Missing';

export function ProductPage() {
  const { sku = '' } = useParams();
  const { data: product, error } = useQuery(productQuery(sku));
  if (error) return <Missing />;
  if (!product) {
    return (
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-2 lg:gap-16 lg:pt-12" aria-busy="true">
        <div className="skeleton aspect-square rounded-panel" />
        <div className="space-y-5">
          <div className="skeleton h-12 w-4/5" />
          <div className="skeleton h-10 w-1/3" />
          <div className="skeleton h-40" />
        </div>
      </div>
    );
  }
  return <Details key={product.sku} product={product} />;
}

function Details({ product }: { product: Product }) {
  const add = useCart((cart) => cart.add);
  const [quantity, setQuantity] = useState(1);
  const { title, specs } = describe(product.name);
  const [department, category = department] = product.categories;
  const inStock = product.stock > 0;
  // Its neighbours on the shelf: same category, a quarter cheaper to a quarter more expensive.
  const { data: similar } = useQuery(
    productsQuery({ category, min: Math.round(product.price * 0.75), max: Math.round(product.price * 1.25), inStock: true, sort: 'price' }),
  );
  const others = similar?.products.filter((p) => p.sku !== product.sku).slice(0, 5) ?? [];

  return (
    <>
      <title>{`${title} | TehnoTrade`}</title>
      <article className="wrap grid items-start gap-x-16 gap-y-8 pt-4 sm:pt-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-12">
        <Photos product={product} title={title} />
        <div>
          <nav aria-label="Gde se nalazi" className="flex flex-wrap gap-x-2 text-soft">
            {product.categories.map((name, i) => (
              <span key={name} className="contents">
                {i > 0 && <span aria-hidden="true">/</span>}
                <Link to={categoryLink(name)} className="underline-offset-4 hover:text-ink hover:underline">
                  {name}
                </Link>
              </span>
            ))}
          </nav>
          <h1 className="mt-3 text-3xl leading-[1.08] font-bold sm:text-4xl">{title}</h1>
          <p className="mt-6 text-4xl font-extrabold tabular-nums [font-stretch:108%]">{din(product.price)}</p>
          <p className={`mt-1 ${inStock ? 'text-soft' : 'font-semibold text-rust'}`}>
            {inStock ? `Na stanju, ${plural(product.stock, 'komad', 'komada', 'komada')}` : 'Trenutno nema na stanju'}
          </p>
          {inStock && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Quantity value={quantity} max={product.stock} onChange={setQuantity} of={title} />
              <button type="button" className="btn-main grow px-8 sm:grow-0" onClick={() => add(product, quantity)}>
                U korpu
              </button>
            </div>
          )}
          <p className="mt-5 text-soft">
            {shippingFor(product.price * quantity) === 0
              ? 'Dostava je besplatna.'
              : `Dostava ${din(shippingFor(product.price * quantity))}, besplatna od ${din(FREE_FROM)}.`}{' '}
            Plaćanje pouzećem.
          </p>

          {specs.length > 0 && (
            <section className="mt-10" aria-label="Osobine">
              <h2 className="text-xl font-bold">Osobine</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {specs.map((spec, i) => (
                  <li key={i} className="flex min-h-11 items-center gap-2 rounded-control bg-panel px-3.5 py-1.5 font-semibold">
                    {colorOf(spec) && <span className="size-4 rounded-full border border-ink/25" style={{ background: colorOf(spec) }} aria-hidden="true" />}
                    {spec}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {product.description && (
            <section className="mt-10" aria-label="Opis">
              <h2 className="text-xl font-bold">Opis</h2>
              <p className="mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line text-soft">{product.description}</p>
            </section>
          )}
          <p className="mt-10 text-sm text-soft">
            {product.brand && (
              <>
                Brend{' '}
                <Link to={brandLink(product.brand)} className="link">
                  {product.brand}
                </Link>
                {', '}
              </>
            )}
            {product.brand ? 'šifra' : 'Šifra'} <span className="break-all">{product.sku}</span>
          </p>
        </div>
      </article>

      {others.length > 0 && (
        <section className="wrap pt-20" aria-labelledby="slicno">
          <h2 id="slicno" className="text-2xl font-bold sm:text-3xl">
            Slična cena u istom odeljku
          </h2>
          <ul className="mt-4">
            {others.map((other) => (
              <ProductRow key={other.sku} product={other} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Real photos when the product has them and they load, otherwise the picture of its category. */
function Photos({ product, title }: { product: Product; title: string }) {
  const [broken, setBroken] = useState<string[]>([]);
  const [chosen, setChosen] = useState(0);
  const photos = (product.images ?? []).filter((url) => !broken.includes(url));
  const photo = photos[chosen] ?? photos[0];

  if (!photo) {
    return (
      <figure className="wall rounded-panel p-4 pb-5 sm:px-10 sm:pt-6 sm:pb-8">
        <img src={pictureUrl(pictureOf(product.categories))} alt="" className="mx-auto aspect-square w-full max-w-xl [view-transition-name:picture]" />
        <figcaption className="text-center text-sm font-medium">Ilustracija vrste proizvoda, ne ovog modela</figcaption>
      </figure>
    );
  }
  return (
    <div>
      <img
        src={photo}
        alt={title}
        onError={() => setBroken((before) => [...before, photo])}
        className="aspect-square w-full rounded-panel border border-line object-contain p-6 [view-transition-name:picture]"
      />
      {photos.length > 1 && (
        <ul className="mt-3 flex gap-3 overflow-x-auto p-1">
          {photos.map((url, i) => (
            <li key={url} className="shrink-0">
              <button type="button" aria-label={`Slika ${i + 1}`} aria-pressed={url === photo} onClick={() => setChosen(i)} className="size-20 rounded-control border border-line p-1.5 aria-pressed:border-2 aria-pressed:border-ink">
                <img src={url} alt="" loading="lazy" onError={() => setBroken((before) => [...before, url])} className="size-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
