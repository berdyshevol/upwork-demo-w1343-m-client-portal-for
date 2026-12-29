import type { ChangeRequest, Project } from './types';

/** Read-only seed data. Visitor writes never touch these objects; they go in the cookie. */
export const PROJECT: Project = {
  id: 'northwind-rebuild',
  name: 'Northwind Outdoor — Storefront Rebuild',
  client: 'Northwind Outdoor Co.',
  hourlyRate: 90,
};

export const SEED_REQUESTS: readonly ChangeRequest[] = [
  {
    id: 'seed-apple-pay',
    title: 'Apple Pay on checkout',
    description:
      'Add Apple Pay as an express payment option on the cart and checkout pages, using the existing Stripe account.',
    estimateHours: 14,
    status: 'declined',
    crNumber: null,
    createdAt: '2026-12-02T10:15:00.000Z',
    seeded: true,
  },
  {
    id: 'seed-footer-links',
    title: 'Fix footer link colours on mobile',
    description:
      'Footer links render grey-on-grey below 480px. Match the desktop contrast and bump the tap targets to 44px.',
    estimateHours: null,
    status: 'submitted',
    crNumber: null,
    createdAt: '2026-12-18T14:40:00.000Z',
    seeded: true,
  },
];

export function getProject(id: string): Project | null {
  return id === PROJECT.id ? PROJECT : null;
}
