import { test, expect, Page } from '@playwright/test';

async function setRole(page: Page, role: 'Client' | 'Studio') {
  await page.getByRole('button', { name: `View as ${role}` }).click();
  await expect(page.getByTestId('current-role')).toHaveText(role);
}

async function submitRequest(page: Page, title: string, description: string) {
  await setRole(page, 'Client');
  await page.getByLabel('Request title').fill(title);
  await page.getByLabel('Describe the change').fill(description);
  await page.getByRole('button', { name: 'Submit change request' }).click();
  const card = page.getByTestId('request-card').filter({ hasText: title });
  await expect(card).toBeVisible();
  await expect(card.getByTestId('status')).toHaveText('Submitted');
  return card;
}

async function estimate(page: Page, title: string, hours: string) {
  await setRole(page, 'Studio');
  const card = page.getByTestId('request-card').filter({ hasText: title });
  await card.getByLabel('Estimate (hours)').fill(hours);
  await card.getByRole('button', { name: 'Send estimate' }).click();
  await expect(card.getByTestId('status')).toHaveText('Estimated');
  return card;
}

test('FR4: entering 6 hours on a $90/h project immediately shows $540', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/projects\/northwind-rebuild/);
  await expect(page.getByRole('heading', { name: 'Northwind Outdoor — Storefront Rebuild' })).toBeVisible();
  await expect(page.getByTestId('hourly-rate')).toContainText('$90');
  await submitRequest(page, 'Add gift-wrap option at checkout', 'Checkbox on the cart page plus a $5 line item.');
  await setRole(page, 'Studio');
  const card = page.getByTestId('request-card').filter({ hasText: 'Add gift-wrap option at checkout' });
  await card.getByLabel('Estimate (hours)').fill('6');
  // price preview appears before anything is saved
  await expect(card.getByTestId('price-preview')).toHaveText('$540.00');
  await card.getByRole('button', { name: 'Send estimate' }).click();
  await expect(card.getByTestId('price')).toHaveText('$540.00');
  await expect(page.getByTestId('toast')).toContainText('Notification sent');
});

test('FR6: approving an estimated request assigns the next CR number in sequence', async ({ page }) => {
  await page.goto('/');
  await submitRequest(page, 'Swap hero banner for video', 'Autoplay muted 10s loop on the home page.');
  await submitRequest(page, 'Add size guide modal', 'Modal on product pages with the cm/in table.');
  await estimate(page, 'Swap hero banner for video', '4');
  await estimate(page, 'Add size guide modal', '3');
  await setRole(page, 'Client');
  const first = page.getByTestId('request-card').filter({ hasText: 'Swap hero banner for video' });
  await first.getByRole('button', { name: 'Approve' }).click();
  await expect(first.getByTestId('status')).toHaveText('Approved');
  await expect(first.getByTestId('cr-number')).toHaveText('CR-01');
  const second = page.getByTestId('request-card').filter({ hasText: 'Add size guide modal' });
  await second.getByRole('button', { name: 'Approve' }).click();
  await expect(second.getByTestId('cr-number')).toHaveText('CR-02');
});

test('FR8: totals bar increases by the approved amount right after approval', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('total-hours')).toHaveText('0 h');
  await expect(page.getByTestId('total-amount')).toHaveText('$0.00');
  await submitRequest(page, 'Klaviyo newsletter signup', 'Footer form wired to the main list.');
  await estimate(page, 'Klaviyo newsletter signup', '6');
  await setRole(page, 'Client');
  const card = page.getByTestId('request-card').filter({ hasText: 'Klaviyo newsletter signup' });
  await card.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByTestId('total-hours')).toHaveText('6 h');
  await expect(page.getByTestId('total-amount')).toHaveText('$540.00');
});

test('FR7: CR detail exports a clean printable summary with number, scope, hours and price', async ({ page }) => {
  await page.goto('/');
  await submitRequest(page, 'Wishlist page', 'Logged-in customers can save products to a wishlist.');
  await estimate(page, 'Wishlist page', '6');
  await setRole(page, 'Client');
  const card = page.getByTestId('request-card').filter({ hasText: 'Wishlist page' });
  await card.getByRole('button', { name: 'Approve' }).click();
  await expect(card.getByTestId('cr-number')).toHaveText('CR-01');
  await card.getByRole('link', { name: 'Open' }).click();
  await expect(page).toHaveURL(/\/cr\//);
  const summary = page.getByTestId('cr-summary');
  await expect(summary.getByRole('heading', { name: /CR-01/ })).toBeVisible();
  await expect(summary).toContainText('Wishlist page');
  await expect(summary).toContainText('Logged-in customers can save products to a wishlist.');
  await expect(summary.getByTestId('summary-hours')).toHaveText('6 h');
  await expect(summary.getByTestId('summary-price')).toHaveText('$540.00');
  await page.evaluate(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => { (window as unknown as { __printed: number }).__printed++; };
  });
  await page.getByRole('button', { name: 'Export PDF' }).click();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Export PDF' })).toBeHidden();
  await expect(summary).toBeVisible();
});

