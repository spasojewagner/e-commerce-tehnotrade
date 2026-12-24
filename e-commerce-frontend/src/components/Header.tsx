import { ShoppingCart, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useSession } from '../api/queries';
import { useCart } from '../store/cart';
import { CatalogMenu } from './CatalogMenu';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

const ICON_LINK = 'relative flex h-11 items-center gap-2 rounded-control px-2.5 font-semibold transition-colors hover:bg-ink/10';

export function Header() {
  const { user } = useSession();
  const items = useCart(({ lines }) => lines.reduce((sum, line) => sum + line.quantity, 0));
  // On the home page the header hangs on the same wall as the appliances.
  const home = useLocation().pathname === '/';

  return (
    <header className={home ? 'absolute inset-x-0 top-0 z-30' : 'z-30 border-b border-line bg-white md:sticky md:top-0'}>
      <div className="wrap grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 py-2.5 md:h-18 md:grid-cols-[auto_auto_1fr_auto] md:gap-x-5 md:py-0">
        <Link to="/" className="rounded-control text-[1.65rem] leading-none">
          <Logo />
        </Link>
        <div className="flex gap-2 max-md:col-span-2 max-md:row-start-2 md:contents">
          <CatalogMenu dark={home} />
          <SearchBox />
        </div>
        <nav aria-label="Nalog i korpa" className="flex items-center gap-1 max-md:col-start-2 max-md:row-start-1">
          {user?.role === 'admin' && (
            <Link to="/dashboard" className={`${ICON_LINK} max-lg:hidden`}>
              Administracija
            </Link>
          )}
          <Link to={user ? '/profile/orders' : '/login'} className={ICON_LINK}>
            <UserRound className="size-6" strokeWidth={1.75} aria-hidden="true" />
            <span className="max-lg:sr-only">{user ? 'Moj nalog' : 'Prijava'}</span>
          </Link>
          <Link to="/cart" className={ICON_LINK}>
            <ShoppingCart className="size-6" strokeWidth={1.75} aria-hidden="true" />
            <span className="max-lg:sr-only">Korpa</span>
            {items > 0 && (
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-sm font-bold text-white tabular-nums max-lg:absolute max-lg:-top-0.5 max-lg:-right-1">
                {items}
                <span className="sr-only"> u korpi</span>
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
