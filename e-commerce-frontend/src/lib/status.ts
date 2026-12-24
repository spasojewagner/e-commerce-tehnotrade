import type { Status } from '../api/types';

export const STATUS: Record<Status, string> = { pending: 'Na čekanju', processing: 'U obradi', completed: 'Isporučeno', cancelled: 'Otkazano' };
