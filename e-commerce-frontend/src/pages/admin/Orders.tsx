import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { statsQuery } from '../../api/queries';
import type { Order, Status } from '../../api/types';
import { Pages } from '../../components/Pages';
import { Problem } from '../../components/Problem';
import { RowsLoading } from '../../components/ProductRow';
import { productLink } from '../../lib/links';
import { STATUS } from '../../lib/status';
import { date, describe, din, number } from '../../lib/text';

const STATUSES = Object.keys(STATUS) as Status[];

export function Orders() {
  const [params] = useSearchParams();
  const status = STATUSES.find((s) => s === params.get('status'));
  const page = Number(params.get('page')) || 1;
  const client = useQueryClient();
  const { data: stats } = useQuery(statsQuery);
  const { data, error, refetch } = useQuery({
    queryKey: ['orders', 'all', status, page],
    queryFn: () => api.allOrders({ status, page }),
    placeholderData: keepPreviousData,
  });
  const change = useMutation({
    mutationFn: ({ id, next }: { id: string; next: Status }) => api.setStatus(id, next),
    // Cancelling puts the goods back in stock, so products change too.
    onSettled: () => client.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'me' && queryKey[0] !== 'departments' }),
  });

  return (
    <>
      <title>Porudžbine | TehnoTrade</title>
      <h1 className="title">Porudžbine</h1>
      <nav aria-label="Status" className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
        {[undefined, ...STATUSES].map((s) => (
          <Link
            key={s ?? 'sve'}
            to={s ? `?status=${s}` : '?'}
            aria-current={s === status ? 'page' : undefined}
            className="flex min-h-11 items-center gap-2 border-b-2 border-transparent text-soft hover:text-ink aria-[current]:border-orange aria-[current]:font-bold aria-[current]:text-ink"
          >
            {s ? STATUS[s] : 'Sve'}
            {s && stats && <span className="text-sm tabular-nums">{number(stats.statuses[s] ?? 0)}</span>}
          </Link>
        ))}
      </nav>
      {change.error && (
        <p role="alert" className="mt-6 font-semibold text-rust">
          {change.error.message}
        </p>
      )}
      {error ? (
        <Problem error={error} retry={refetch} />
      ) : !data ? (
        <RowsLoading />
      ) : data.total === 0 ? (
        <p className="mt-10 text-lg text-soft">Nema porudžbina sa ovim statusom.</p>
      ) : (
        <>
          <ul className="mt-6">
            {data.rows.map((order) => (
              <Row key={order.id} order={order} busy={change.isPending} onChange={(next) => change.mutate({ id: order.id, next })} />
            ))}
          </ul>
          <Pages page={page} pages={data.pages} />
        </>
      )}
    </>
  );
}

function Row({ order, busy, onChange }: { order: Order; busy: boolean; onChange: (status: Status) => void }) {
  const { customer, address } = order;
  const who = customer ? `${customer.name} ${customer.surname}` : 'Obrisan nalog';
  return (
    <li className="grid gap-x-8 gap-y-3 border-t border-line py-5 first:border-t-0 md:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.6fr)_10rem_10.5rem]">
      <p className="text-soft tabular-nums">{date(order.createdAt)}</p>
      <div>
        <p className="font-bold">{who}</p>
        <p className="text-sm text-soft">
          {address.street}, {address.postalCode} {address.city}
        </p>
        <p className="text-sm text-soft">{address.phone ?? customer?.phone}</p>
        {address.note && <p className="mt-1 text-sm">Napomena: {address.note}</p>}
      </div>
      <ul className="space-y-1">
        {order.items.map(({ product, quantity }, i) => (
          <li key={product?.sku ?? i}>
            <span className="text-soft tabular-nums">{quantity} × </span>
            {product ? (
              <Link to={productLink(product.sku)} className="underline-offset-4 hover:text-rust hover:underline">
                {describe(product.name).title}
              </Link>
            ) : (
              'Proizvod više nije u ponudi'
            )}
          </li>
        ))}
      </ul>
      <p className="text-lg font-bold tabular-nums md:text-right">{din(order.total)}</p>
      <select
        aria-label={`Status porudžbine: ${who}, ${date(order.createdAt)}`}
        value={order.status}
        // A cancelled order stays cancelled: its goods are already back in stock.
        disabled={busy || order.status === 'cancelled'}
        onChange={(event) => onChange(event.target.value as Status)}
        className={`input h-11 font-semibold disabled:bg-panel disabled:text-soft ${order.status === 'pending' ? 'border-orange bg-orange' : ''}`}
      >
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS[status]}
          </option>
        ))}
      </select>
    </li>
  );
}
