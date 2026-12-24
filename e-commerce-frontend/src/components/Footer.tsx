import { Link } from 'react-router-dom';
import { DEMO } from '../api';
import { FEE, FREE_FROM } from '../lib/shipping';
import { din } from '../lib/text';
import { Logo } from './Logo';

const INFO = [
  ['/faq', 'Česta pitanja'],
  ['/uslovi-isporuke', 'Uslovi isporuke'],
  ['/reklamacije', 'Reklamacije'],
  ['/prava-potrosaca', 'Prava potrošača'],
  ['/uslovi-koriscenja-i-prodaje', 'Uslovi korišćenja i prodaje'],
  ['/placanje-platnim-karticama', 'Plaćanje platnim karticama'],
  ['/zastita-privatnosti', 'Zaštita privatnosti'],
];

export function Footer() {
  return (
    <footer className="mt-24 bg-panel">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="text-2xl">
            <Logo />
          </p>
          <p className="mt-4 max-w-sm text-soft">
            Dostava je {din(FEE)}, a besplatna za porudžbine od {din(FREE_FROM)}. Plaćaš kuriru kada paket stigne.
          </p>
        </div>
        <nav aria-label="Prodavnica">
          <h2 className="font-bold">Prodavnica</h2>
          <ul className="mt-3 space-y-2">
            <FooterLink to="/products">Svi proizvodi</FooterLink>
            <FooterLink to="/brands">Brendovi</FooterLink>
            <FooterLink to="/cart">Korpa</FooterLink>
          </ul>
        </nav>
        {DEMO ? (
          <div lang="en">
            <h2 className="font-bold">About this demo</h2>
            <p className="mt-3 max-w-sm text-soft">
              A copy of a store I built, without its server. Appliance pictures are my own 3D models.{' '}
              <a className="link" href="https://github.com/spasojewagner/e-commerce-tehnotrade">
                Code on GitHub
              </a>{' '}
              and{' '}
              <a className="link" href="https://marko-spasojevic.vercel.app">
                my portfolio
              </a>
              .
            </p>
          </div>
        ) : (
          <nav aria-label="Pomoć">
            <h2 className="font-bold">Pomoć</h2>
            <ul className="mt-3 space-y-2">
              {INFO.map(([to, text]) => (
                <FooterLink key={to} to={to}>
                  {text}
                </FooterLink>
              ))}
            </ul>
          </nav>
        )}
      </div>
      {!DEMO && (
        <address className="border-t border-line not-italic">
          <p className="wrap flex flex-wrap gap-x-6 gap-y-1 py-5 text-sm text-soft">
            <span>Tehnotrade Solutions d.o.o.</span>
            <span>Vinogradski venac 36, Beograd</span>
            <span>PIB 114811600</span>
            <a href="tel:+381640390223" className="hover:text-ink">
              +381 64 039 0223
            </a>
            <a href="mailto:contact@tehnotrade.rs" className="hover:text-ink">
              contact@tehnotrade.rs
            </a>
          </p>
        </address>
      )}
    </footer>
  );
}

function FooterLink({ to, children }: { to: string; children: string }) {
  return (
    <li>
      <Link to={to} className="text-soft underline-offset-4 hover:text-ink hover:underline">
        {children}
      </Link>
    </li>
  );
}
