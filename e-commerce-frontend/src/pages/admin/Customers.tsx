import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { Pages } from '../../components/Pages';
import { Problem } from '../../components/Problem';
import { RowsLoading } from '../../components/ProductRow';
import { useDebounced } from '../../lib/hooks';
import { date } from '../../lib/text';

export function Customers() {
  const [params, setParams] = useSearchParams();
  const text = params.get('search') ?? '';
  const search = useDebounced(text, 250);
  const page = Number(params.get('page')) || 1;
  const { data, error, refetch } = useQuery({
    queryKey: ['orders', 'customers', search, page],
    queryFn: () => api.customers({ search, page }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <title>Kupci | TehnoTrade</title>
      <h1 className="title">Kupci</h1>
      <label className="mt-6 block max-w-md font-semibold">
        Ime ili email
        <input
          type="search"
          className="input mt-1.5"
          value={text}
          onChange={(event) => setParams(event.target.value ? { search: event.target.value } : {}, { replace: true, preventScrollReset: true })}
        />
      </label>
      {error ? (
        <Problem error={error} retry={refetch} />
      ) : !data ? (
        <RowsLoading rows={5} />
      ) : data.total === 0 ? (
        <p className="mt-10 text-lg text-soft">Niko se ne zove tako.</p>
      ) : (
        <>
          <ul className="mt-8 grid gap-x-12 lg:grid-cols-2">
            {data.rows.map((customer) => (
              <li key={customer.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line py-4">
                <div>
                  <p className="font-bold">
                    {customer.name} {customer.surname}
                    {customer.role === 'admin' && <span className="font-normal text-soft"> (admin)</span>}
                  </p>
                  <a href={`mailto:${customer.email}`} className="text-soft underline-offset-4 hover:text-rust hover:underline">
                    {customer.email}
                  </a>
                </div>
                <div className="sm:text-right">
                  <p className="tabular-nums">{customer.phone}</p>
                  <p className="text-sm text-soft">Nalog od {date(customer.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
          <Pages page={page} pages={data.pages} />
        </>
      )}
    </>
  );
}
