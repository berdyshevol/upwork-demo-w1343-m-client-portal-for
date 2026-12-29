# Change Request Portal — Demo

## Live demo

https://upwork-demo-w1343-m-client-portal-for.vercel.app


A single screen that replaces the Word-doc-and-Slack approach to change requests between a studio and its client.

## What it demonstrates

- **Seeded project** (Northwind Outdoor — Storefront Rebuild, $90/h) with two pre-made requests in mixed states.
- **Client / Studio role toggle**, so one screen shows both sides.
- **Submit → estimate → price → approve/decline**: the client submits a request, the studio enters hours, and the price (`hours × rate`) updates as the hours are typed. The client then approves or declines with one click.
- **Sequential CR numbers** (CR-01, CR-02, …) are assigned when a request is approved.
- **Running totals bar** showing approved hours, approved amount and the number of approved CRs.
- **Printable CR summary** at `/projects/[id]/cr/[crId]`. "Export PDF" opens the browser's print dialog, and print styles hide everything except the summary.
- **"Notification sent" toasts** show the email that would go out. No real email is sent.

## Persistence

Everything a visitor creates or changes is kept in one encoded, httpOnly cookie (`crp-state`). Nothing is stored in server memory or on disk, so the demo behaves the same on every serverless instance. Each browser has its own sandbox, and the cookie expires after 7 days. Seed data is read-only and stays in code.

## Run locally

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test         # Playwright acceptance tests (set DEMO_TEST_PORT to change the port)
```

## Stack

Next.js (App Router, server actions), TypeScript, Tailwind CSS, Playwright.
