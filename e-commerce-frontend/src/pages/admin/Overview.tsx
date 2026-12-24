import { useQuery } from '@tanstack/react-query';
import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { statsQuery } from '../../api/queries';
import type { Stats } from '../../api/types';
import { Problem } from '../../components/Problem';
import { productLink } from '../../lib/links';
import { date, describe, din, number, plural } from '../../lib/text';

const DAYS = 30;

export function Overview() {
  const { data, error, refetch } = useQuery(statsQuery);
  if (error) return <Problem error={error} retry={refetch} />;
  if (!data) return <div className="skeleton h-96 rounded-panel" aria-busy="true" />;

  const days = lastDays(data.days);
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const orders = days.reduce((sum, day) => sum + day.orders, 0);
  const waiting = data.statuses.pending ?? 0;

  return (
    <>
      <title>Pregled | TehnoTrade</title>
      <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
        <div>
          <h1 className="text-lg font-normal tracking-normal text-soft [font-stretch:100%]">Promet za {DAYS} dana, bez otkazanih</h1>
          <p className="mt-1 text-5xl font-extrabold [font-stretch:108%] sm:text-6xl">{din(total)}</p>
        </div>
        <Figure label="Porudžbina" value={number(orders)} />
        <Figure label="Prosečna porudžbina" value={din(orders ? Math.round(total / orders) : 0)} />
        {waiting > 0 && (
          <Link to="/dashboard/orders?status=pending" className="btn-main sm:ml-auto">
            {plural(waiting, 'porudžbina čeka', 'porudžbine čekaju', 'porudžbina čeka')}
          </Link>
        )}
      </div>
      <Columns days={days} />
      <section className="mt-14 max-w-4xl" aria-labelledby="najprodavanije">
        <h2 id="najprodavanije" className="text-2xl font-bold">
          Najveći promet po proizvodu
        </h2>
        {data.best.length === 0 ? (
          <p className="mt-3 text-soft">Još nema porudžbina u poslednjih {DAYS} dana.</p>
        ) : (
          <ol className="mt-4">
            {data.best.map((line) => (
              <li key={line.sku} className="flex items-baseline justify-between gap-6 border-t border-line py-3 first:border-t-0">
                <Link to={productLink(line.sku)} className="min-w-0 font-semibold underline-offset-4 hover:text-rust hover:underline">
                  {describe(line.name).title}
                </Link>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="mr-6 text-soft">{plural(line.quantity, 'komad', 'komada', 'komada')}</span>
                  <span className="font-bold">{din(line.total)}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

/** One entry per day, also for days without a single order. */
function lastDays(days: Stats['days']) {
  const known = new Map(days.map((day) => [day.day, day]));
  return Array.from({ length: DAYS }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (DAYS - 1 - i));
    const key = day.toLocaleDateString('sv');
    return known.get(key) ?? { day: key, total: 0, orders: 0 };
  });
}

/** 137,000 becomes 150,000: the axis ends at a number people can read. */
function roundUp(value: number) {
  const step = 10 ** Math.floor(Math.log10(value || 1));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((n) => n * step).find((n) => n >= value)!;
}

function Columns({ days }: { days: Stats['days'] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = roundUp(Math.max(...days.map((day) => day.total)));
  const day = active === null ? null : days[active];

  const keys = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive(((active ?? (step > 0 ? -1 : 0)) + step + days.length) % days.length);
  };

  return (
    <section className="mt-12" aria-labelledby="po-danima">
      <h2 id="po-danima" className="text-2xl font-bold">
        Promet po danima
      </h2>
      <div className="mt-6 grid grid-cols-[auto_1fr] gap-x-4">
        <div className="flex h-64 flex-col justify-between text-right text-sm text-soft tabular-nums" aria-hidden="true">
          <span className="-translate-y-1/2">{number(top)}</span>
          <span>{number(top / 2)}</span>
          <span className="translate-y-1/2">0</span>
        </div>
        <div
          role="group"
          tabIndex={0}
          aria-label="Grafikon, strelicama ideš dan po dan"
          onKeyDown={keys}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative flex h-64 border-y border-line"
        >
          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-line" />
          {days.map(({ day: key, total }, i) => (
            <div key={key} onPointerEnter={() => setActive(i)} className="relative flex h-full grow basis-0 items-end justify-center">
              <div
                className={`w-[calc(100%-4px)] max-w-6 rounded-t-[4px] ${i === active ? 'bg-ink' : 'bg-[#e4551f]'}`}
                style={{ height: total ? `max(2px, ${(total / top) * 100}%)` : 0 }}
              />
            </div>
          ))}
          {day && (
            <p
              role="status"
              className="pointer-events-none absolute bottom-full mb-2 -translate-x-1/2 rounded-control bg-ink px-3.5 py-2 text-sm whitespace-nowrap text-white"
              style={{ left: `clamp(5.5rem, ${((active! + 0.5) / days.length) * 100}%, calc(100% - 5.5rem))` }}
            >
              <span className="block text-base font-bold tabular-nums">{din(day.total)}</span>
              <span className="text-white/75">
                {date(day.day)} {plural(day.orders, 'porudžbina', 'porudžbine', 'porudžbina')}
              </span>
            </p>
          )}
        </div>
        <div className="col-start-2 mt-2 flex justify-between text-sm text-soft tabular-nums" aria-hidden="true">
          <span>{date(days[0].day)}</span>
          <span>{date(days[days.length - 1].day)}</span>
        </div>
      </div>
      <details className="mt-4">
        <summary className="link inline-block">Prikaži kao tabelu</summary>
        <table className="mt-4 w-full max-w-xl text-left tabular-nums">
          <thead className="text-soft">
            <tr>
              <th className="py-1.5 font-normal">Dan</th>
              <th className="py-1.5 text-right font-normal">Porudžbina</th>
              <th className="py-1.5 text-right font-normal">Promet</th>
            </tr>
          </thead>
          <tbody>
            {days.map((row) => (
              <tr key={row.day}>
                <td className="py-1.5">{date(row.day)}</td>
                <td className="py-1.5 text-right">{row.orders}</td>
                <td className="py-1.5 text-right">{din(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
