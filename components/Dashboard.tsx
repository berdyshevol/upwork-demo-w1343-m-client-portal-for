'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { createRequest, decideRequest, estimateRequest, setRole, type ActionResult } from '@/app/actions';
import { formatHours, formatMoney, isValidHours, price } from '@/lib/format';
import type { ChangeRequest, Project, Role } from '@/lib/types';
import { StatusBadge } from './StatusBadge';

interface Props {
  project: Project;
  requests: ChangeRequest[];
  role: Role;
  totals: { hours: number; amount: number; count: number };
}

export function Dashboard({ project, requests, role, totals }: Props) {
  const [toast, setToast] = useState<ActionResult | null>(null);
  const [pendingRole, startRole] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = (r: ActionResult) => {
    setToast(r);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 7000);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">Pixel &amp; Pine Studio · Client portal</p>
          <h1 className="mt-1 text-2xl font-semibold">{project.name}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Client: {project.client} · Rate{' '}
            <span data-testid="hourly-rate" className="font-medium text-slate-900">
              {formatMoney(project.hourlyRate)}/h
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="inline-flex rounded-lg bg-slate-200 p-1" role="group" aria-label="Role">
            {(['client', 'studio'] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={role === r}
                disabled={pendingRole}
                onClick={() => startRole(() => setRole(r))}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  role === r ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                View as {r === 'client' ? 'Client' : 'Studio'}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Acting as <span data-testid="current-role" className="font-medium">{role === 'client' ? 'Client' : 'Studio'}</span>
          </p>
        </div>
      </header>

      <section aria-label="Running total" className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200">
        <Stat label="Approved hours" value={formatHours(totals.hours)} testId="total-hours" />
        <Stat label="Approved amount" value={formatMoney(totals.amount)} testId="total-amount" />
        <Stat label="Approved CRs" value={String(totals.count)} testId="total-count" />
      </section>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <section aria-label="Change requests">
          <h2 className="mb-3 text-lg font-semibold">Change requests</h2>
          <ul className="space-y-3">
            {requests.map((r) => (
              <RequestCard key={r.id} req={r} project={project} role={role} notify={notify} />
            ))}
          </ul>
          <p className="mt-4 text-xs text-slate-500">
            Showing your requests plus two seeded ones. Your changes are saved in this browser&apos;s cookie for 7 days.
          </p>
        </section>

        <aside>
          {role === 'client' ? (
            <NewRequestForm notify={notify} />
          ) : (
            <div className="rounded-xl bg-white p-5 text-sm text-slate-600 ring-1 ring-slate-200">
              <h2 className="mb-2 text-base font-semibold text-slate-900">Studio view</h2>
              Enter hours on any submitted request. The price is calculated at {formatMoney(project.hourlyRate)}/h and
              the client is notified to approve or decline.
            </div>
          )}
        </aside>
      </div>

      {toast && (
        <div
          data-testid="toast"
          role="status"
          className={`fixed bottom-4 right-4 max-w-sm rounded-xl px-4 py-3 text-sm shadow-lg ring-1 ${
            toast.ok ? 'bg-slate-900 text-white ring-slate-800' : 'bg-rose-50 text-rose-900 ring-rose-200'
          }`}
        >
          <p className="font-semibold">{toast.ok ? 'Notification sent' : 'Could not save'}</p>
          <p className="mt-1 opacity-90">{toast.message}</p>
          {toast.ok && <p className="mt-1 text-xs opacity-60">Demo: no real email is sent.</p>}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="bg-white px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p data-testid={testId} className="mt-1 text-xl font-semibold tabular-nums">
        {value}
      </p>
    </div>
  );
}

function NewRequestForm({ notify }: { notify: (r: ActionResult) => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  return (
    <form
      ref={formRef}
      className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-slate-200"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await createRequest(fd);
          notify(r);
          if (r.ok) formRef.current?.reset();
        });
      }}
    >
      <h2 className="text-base font-semibold">New change request</h2>
      <label className="block text-sm">
        <span className="font-medium">Request title</span>
        <input
          name="title"
          required
          maxLength={120}
          placeholder="e.g. Add gift-wrap option at checkout"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Describe the change</span>
        <textarea
          name="description"
          rows={4}
          maxLength={600}
          placeholder="What should change, where, and why."
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
      >
        {pending ? 'Submitting…' : 'Submit change request'}
      </button>
    </form>
  );
}

function RequestCard({
  req,
  project,
  role,
  notify,
}: {
  req: ChangeRequest;
  project: Project;
  role: Role;
  notify: (r: ActionResult) => void;
}) {
  const [hoursText, setHoursText] = useState(req.estimateHours != null ? String(req.estimateHours) : '');
  const [pending, start] = useTransition();
  const hours = Number(hoursText);
  const valid = hoursText.trim() !== '' && isValidHours(hours);
  const canEstimate = role === 'studio' && (req.status === 'submitted' || req.status === 'estimated');
  const canDecide = role === 'client' && req.status === 'estimated';

  return (
    <li data-testid="request-card" className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center gap-2">
        {req.crNumber && (
          <span data-testid="cr-number" className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
            {req.crNumber}
          </span>
        )}
        <h3 className="font-medium">{req.title}</h3>
        <StatusBadge status={req.status} />
        {req.seeded && <span className="text-xs text-slate-400">seeded</span>}
        <Link
          href={`/projects/${project.id}/cr/${req.id}`}
          className="ml-auto text-sm font-medium text-indigo-600 hover:underline"
          aria-label="Open"
        >
          Open
        </Link>
      </div>
      {req.description && <p className="mt-2 text-sm text-slate-600">{req.description}</p>}

      {req.estimateHours != null && (
        <p className="mt-2 text-sm text-slate-700">
          {formatHours(req.estimateHours)} × {formatMoney(project.hourlyRate)}/h ={' '}
          <span data-testid="price" className="font-semibold">
            {formatMoney(price(req.estimateHours, project.hourlyRate))}
          </span>
        </p>
      )}

      {canEstimate && (
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            start(async () => notify(await estimateRequest(req.id, hours)));
          }}
        >
          <label className="text-sm">
            <span className="block font-medium">Estimate (hours)</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.25"
              min="0.25"
              value={hoursText}
              onChange={(e) => setHoursText(e.target.value)}
              className="mt-1 w-28 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
          </label>
          <p className="pb-2 text-sm text-slate-600">
            Price:{' '}
            <span data-testid="price-preview" className="font-semibold text-slate-900">
              {valid ? formatMoney(price(hours, project.hourlyRate)) : '—'}
            </span>
          </p>
          <button
            type="submit"
            disabled={!valid || pending}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
          >
            Send estimate
          </button>
        </form>
      )}

      {role === 'client' && req.status === 'submitted' && (
        <p className="mt-3 text-sm text-slate-500">Waiting for the studio to estimate this request.</p>
      )}

      {canDecide && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => notify(await decideRequest(req.id, 'approved')))}
            className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => notify(await decideRequest(req.id, 'declined')))}
            className="rounded-md bg-white px-4 py-1.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 disabled:opacity-50"
          >
            Decline
          </button>
        </div>
      )}
    </li>
  );
}
