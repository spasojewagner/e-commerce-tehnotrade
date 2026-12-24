import { Link, useRouteError } from 'react-router-dom';

export function Missing() {
  return (
    <div className="wrap min-h-[60vh] py-16">
      <title>Strana ne postoji | TehnoTrade</title>
      <h1 className="title">Ova strana ne postoji</h1>
      <p className="mt-4 max-w-prose text-soft">Možda je proizvod povučen iz ponude ili je veza stara. Potraži ga u polju na vrhu.</p>
      <Link to="/products" className="btn-dark mt-8">
        Svi proizvodi
      </Link>
    </div>
  );
}

/** Something broke while drawing a page. */
export function Broken() {
  const error = useRouteError();
  console.error(error);
  return (
    <div className="wrap py-16">
      <title>Greška | TehnoTrade</title>
      <h1 className="title">Strana se nije učitala</h1>
      <p className="mt-4 max-w-prose text-soft">Osveži je. Ako se ponovi, korpa je sačuvana u tvom pregledaču.</p>
      <button type="button" className="btn-dark mt-8" onClick={() => location.reload()}>
        Osveži stranu
      </button>
    </div>
  );
}
