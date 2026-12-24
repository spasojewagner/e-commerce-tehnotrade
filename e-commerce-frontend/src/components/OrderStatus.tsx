import type { Status } from '../api/types';
import { STATUS } from '../lib/status';

const LOOK: Record<Status, string> = {
  pending: 'bg-orange text-ink',
  processing: 'bg-ink text-white',
  completed: 'bg-panel text-ink',
  cancelled: 'bg-panel text-soft line-through',
};

export function OrderStatus({ status }: { status: Status }) {
  return <span className={`inline-flex h-8 items-center rounded-control px-3 text-sm font-semibold ${LOOK[status]}`}>{STATUS[status]}</span>;
}
