import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { DEMO } from '../api';
import { useSession } from '../api/queries';
import { Problem } from './Problem';

/** Pages for signed-in people, or only for admins. The server checks the same thing again on every request. */
export function Protected({ admin = false }: { admin?: boolean }) {
  const { user, isPending, error } = useSession();
  const { pathname } = useLocation();
  if (isPending) return <div className="wrap min-h-[60vh] py-14" aria-busy="true" />;
  if (error) return <Problem error={error} />;
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (admin && user.role !== 'admin') {
    return (
      <div className="wrap min-h-[60vh] py-14">
        <title>Samo za administratore | TehnoTrade</title>
        <h1 className="title">Ova strana je za administratore</h1>
        <p className="mt-4 max-w-prose text-soft">
          {DEMO ? 'U traci na vrhu izaberi „Admin” da bi je otvorio.' : 'Tvoj nalog nema pristup. Obrati se vlasniku prodavnice.'}
        </p>
      </div>
    );
  }
  return <Outlet />;
}
