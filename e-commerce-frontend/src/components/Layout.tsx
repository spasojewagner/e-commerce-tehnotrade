import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { DEMO } from '../api';
import { CartSync } from './CartSync';
import { DemoBar } from './DemoBar';
import { Footer } from './Footer';
import { Header } from './Header';
import { Toast } from './Toast';

export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // A new page starts at its content for keyboards and screen readers too, not where the last link was.
  useEffect(() => {
    if (first.current) first.current = false;
    else main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#sadrzaj" className="btn-dark sr-only z-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:h-12 focus:px-5">
        Pređi na sadržaj
      </a>
      {DEMO && <DemoBar />}
      {/* On the home page the header lies over the picture, below the demo bar. */}
      <div className="relative grow">
        <Header />
        <main id="sadrzaj" ref={main} tabIndex={-1} className="outline-none">
          <Outlet />
        </main>
      </div>
      <Footer />
      <Toast />
      {!DEMO && <CartSync />}
      <ScrollRestoration getKey={({ pathname: path, search, key }) => (path === '/products' ? path + search : key)} />
    </div>
  );
}
