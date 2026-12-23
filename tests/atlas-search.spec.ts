import { test, expect } from '@playwright/test';

// The home-page atlas search: type a name, choose a star, and the map centres
// on it and opens its drawer. AtlasMap is client:only, so the input only exists
// once the island has hydrated.

test.beforeEach(async ({ page }) => {
  await page.goto('/design-patterns-of-everything/');
});

const search = (page: import('@playwright/test').Page) =>
  page.getByRole('combobox', { name: 'Find a star' });

test('the deferred search placeholder is gone', async ({ page }) => {
  await expect(search(page)).toBeVisible();
  await expect(page.getByText('SEARCH — deferred')).toHaveCount(0);
});

test('keyboard: type, arrow to a result, Enter opens its drawer', async ({ page }) => {
  const input = search(page);
  await input.fill('architecture');

  const options = page.getByRole('option');
  // Name matches rank first: the three "... Architecture" stars
  await expect(options.first()).toHaveText(/Architecture$/);
  await expect(input).toHaveAttribute('aria-expanded', 'true');

  await input.press('ArrowDown');
  const second = options.nth(1);
  await expect(second).toHaveAttribute('aria-selected', 'true');
  const name = (await second.textContent())!.replace(/^[ivx]+/, '').trim();

  await input.press('Enter');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toHaveValue(name);
  await expect(page.getByRole('link', { name: 'Open detail chart →' })).toBeVisible();
  await expect(page.getByText(name, { exact: true }).last()).toBeVisible();
});

test('mouse: choosing a result centres and zooms the map on the star', async ({ page }) => {
  const input = search(page);
  await input.fill('cqrs');
  await page.getByRole('option', { name: /CQRS/ }).click();

  const link = page.getByRole('link', { name: 'Open detail chart →' });
  await expect(link).toHaveAttribute('href', /\/patterns\/backend\/cqrs$/);

  // Zoomed to the focus scale, so star labels are drawn
  await expect(page.locator('g[transform^="translate("]').first())
    .toHaveAttribute('transform', /scale\(1\.2\)$/);
});

test('a query with no match says so; Escape closes the list', async ({ page }) => {
  const input = search(page);
  await input.fill('zzzz');
  await expect(page.getByText('No star by that name is charted.')).toBeVisible();

  await input.press('Escape');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.press('Escape');
  await expect(input).toHaveValue('');
});
