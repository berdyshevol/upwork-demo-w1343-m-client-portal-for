'use server';

import { revalidatePath } from 'next/cache';
import { PROJECT } from '@/lib/seed';
import { mergeRequests, readState, writeState } from '@/lib/store';
import { formatHours, formatMoney, isValidHours, price } from '@/lib/format';
import type { Role } from '@/lib/types';

export interface ActionResult {
  ok: boolean;
  message: string;
}

const refresh = () => revalidatePath('/projects/[id]', 'page');

export async function setRole(role: Role): Promise<void> {
  const state = await readState();
  await writeState({ ...state, role: role === 'studio' ? 'studio' : 'client' });
  refresh();
}

export async function createRequest(form: FormData): Promise<ActionResult> {
  const title = String(form.get('title') ?? '').trim().slice(0, 120);
  const description = String(form.get('description') ?? '').trim().slice(0, 600);
  if (!title) return { ok: false, message: 'Give the request a title.' };
  const state = await readState();
  const id = `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  await writeState({
    ...state,
    requests: [...state.requests, { id, title, description, createdAt: new Date().toISOString() }],
  });
  refresh();
  return {
    ok: true,
    message: `To: studio@pixelandpine.dev — "${title}" was submitted on ${PROJECT.name} and is waiting for an estimate.`,
  };
}

export async function estimateRequest(id: string, hours: number): Promise<ActionResult> {
  if (!isValidHours(hours)) return { ok: false, message: 'Enter an estimate above 0 hours.' };
  const state = await readState();
  const req = mergeRequests(state).find((r) => r.id === id);
  if (!req) return { ok: false, message: 'That request no longer exists.' };
  if (req.status === 'approved') return { ok: false, message: 'Approved requests are locked.' };
  await writeState({
    ...state,
    edits: { ...state.edits, [id]: { status: 'estimated', estimateHours: hours, crNumber: null } },
  });
  refresh();
  return {
    ok: true,
    message: `To: ops@northwindoutdoor.com — "${req.title}" is estimated at ${formatHours(hours)} × ${formatMoney(PROJECT.hourlyRate)}/h = ${formatMoney(price(hours, PROJECT.hourlyRate))}. Approve or decline in the portal.`,
  };
}

export async function decideRequest(id: string, decision: 'approved' | 'declined'): Promise<ActionResult> {
  const state = await readState();
  const req = mergeRequests(state).find((r) => r.id === id);
  if (!req) return { ok: false, message: 'That request no longer exists.' };
  if (req.status !== 'estimated' || req.estimateHours == null)
    return { ok: false, message: 'Only estimated requests can be approved or declined.' };
  let crNumber: string | null = null;
  let nextCr = state.nextCr;
  if (decision === 'approved') {
    crNumber = `CR-${String(nextCr).padStart(2, '0')}`;
    nextCr += 1;
  }
  await writeState({
    ...state,
    nextCr,
    edits: { ...state.edits, [id]: { status: decision, estimateHours: req.estimateHours, crNumber } },
  });
  refresh();
  const amount = formatMoney(price(req.estimateHours, PROJECT.hourlyRate));
  return {
    ok: true,
    message:
      decision === 'approved'
        ? `To: studio@pixelandpine.dev — ${crNumber} "${req.title}" approved by Northwind for ${amount}. Schedule it in.`
        : `To: studio@pixelandpine.dev — "${req.title}" (${amount}) was declined by Northwind.`,
  };
}