test('FR9: reloading keeps every request and status the visitor created', async ({ page }) => {
  await page.goto('/');
  await submitRequest(page, 'Persist me: store locator', 'Map of the 12 retail stores.');
  await submitRequest(page, 'Persist me: loyalty points', 'Show points balance in account header.');
  await estimate(page, 'Persist me: store locator', '5');
  await estimate(page, 'Persist me: loyalty points', '2');
  await setRole(page, 'Client');
  await page.getByTestId('request-card').filter({ hasText: 'Persist me: store locator' }).getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByTestId('request-card').filter({ hasText: 'Persist me: store locator' }).getByTestId('cr-number')).toHaveText('CR-01');
  await page.getByTestId('request-card').filter({ hasText: 'Persist me: loyalty points' }).getByRole('button', { name: 'Decline' }).click();
  await expect(page.getByTestId('request-card').filter({ hasText: 'Persist me: loyalty points' }).getByTestId('status')).toHaveText('Declined');

  await page.reload();
  const a = page.getByTestId('request-card').filter({ hasText: 'Persist me: store locator' });
  const b = page.getByTestId('request-card').filter({ hasText: 'Persist me: loyalty points' });
  await expect(a.getByTestId('status')).toHaveText('Approved');
  await expect(a.getByTestId('cr-number')).toHaveText('CR-01');
  await expect(b.getByTestId('status')).toHaveText('Declined');
  await expect(page.getByTestId('total-amount')).toHaveText('$450.00');
  // state lives in the cookie, not server memory: a fresh browser context sees only seed data
  const cookies = await page.context().cookies();
  expect(cookies.some((c) => c.name === 'crp-state')).toBe(true);
});

test('edge: declined request gets no CR number and does not change totals; seeded requests are shown', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('request-card').filter({ hasText: 'Apple Pay on checkout' })).toBeVisible();
  await expect(page.getByTestId('request-card').filter({ hasText: 'Fix footer link colours on mobile' })).toBeVisible();
  await estimate(page, 'Fix footer link colours on mobile', '1.5');
  await setRole(page, 'Client');
  const card = page.getByTestId('request-card').filter({ hasText: 'Fix footer link colours on mobile' });
  await expect(card.getByTestId('price')).toHaveText('$135.00');
  await card.getByRole('button', { name: 'Decline' }).click();
  await expect(card.getByTestId('status')).toHaveText('Declined');
  await expect(card.getByTestId('cr-number')).toHaveCount(0);
  await expect(page.getByTestId('total-amount')).toHaveText('$0.00');
});

test('edge: client cannot approve before an estimate exists, and invalid hours are rejected', async ({ page }) => {
  await page.goto('/');
  const card = await submitRequest(page, 'Edge: product reviews', 'Star ratings under each product.');
  await expect(card.getByRole('button', { name: 'Approve' })).toHaveCount(0);
  await expect(card).toContainText('Waiting for the studio');
  await setRole(page, 'Studio');
  await card.getByLabel('Estimate (hours)').fill('0');
  await expect(card.getByRole('button', { name: 'Send estimate' })).toBeDisabled();
});

test('edge: a tampered state cookie falls back to seed data instead of crashing', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'crp-state', value: '%7Bnot-json', url: baseURL! }]);
  await page.goto('/');
  await expect(page.getByTestId('request-card').filter({ hasText: 'Apple Pay on checkout' })).toBeVisible();
});

test('edge: state cookie stays under 4 KB even with many max-length requests', async ({ page, context }) => {
  await page.goto('/');
  for (let i = 1; i <= 6; i++) {
    const title = `Big ${i} `.padEnd(120, 'ü');
    await submitRequest(page, title, 'é'.repeat(600));
    const cookie = (await context.cookies()).find((c) => c.name === 'crp-state');
    expect(cookie, 'state cookie must be set').toBeTruthy();
    expect(cookie!.name.length + cookie!.value.length).toBeLessThan(4096);
  }
  await page.reload();
  await expect(page.getByTestId('request-card').filter({ hasText: 'Big 6' })).toBeVisible();
});
