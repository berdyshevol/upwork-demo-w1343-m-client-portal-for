import { STATUS_LABEL } from '@/lib/format';
import type { Status } from '@/lib/types';

const STYLES: Record<Status, string> = {
  submitted: 'bg-sky-100 text-sky-800 ring-sky-200',
  estimated: 'bg-amber-100 text-amber-800 ring-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  declined: 'bg-rose-100 text-rose-800 ring-rose-200',
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span data-testid="status" className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${STYLES[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
