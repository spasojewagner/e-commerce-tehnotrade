import { useEffect, useRef } from 'react';
import { api } from '../api';
import { useSession } from '../api/queries';
import { mergeCarts, useCart } from '../store/cart';

/** Joins the cart from this browser with the one on the account, then keeps the account's copy up to date. */
export function CartSync() {
  const { user } = useSession();
  const joined = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      // Signed out: the cart stays on the account, not on this computer.
      if (joined.current) useCart.getState().replace([]);
      joined.current = null;
      return;
    }
    let active = true;
    api
      .cart()
      .then((account) => {
        if (!active) return;
        joined.current = user.id;
        const { lines, replace } = useCart.getState();
        replace(mergeCarts(lines, account));
      })
      .catch(() => {
        // The cart still works from this browser. The next sign-in tries again.
      });
    const stop = useCart.subscribe(({ lines }, before) => {
      if (joined.current === user.id && lines !== before.lines) api.saveCart(lines).catch(() => {});
    });
    return () => {
      active = false;
      stop();
    };
  }, [user]);

  return null;
}
