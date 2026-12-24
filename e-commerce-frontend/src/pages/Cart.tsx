import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Quantity } from '../components/Quantity';
import { Totals } from '../components/Totals';
import { productLink } from '../lib/links';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { describe, din, plural } from '../lib/text';
import { useCart } from '../store/cart';
import { useCartProducts } from '../store/useCartProducts';

export function Cart() {
  const { setQuantity, remove } = useCart();
  const cart = useCartProducts();

  if (!cart.items.length) {
    return (
      <div className="wrap grid min-h-[60vh] items-center gap-10 py-14 md:grid-cols-2">
        <title>Korpa | TehnoTrade</title>
        <div>
          <h1 className="title">Korpa je prazna</h1>
          <p className="mt-4 max-w-md text-lg text-soft">Dodaj proizvod iz kataloga i čekaće te ovde, i kad zatvoriš stranu.</p>
          <Link to="/products" className="btn-main mt-8">
            Svi proizvodi
          </Link>
        </div>
        <img src={pictureUrl('bag')} alt="" className="mx-auto w-full max-w-sm max-md:hidden" />
      </div>
    );
  }

  return (
    <div className="wrap pt-10 lg:pt-14">
      <title>Korpa | TehnoTrade</title>
      <h1 className="title">Korpa</h1>
      <div className="mt-8 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <ul>
          {cart.items.map(({ sku, quantity, product, gone }) => {
            const { title, specs } = describe(product?.name ?? sku);
            return (
              <li key={sku} className="grid grid-cols-[4rem_1fr_auto] items-start gap-x-4 gap-y-3 border-t border-line py-6 first:border-t-0 first:pt-0 sm:grid-cols-[6rem_1fr_auto] sm:gap-x-6">
                {product ? <img src={pictureUrl(pictureOf(product.categories))} alt="" className="w-full" /> : <span />}
                <div className="min-w-0">
                  {product || gone ? (
                    <>
                      <h2 className="text-lg leading-snug font-bold tracking-normal [font-stretch:100%]">
                        <Link to={productLink(sku)} className="hover:text-rust">
                          {title}
                        </Link>
                      </h2>
                      <p className="mt-1 text-soft">{specs.join(', ')}</p>
                    </>
                  ) : (
                    <div className="skeleton h-6 w-3/4" aria-hidden="true" />
                  )}
                  {product && product.stock < quantity && (
                    <p role="alert" className="mt-2 font-semibold text-rust">
                      {product.stock ? `Ostalo je još ${plural(product.stock, 'komad', 'komada', 'komada')}.` : 'U međuvremenu je rasprodato.'}
                    </p>
                  )}
                  {gone && (
                    <p role="alert" className="mt-2 font-semibold text-rust">
                      Više nije u ponudi.
                    </p>
                  )}
                </div>
                <button type="button" onClick={() => remove(sku)} aria-label={`Ukloni: ${title}`} className="grid size-11 place-items-center rounded-control text-soft hover:bg-panel hover:text-ink">
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
                {product && (
                  <div className="col-span-3 flex items-center justify-between sm:col-start-2 sm:col-end-4">
                    <Quantity value={quantity} max={product.stock} onChange={(n) => setQuantity(sku, n)} of={title} />
                    <p className="text-xl font-bold tabular-nums">{din(product.price * quantity)}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <Totals {...cart}>
          {cart.blocked ? (
            <p className="mt-6 font-semibold">Ispravi označene proizvode da bi nastavio.</p>
          ) : (
            <Link to="/checkout" className="btn-main mt-6 w-full">
              Nastavi na dostavu
            </Link>
          )}
        </Totals>
      </div>
    </div>
  );
}
