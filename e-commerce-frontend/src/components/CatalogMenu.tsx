import { useQuery } from '@tanstack/react-query';
import { ChevronRight, LayoutGrid, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { departmentsQuery } from '../api/queries';
import { categoryLink } from '../lib/links';
import { pictureOf, pictureUrl } from '../lib/pictures';
import { number } from '../lib/text';

/** Every department and category. Two columns on a computer, an accordion on a phone. */
export function CatalogMenu({ dark }: { dark: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { data: departments = [] } = useQuery(departmentsQuery);
  const [chosen, setChosen] = useState<string | null>(null);
  const close = () => dialog.current?.close();

  const show = () => {
    // On a computer something is always open on the right; a phone starts with the plain list.
    setChosen(window.matchMedia('(min-width: 1024px)').matches ? (departments[0]?.name ?? null) : null);
    dialog.current?.showModal();
  };

  return (
    <>
      <button type="button" onClick={show} className={`${dark ? 'btn-dark hover:bg-white' : 'btn-main'} h-11 px-4`} aria-haspopup="dialog">
        <LayoutGrid className="size-5" aria-hidden="true" />
        Katalog
      </button>
      <dialog
        ref={dialog}
        aria-label="Katalog"
        // A click on the backdrop lands on the dialog itself.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="mx-auto h-dvh w-full overflow-hidden bg-white transition duration-200 ease-out backdrop:bg-ink/50 lg:mt-4 lg:h-[min(44rem,calc(100dvh-2rem))] lg:w-[min(80rem,calc(100%-2rem))] lg:rounded-panel motion-safe:starting:open:translate-y-3 motion-safe:starting:open:opacity-0"
      >
        <div className="relative flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line pr-3 pl-4 lg:pl-8">
            <Link to="/products" onClick={close} className="text-xl font-bold hover:text-rust">
              Svi proizvodi
            </Link>
            <button type="button" onClick={close} aria-label="Zatvori katalog" className="grid size-11 place-items-center rounded-control hover:bg-panel">
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <ul className="grow overflow-y-auto overscroll-contain py-2 lg:w-96 lg:border-r lg:border-line lg:py-3">
            {departments.map((department) => {
              const open = department.name === chosen;
              return (
                <li key={department.name}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setChosen(open && !window.matchMedia('(min-width: 1024px)').matches ? null : department.name)}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && setChosen(department.name)}
                    className="flex min-h-12 w-full items-center gap-3 px-4 py-1 text-left font-semibold hover:bg-panel aria-expanded:bg-panel lg:px-8"
                  >
                    <span className="grow">{department.name}</span>
                    <span className="text-sm font-normal text-soft tabular-nums">{number(department.count)}</span>
                    <ChevronRight className={`size-5 shrink-0 text-soft transition-transform ${open ? 'max-lg:rotate-90' : ''}`} aria-hidden="true" />
                  </button>
                  {open && (
                    <div className="px-4 pt-1 pb-5 lg:absolute lg:inset-y-0 lg:top-16 lg:right-0 lg:left-96 lg:overflow-y-auto lg:p-8">
                      <Link to={categoryLink(department.name)} onClick={close} className="group block lg:mb-6 lg:flex lg:items-center lg:gap-6">
                        <img src={pictureUrl(pictureOf([department.name]))} alt="" className="size-28 max-lg:hidden" />
                        <span className="text-rust underline underline-offset-4 group-hover:decoration-2 max-lg:font-semibold lg:text-3xl lg:font-bold lg:text-ink lg:decoration-orange lg:[font-stretch:118%]">
                          <span className="lg:hidden">Ceo odeljak</span>
                          <span className="max-lg:hidden">{department.name}</span>
                        </span>
                      </Link>
                      <ul className="gap-8 max-lg:mt-2 sm:columns-2 xl:columns-3">
                        {department.categories.map((category) => (
                          <li key={category.name} className="break-inside-avoid">
                            <Link to={categoryLink(category.name)} onClick={close} className="flex min-h-10 items-center justify-between gap-3 hover:text-rust">
                              {category.name}
                              <span className="text-sm text-soft tabular-nums">{number(category.count)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </dialog>
    </>
  );
}
