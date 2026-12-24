import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { departmentsQuery } from '../api/queries';
import type { Department } from '../api/types';
import { categoryLink } from '../lib/links';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { products } from '../lib/text';
import { Problem } from './Problem';

/** The whole shop on one screen. The bigger the department, the bigger its panel. */
export function Departments() {
  const { data, error, refetch } = useQuery(departmentsQuery);
  if (error) return <Problem error={error} retry={refetch} />;
  const departments = data?.filter((d) => d.name !== 'Ostalo') ?? [];

  return (
    <section className="wrap pt-24 lg:pt-32" aria-labelledby="odeljci">
      <h2 id="odeljci" className="title">
        Cela prodavnica
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
        {data
          ? departments.map((department, i) => <Panel key={department.name} department={department} rank={i} />)
          : Array.from({ length: 5 }, (_, i) => <li key={i} className={`skeleton h-80 rounded-panel ${span(i)}`} aria-hidden="true" />)}
      </ul>
    </section>
  );
}

// Two large panels, then rows of three, four and four: exactly the thirteen departments the catalog has.
const span = (rank: number) =>
  rank === 0 ? 'col-span-2 lg:col-span-7' : rank === 1 ? 'col-span-2 lg:col-span-5' : rank < 5 ? 'max-lg:last:odd:col-span-2 lg:col-span-4' : 'lg:col-span-3';

// The orange of the wall and the graphite of the text, so thirteen panels don't look like one table.
const WALL = { panel: 'wall', note: '' };
const DARK = { panel: 'bg-ink text-white', note: 'text-white/75' };
const LIGHT = { panel: 'bg-panel', note: 'text-soft' };
const TONES: Record<number, typeof LIGHT> = { 0: WALL, 4: DARK, 6: WALL, 11: DARK };

const size = (rank: number) =>
  rank === 0
    ? 'mt-auto size-60 sm:absolute sm:right-4 sm:bottom-0 sm:size-88'
    : rank === 1
      ? 'mt-auto size-60 sm:absolute sm:-right-4 sm:-bottom-6 sm:size-72'
      : '-mt-4 size-36 sm:-mt-6 sm:size-56';

function Panel({ department, rank }: { department: Department; rank: number }) {
  const large = rank < 2;
  const picture = pictureUrl(pictureOf([department.name]));
  const tone = TONES[rank] ?? LIGHT;
  return (
    <li className={`group relative flex flex-col overflow-hidden rounded-panel ${tone.panel} ${span(rank)} ${large ? 'min-h-64 sm:min-h-96' : ''}`}>
      <div className={large ? 'p-6 sm:p-8 sm:pr-[45%]' : 'grow p-4 sm:p-6'}>
        <h3 className={`font-bold ${large ? 'text-2xl leading-tight sm:text-3xl [font-stretch:114%]' : 'text-lg leading-snug sm:text-xl'}`}>
          <Link to={categoryLink(department.name)} className="underline-offset-4 before:absolute before:inset-0 group-hover:underline">
            {department.name}
          </Link>
        </h3>
        <p className={`mt-1 tabular-nums ${tone.note}`}>{products(department.count)}</p>
        {large && (
          <ul className="relative mt-5 flex flex-wrap gap-2 max-sm:hidden">
            {department.categories.slice(0, 7).map((category) => (
              <li key={category.name}>
                <Link to={categoryLink(category.name)} className="flex h-9 items-center rounded-control bg-white px-3 text-sm font-semibold transition-colors hover:bg-ink hover:text-white">
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <img
        src={picture}
        alt=""
        loading="lazy"
        className={`pointer-events-none ml-auto transition-transform duration-500 ease-out group-hover:-translate-y-2 motion-reduce:transition-none ${size(rank)}`}
      />
    </li>
  );
}
