import { useEffect, useState } from 'react';
import { DEMO } from '../api';

/** Spares the server while someone is typing or dragging. The demo answers from memory and doesn't need the pause. */
export function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    if (DEMO) return;
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return DEMO ? value : settled;
}
