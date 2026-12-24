import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { facetsQuery, useCategoryCounts } from '../api/queries';
import { Budget } from '../components/Budget';
import { Departments } from '../components/Departments';
import { Room } from '../components/Room';
import { brandLink } from '../lib/links';

export function Home() {
  const counts = useCategoryCounts();
  const { data: facets } = useQuery(facetsQuery({}));

  return (
    <>
      <title>TehnoTrade | Računari, telefoni i kućni aparati</title>
      <section className="relative h-[38rem] overflow-hidden bg-orange xl:h-[clamp(44vw,calc(100dvh-2.75rem),50vw)]">
        <Room />
        <div className="wrap pointer-events-none relative flex h-full flex-col pt-32 pb-5 max-xl:justify-between md:pt-24 xl:pt-20">
          <h1 className="text-[2.1rem] leading-[1.02] font-extrabold sm:text-5xl xl:text-[clamp(3rem,4.6vw,5.25rem)]">Sve što ide u utičnicu.</h1>
          <p className="max-w-md text-lg leading-snug font-medium xl:mt-2 xl:max-w-none">
            <span className="xl:hidden">Prevuci sobu i dodirni uređaj koji ti treba.</span>
            <span className="max-xl:hidden">Klikni na uređaj u sobi i otvoriće se njegov odeljak.</span>
          </p>
        </div>
      </section>
      <Budget />
      <Departments />
      {facets && counts.size > 0 && (
        <section className="wrap pt-24 lg:pt-32" aria-labelledby="brendovi">
          <h2 id="brendovi" className="title">
            Brendovi
          </h2>
          <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-2xl font-semibold sm:text-3xl lg:gap-x-9 [font-stretch:108%]">
            {facets.brands.slice(0, 22).map(({ name }) => (
              <li key={name}>
                <Link to={brandLink(name)} className="underline-offset-8 transition-colors hover:text-rust hover:underline hover:decoration-2">
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/brands" className="link mt-8 inline-block">
            Svi brendovi
          </Link>
        </section>
      )}
    </>
  );
}
