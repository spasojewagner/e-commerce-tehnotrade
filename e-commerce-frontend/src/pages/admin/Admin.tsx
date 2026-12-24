import { NavLink, Outlet } from 'react-router-dom';
import { DEMO } from '../../api';

const TABS = [
  ['/dashboard', 'Pregled'],
  ['/dashboard/orders', 'Porudžbine'],
  ['/dashboard/customers', 'Kupci'],
];

export function Admin() {
  return (
    <div className="wrap min-h-[70vh] pt-8 lg:pt-10">
      <nav aria-label="Administracija" className="flex flex-wrap items-center gap-2">
        {TABS.map(([to, text]) => (
          <NavLink key={to} to={to} end className="btn-quiet h-11 px-4 aria-[current]:bg-ink aria-[current]:text-white">
            {text}
          </NavLink>
        ))}
        {DEMO && (
          <p lang="en" className="text-sm text-soft sm:ml-auto">
            Sample orders and people are invented. Change anything, only you see it.
          </p>
        )}
      </nav>
      <div className="mt-8 lg:mt-10">
        <Outlet />
      </div>
    </div>
  );
}
