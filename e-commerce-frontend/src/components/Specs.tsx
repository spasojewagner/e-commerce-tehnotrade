import { colorOf } from '../lib/text';

/** The specs from a product's name, with its colour next to the word. */
export function Specs({ specs, className = 'mt-1.5' }: { specs: string[]; className?: string }) {
  if (!specs.length) return null;
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-soft [font-stretch:92%] ${className}`}>
      {specs.map((spec, i) => {
        const color = colorOf(spec);
        return (
          <li key={i} className="flex items-center gap-1.5">
            {color && <span className="size-3 rounded-full border border-ink/25" style={{ background: color }} aria-hidden="true" />}
            {spec}
          </li>
        );
      })}
    </ul>
  );
}
