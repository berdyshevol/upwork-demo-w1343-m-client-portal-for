import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PrintButton } from '@/components/PrintButton';
import { StatusBadge } from '@/components/StatusBadge';
import { formatHours, formatMoney, price } from '@/lib/format';
import { getProject } from '@/lib/seed';
import { mergeRequests, readState } from '@/lib/store';

export const dynamic = 'force-dynamic';

const date = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export default async function CrPage({ params }: { params: Promise<{ id: string; crId: string }> }) {
  const { id, crId } = await params;
  const project = getProject(id);
  if (!project) notFound();
  const req = mergeRequests(await readState()).find((r) => r.id === crId);
  if (!req) notFound();
  const amount = req.estimateHours != null ? price(req.estimateHours, project.hourlyRate) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href={`/projects/${project.id}`} className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to {project.name}
        </Link>
        {req.status === 'approved' ? (
          <PrintButton />
        ) : (
          <p className="text-sm text-slate-500">Export is available once the client approves.</p>
        )}
      </div>

      <article data-testid="cr-summary" className="rounded-xl bg-white p-8 ring-1 ring-slate-200 print:rounded-none print:p-0 print:ring-0">
        <header className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Change request summary</p>
            <h1 className="mt-1 text-2xl font-semibold">
              {req.crNumber ?? 'Not yet numbered'} — {req.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {project.name} · {project.client}
            </p>
          </div>
          <StatusBadge status={req.status} />
        </header>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Scope</h2>
          <p className="mt-2 whitespace-pre-wrap text-slate-800">{req.description || 'No description provided.'}</p>
        </section>

        <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-slate-200 pt-4 text-sm">
          <div>
            <dt className="text-slate-500">Estimate</dt>
            <dd data-testid="summary-hours" className="mt-1 text-lg font-semibold">
              {req.estimateHours != null ? formatHours(req.estimateHours) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Rate</dt>
            <dd className="mt-1 text-lg font-semibold">{formatMoney(project.hourlyRate)}/h</dd>
          </div>
          <div>
            <dt className="text-slate-500">Price</dt>
            <dd data-testid="summary-price" className="mt-1 text-lg font-semibold">
              {amount != null ? formatMoney(amount) : '—'}
            </dd>
          </div>
        </dl>

        <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
          Submitted {date(req.createdAt)} · Pixel &amp; Pine Studio · Prices are hours × the agreed project rate.
        </footer>
      </article>
    </div>
  );
}
