import { Link, useLocation } from 'react-router-dom';
import cards from '../info/placanje-platnim-karticama.html?raw';
import rights from '../info/prava-potrosaca.html?raw';
import complaints from '../info/reklamacije.html?raw';
import delivery from '../info/uslovi-isporuke.html?raw';
import terms from '../info/uslovi-koriscenja-i-prodaje.html?raw';
import privacy from '../info/zastita-privatnosti.html?raw';
import { QUESTIONS } from '../info/questions';
import { FEE, FREE_FROM } from '../lib/shipping';
import { din } from '../lib/text';

// The shop's own legal texts, word for word. They are part of this code, so no visitor can put anything into them.
const TEXTS: Record<string, { title: string; html: string }> = {
  '/placanje-platnim-karticama': { title: 'Plaćanje platnim karticama', html: cards },
  '/prava-potrosaca': { title: 'Prava potrošača', html: rights },
  '/reklamacije': { title: 'Reklamacije', html: complaints },
  '/uslovi-isporuke': { title: 'Uslovi isporuke', html: delivery },
  '/uslovi-koriscenja-i-prodaje': { title: 'Uslovi korišćenja i prodaje', html: terms },
  '/zastita-privatnosti': { title: 'Zaštita privatnosti', html: privacy },
};

export function Info() {
  const { title, html } = TEXTS[useLocation().pathname];
  return (
    <div className="wrap pt-10 lg:pt-14">
      <title>{`${title} | TehnoTrade`}</title>
      <h1 className="title">{title}</h1>
      <div className="prose mt-6" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

export function Faq() {
  return (
    <div className="wrap pt-10 lg:pt-14">
      <title>Česta pitanja | TehnoTrade</title>
      <h1 className="title">Česta pitanja</h1>
      <div className="mt-8 max-w-3xl">
        {QUESTIONS.map(({ question, answer }) => (
          <details key={question} className="group border-t border-line py-4 first:border-t-0">
            <summary className="flex min-h-11 items-center justify-between gap-4 text-lg font-bold hover:text-rust">
              {question}
              <span aria-hidden="true" className="text-2xl font-normal transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2 max-w-prose leading-relaxed text-soft">{answer}</p>
          </details>
        ))}
        <p className="mt-8 text-soft">
          Dostava je {din(FEE)}, besplatna od {din(FREE_FROM)}. Ostalo piše u{' '}
          <Link to="/uslovi-isporuke" className="link">
            uslovima isporuke
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
