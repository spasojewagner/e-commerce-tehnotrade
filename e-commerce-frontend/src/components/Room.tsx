import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCategoryCounts } from '../api/queries';
import { categoryLink } from '../lib/links';
import { categoryOf } from '../lib/pictures';
import room from '../lib/room.json';
import { products } from '../lib/text';

const OBJECTS = room.map((object) => ({ ...object, category: categoryOf(object.picture) }));
const OWN = '/room/own.avif';

/**
 * A room where every appliance leads to its category. Two renders of the same scene lie on top of each other:
 * everything painted like the wall, and everything in its own colours. Pointing at an appliance paints the rest.
 */
export function Room() {
  const id = useId();
  const counts = useCategoryCounts();
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState<number | null>(null);
  // The last one stays cut out while the other colours come back.
  const [cut, setCut] = useState<number | null>(null);

  const light = (i: number) => {
    setActive(i);
    setCut(i);
  };
  // One stop for the Tab key, arrows inside.
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    links.current[((cut ?? 0) + step + OBJECTS.length) % OBJECTS.length]?.focus();
  };

  const object = active === null ? null : OBJECTS[active];

  return (
    <nav aria-label="Uređaji u sobi, strelicama biraš sledeći" className="absolute inset-0 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
      <div className="room relative aspect-[2/1] h-full max-xl:top-10 xl:h-auto xl:w-full">
        <img src="/room/painted.avif" alt="" fetchPriority="high" className="absolute inset-0 size-full" />
        <img src={OWN} alt="" className={`switch-on absolute inset-0 size-full transition-opacity duration-300 ${object ? 'opacity-0' : ''}`} />
        {cut !== null && (
          <img
            key={cut}
            src={OWN}
            alt=""
            className="absolute inset-0 size-full transition-opacity duration-200 starting:opacity-0"
            style={{ clipPath: `url("#${id}")` }}
          />
        )}
        <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 size-full" onKeyDown={keys} onPointerLeave={() => setActive(null)}>
          {cut !== null && (
            <clipPath id={id} clipPathUnits="objectBoundingBox">
              <path d={OBJECTS[cut].path} clipRule="evenodd" />
            </clipPath>
          )}
          {OBJECTS.map(({ picture, path, category }, i) => (
            <Link
              key={picture}
              to={categoryLink(category)}
              ref={(link) => {
                links.current[i] = link;
              }}
              tabIndex={i === (cut ?? 0) ? 0 : -1}
              aria-label={counts.has(category) ? `${category}, ${products(counts.get(category)!)}` : category}
              onPointerEnter={(event) => event.pointerType === 'mouse' && light(i)}
              onFocus={(event) => event.currentTarget.matches(':focus-visible') && light(i)}
              onBlur={() => setActive(null)}
              className="outline-none"
            >
              {/* The stroke makes small things easier to hit. */}
              <path d={path} fill="transparent" stroke="transparent" strokeWidth="0.008" pointerEvents="all" />
            </Link>
          ))}
        </svg>
        {object && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-control bg-ink px-3.5 py-2 whitespace-nowrap text-white"
            style={{
              left: `clamp(6.5rem, ${((object.box[0] + object.box[2]) / 2) * 100}%, calc(100% - 6.5rem))`,
              top: `calc(${object.box[1] * 100}% - 0.6rem)`,
            }}
          >
            <span className="font-bold">{object.category}</span>
            <span className="ml-2 text-white/75 tabular-nums">{counts.get(object.category)}</span>
          </p>
        )}
      </div>
    </nav>
  );
}
