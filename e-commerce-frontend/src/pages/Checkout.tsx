import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, DEMO } from '../api';
import { HttpError } from '../api/http';
import { useSession } from '../api/queries';
import { Field } from '../components/Field';
import { Totals } from '../components/Totals';
import { describe } from '../lib/text';
import { PHONE, useForm } from '../lib/useForm';
import { useCart } from '../store/cart';
import { useCartProducts } from '../store/useCartProducts';

export function Checkout() {
  const { user, setUser } = useSession();
  const { lines, replace } = useCart();
  const cart = useCartProducts();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [placed, setPlaced] = useState(false);
  const { form, field, failed, sending } = useForm(async ({ street, city, postalCode, phone, note }) => {
    const order = await api.placeOrder(lines, { street, city, postalCode, phone, note }).catch((error) => {
      // The sign-in has expired. This page then leads to /login and back, with the cart untouched.
      if (error instanceof HttpError && error.status === 401) setUser(null);
      throw error;
    });
    await client.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'me' && queryKey[0] !== 'departments' });
    setPlaced(true);
    replace([]);
    navigate('/profile/orders', { state: { placed: order.id } });
  });

  // The cart is empty by now, and that must not lead back to /cart.
  if (placed) return <div className="min-h-dvh" aria-busy="true" />;
  if (!sending && (!lines.length || cart.blocked)) return <Navigate to="/cart" replace />;

  return (
    <div className="wrap pt-10 lg:pt-14">
      <title>Dostava | TehnoTrade</title>
      <h1 className="title">Gde da pošaljemo?</h1>
      <form {...form} className="mt-8 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-6">
          <p className="text-lg sm:col-span-6">
            {user!.name} {user!.surname}, {user!.email}
          </p>
          <Field label="Ulica i broj" required autoComplete="street-address" className="sm:col-span-6" {...field('street')} />
          <Field label="Poštanski broj" required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{5}" title="Poštanski broj ima pet cifara." className="sm:col-span-2" {...field('postalCode')} />
          <Field label="Mesto" required autoComplete="address-level2" className="sm:col-span-4" {...field('city')} />
          <Field label="Telefon za kurira" required type="tel" autoComplete="tel" defaultValue={user!.phone} {...PHONE} className="sm:col-span-3" {...field('phone')} />
          <Field label="Napomena" placeholder="Sprat, interfon, kada si kod kuće" className="sm:col-span-6" {...field('note')} />
        </div>
        <Totals {...cart}>
          <ul className="mt-6 space-y-1 text-sm text-soft">
            {cart.items.map(({ sku, quantity, product }) => (
              <li key={sku} className="flex justify-between gap-3">
                <span className="truncate">{describe(product?.name ?? sku).title}</span>
                <span className="tabular-nums">{quantity}×</span>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            {DEMO ? 'Ovo je demo: porudžbina ostaje u tvom pregledaču i ništa neće stići.' : 'Plaćaš kuriru gotovinom kada paket stigne.'}
          </p>
          {failed && (
            <p role="alert" className="mt-4 font-semibold text-rust">
              {failed}
            </p>
          )}
          <button type="submit" disabled={sending || cart.isPending} className="btn-main mt-4 w-full">
            {sending ? 'Šaljem…' : DEMO ? 'Naruči u demou' : 'Naruči'}
          </button>
        </Totals>
      </form>
    </div>
  );
}
