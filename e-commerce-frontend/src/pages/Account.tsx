import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api, DEMO } from '../api';
import { useSession } from '../api/queries';
import { Field } from '../components/Field';
import { OrderStatus } from '../components/OrderStatus';
import { Problem } from '../components/Problem';
import { RowsLoading } from '../components/ProductRow';
import { productLink } from '../lib/links';
import { date, describe, din } from '../lib/text';
import { PHONE, useForm } from '../lib/useForm';

function Account({ title, children }: { title: string; children: ReactNode }) {
  const { setUser } = useSession();
  const navigate = useNavigate();
  const client = useQueryClient();
  const signOut = async () => {
    await api.signOut();
    navigate('/');
    client.removeQueries({ queryKey: ['orders'] });
    setUser(null);
  };
  return (
    <div className="wrap min-h-[70vh] pt-10 lg:pt-14">
      <title>{`${title} | TehnoTrade`}</title>
      <h1 className="title">{title}</h1>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {[
          ['/profile/orders', 'Porudžbine'],
          ['/profile', 'Podaci'],
        ].map(([to, text]) => (
          <NavLink key={to} to={to} end className="btn-quiet h-11 px-4 aria-[current]:bg-ink aria-[current]:text-white">
            {text}
          </NavLink>
        ))}
        {!DEMO && (
          <button type="button" onClick={signOut} className="btn h-11 px-4 hover:bg-panel">
            Odjavi se
          </button>
        )}
      </div>
      <div className="mt-10">{children}</div>
    </div>
  );
}

export function Orders() {
  const { user } = useSession();
  const placed = (useLocation().state as { placed?: string } | null)?.placed;
  const client = useQueryClient();
  const { data: orders, error, refetch } = useQuery({ queryKey: ['orders', 'mine'], queryFn: () => api.myOrders(user!) });
  const withdraw = useMutation({
    mutationFn: (id: string) => api.withdrawOrder(id),
    onSuccess: () => client.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'me' && queryKey[0] !== 'departments' }),
  });

  return (
    <Account title={placed ? 'Porudžbina je primljena' : 'Moje porudžbine'}>
      {withdraw.error && (
        <p role="alert" className="mb-6 font-semibold text-rust">
          {withdraw.error.message}
        </p>
      )}
      {error ? (
        <Problem error={error} retry={refetch} />
      ) : !orders ? (
        <RowsLoading rows={3} />
      ) : orders.length === 0 ? (
        <div className="max-w-prose">
          <p className="text-lg text-soft">Još nisi ništa naručio. Kada naručiš, ovde vidiš dokle je porudžbina stigla.</p>
          <Link to="/products" className="btn-main mt-6">
            Svi proizvodi
          </Link>
        </div>
      ) : (
        <ul className="space-y-6">
          {orders.map((order) => (
            <li key={order.id} className="rounded-panel border border-line p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <h2 className="text-xl font-bold">{date(order.createdAt)}</h2>
                <OrderStatus status={order.status} />
                <p className="ml-auto text-xl font-bold tabular-nums">{din(order.total)}</p>
              </div>
              <ul className="mt-5 space-y-2">
                {order.items.map(({ product, quantity, price }, i) => (
                  <li key={product?.sku ?? i} className="flex justify-between gap-4">
                    {product ? (
                      <Link to={productLink(product.sku)} className="underline-offset-4 hover:text-rust hover:underline">
                        {describe(product.name).title}
                      </Link>
                    ) : (
                      <span className="text-soft">Proizvod više nije u ponudi</span>
                    )}
                    <span className="shrink-0 text-soft tabular-nums">
                      {quantity} × {din(price)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <p className="text-soft">
                  {order.address.street}, {order.address.postalCode} {order.address.city}. Dostava {order.shipping ? din(order.shipping) : 'besplatna'}.
                </p>
                {order.status === 'pending' && <Withdraw onConfirm={() => withdraw.mutate(order.id)} busy={withdraw.isPending} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Account>
  );
}

/** Asks once more, on the spot. */
function Withdraw({ onConfirm, busy }: { onConfirm: () => void; busy: boolean }) {
  const [asked, setAsked] = useState(false);
  if (!asked) {
    return (
      <button type="button" className="btn-quiet h-11 px-4" onClick={() => setAsked(true)}>
        Povuci porudžbinu
      </button>
    );
  }
  return (
    <div className="flex gap-2">
      <button type="button" className="btn-dark h-11 px-4" disabled={busy} onClick={onConfirm}>
        Da, povuci
      </button>
      <button type="button" autoFocus className="btn-quiet h-11 px-4" onClick={() => setAsked(false)}>
        Zadrži
      </button>
    </div>
  );
}

export function Profile() {
  const { user, setUser } = useSession();
  const [saved, setSaved] = useState(false);
  const { form, field, failed, sending } = useForm(async ({ name, surname, email, phone }) => {
    setSaved(false);
    setUser(await api.saveProfile({ name, surname, email, phone }));
    setSaved(true);
  });
  return (
    <Account title="Moji podaci">
      <form {...form} className="grid max-w-2xl gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field label="Ime" required autoComplete="given-name" defaultValue={user!.name} {...field('name')} />
        <Field label="Prezime" required autoComplete="family-name" defaultValue={user!.surname} {...field('surname')} />
        <Field label="Email" required type="email" autoComplete="email" defaultValue={user!.email} {...field('email')} />
        <Field label="Telefon" required type="tel" autoComplete="tel" defaultValue={user!.phone} {...PHONE} {...field('phone')} />
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <button type="submit" disabled={sending} className="btn-main">
            Sačuvaj
          </button>
          <p role="status" className={failed ? 'font-semibold text-rust' : 'text-soft'}>
            {failed || (saved ? 'Sačuvano.' : '')}
          </p>
        </div>
      </form>
    </Account>
  );
}
