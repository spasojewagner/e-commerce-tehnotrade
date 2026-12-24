import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { facetsQuery } from '../api/queries';
import { Problem } from '../components/Problem';
import { brandLink } from '../lib/links';
import { number } from '../lib/text';

export function Brands() {
  const { data, error, refetch } = useQuery(facetsQuery({}));
  if (error) return <Problem error={error} retry={refetch} />;
  const letters = Map.groupBy(
    [...(data?.brands ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'sr-Latn')),
    (brand) => brand.name[0].toUpperCase(),
  );

  return (
    <div className="wrap min-h-[60vh] pt-10 lg:pt-14">
      <title>Brendovi | TehnoTrade</title>
      <h1 className="title">Brendovi</h1>
      <div className="mt-10 gap-8 sm:columns-2 lg:columns-4">
        {[...letters].map(([letter, brands]) => (
          <section key={letter} className="mb-8 break-inside-avoid">
            <h2 className="text-lg font-bold">{letter}</h2>
            <ul>
              {brands.map(({ name, count }) => (
                <li key={name}>
                  <Link to={brandLink(name)} className="flex min-h-10 items-center justify-between gap-4 hover:text-rust">
                    {name}
                    <span className="text-sm text-soft tabular-nums">{number(count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
