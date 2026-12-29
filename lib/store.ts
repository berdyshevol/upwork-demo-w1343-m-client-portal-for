import { cookies } from 'next/headers';
import { SEED_REQUESTS } from './seed';
import type { ChangeRequest, Role, Status } from './types';

/**
 * All visitor-written state lives in one encoded cookie (see .claude/adr/0001).
 * No module-level store: a second serverless instance must see the same thing.
 */
const COOKIE = 'crp-state';
const MAX_VISITOR_REQUESTS = 4;
/**
 * Browser per-cookie limit is 4096 bytes (name + value). Next's cookies().set()
 * percent-encodes the value again on the wire, so budget against that size.
 */
const MAX_COOKIE_WIRE_BYTES = 3800;

interface Edit {
  status: Status;
  estimateHours: number | null;
  crNumber: string | null;
}

interface VisitorRequest {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface DemoState {
  role: Role;
  requests: VisitorRequest[];
  edits: Record<string, Edit>;
  nextCr: number;
}

const empty = (): DemoState => ({ role: 'client', requests: [], edits: {}, nextCr: 1 });

export async function readState(): Promise<DemoState> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return empty();
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<DemoState>;
    const base = empty();
    return {
      role: parsed.role === 'studio' ? 'studio' : 'client',
      requests: Array.isArray(parsed.requests) ? parsed.requests : base.requests,
      edits: parsed.edits && typeof parsed.edits === 'object' ? parsed.edits : base.edits,
      nextCr: typeof parsed.nextCr === 'number' && parsed.nextCr > 0 ? parsed.nextCr : base.nextCr,
    };
  } catch {
    return empty();
  }
}

function wireSize(value: string): number {
  return COOKIE.length + 1 + encodeURIComponent(value).length;
}

function encode(state: DemoState): string {
  return encodeURIComponent(JSON.stringify(state));
}

/**
 * Shrink state until its encoded cookie value fits the byte budget:
 * keep the last N visitor requests, drop the oldest while too big, and as a last
 * resort trim the remaining descriptions/titles (non-ASCII text can expand ~9x).
 */
export function fitState(next: DemoState): { state: DemoState; value: string } {
  let requests = next.requests.slice(-MAX_VISITOR_REQUESTS).map((r) => ({ ...r }));
  const build = (): DemoState => {
    const keep = new Set([...SEED_REQUESTS.map((r) => r.id), ...requests.map((r) => r.id)]);
    const edits = Object.fromEntries(Object.entries(next.edits).filter(([id]) => keep.has(id)));
    return { ...next, requests, edits };
  };
  let state = build();
  let value = encode(state);
  while (wireSize(value) > MAX_COOKIE_WIRE_BYTES && requests.length > 1) {
    requests = requests.slice(1);
    state = build();
    value = encode(state);
  }
  while (wireSize(value) > MAX_COOKIE_WIRE_BYTES && requests.length === 1) {
    const r = requests[0];
    if (r.description.length > 0) {
      r.description = r.description.slice(0, Math.floor(r.description.length * 0.75));
    } else if (r.title.length > 1) {
      r.title = r.title.slice(0, Math.floor(r.title.length * 0.75));
    } else {
      requests = [];
    }
    state = build();
    value = encode(state);
  }
  return { state, value };
}

/** Only call from a server action or route handler. */
export async function writeState(next: DemoState): Promise<void> {
  const { value } = fitState(next);
  (await cookies()).set(COOKIE, value, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** Seed requests plus the visitor's own, with the visitor's edits applied. Newest first. */
export function mergeRequests(state: DemoState): ChangeRequest[] {
  const seeded = SEED_REQUESTS.map((r) => ({ ...r, ...(state.edits[r.id] ?? {}) }));
  const fresh: Edit = { status: 'submitted', estimateHours: null, crNumber: null };
  const mine: ChangeRequest[] = state.requests.map((r) => ({
    ...r,
    ...(state.edits[r.id] ?? fresh),
    seeded: false,
  }));
  return [...seeded, ...mine].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function totals(requests: ChangeRequest[], rate: number) {
  const approved = requests.filter((r) => r.status === 'approved' && r.estimateHours != null);
  const hours = approved.reduce((s, r) => s + (r.estimateHours ?? 0), 0);
  return { hours, amount: Math.round(hours * rate * 100) / 100, count: approved.length };
}
