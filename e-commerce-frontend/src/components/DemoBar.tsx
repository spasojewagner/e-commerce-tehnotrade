import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { demo } from '../api/demo';
import { useSession } from '../api/queries';
import type { User } from '../api/types';

const ROLES: { role: User['role']; label: string; to: string }[] = [
  { role: 'user', label: 'Shopper', to: '/' },
  { role: 'admin', label: 'Admin', to: '/dashboard' },
];

/** In English, because the people who open the demo mostly come from a portfolio. */
export function DemoBar() {
  const { user } = useSession();
  const client = useQueryClient();
  const navigate = useNavigate();

  const enter = async (role: User['role'], to: string) => {
    demo.enterAs(role);
    await client.invalidateQueries({ queryKey: ['me'] });
    navigate(to);
  };

  return (
    <section aria-label="About this demo" lang="en" className="bg-ink text-sm text-white">
      <div className="wrap flex h-11 items-center justify-between gap-4">
        <p>
          <strong className="font-bold">Demo.</strong>
          <span className="max-sm:hidden"> Real catalog from May 2025.</span> Nothing is for sale.
          <span className="max-md:hidden"> Orders stay in your browser.</span>
        </p>
        <div className="flex items-center gap-1" role="group" aria-label="View the store as">
          {ROLES.map(({ role, label, to }) => (
            <button
              key={role}
              type="button"
              aria-pressed={user?.role === role}
              onClick={() => enter(role, to)}
              className="h-8 rounded-control px-3 font-semibold transition-colors hover:bg-white/15 focus-visible:outline-white aria-pressed:bg-orange aria-pressed:text-ink"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
