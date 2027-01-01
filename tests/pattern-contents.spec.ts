import { test, expect } from '@playwright/test';
import { patterns } from '../src/lib/atlas-data';

const BASE = '/design-patterns-of-everything';
const NAV_HEIGHT = 52;

test('every pattern page lists its own headings, in order', async ({ page }) => {
  test.setTimeout(120_000);

  for (const { href } of patterns.filter((p) => p.href)) {
    await page.goto(`${BASE}${href}/`, { waitUntil: 'domcontentloaded' });

    const listed = await page
      .getByRole('navigation', { name: 'On this plate' })
      .getByRole('link')
      .evaluateAll((links) => links.map((a) => [a.getAttribute('href'), a.textContent?.trim()]));
    const headings = await page
      .locator('.pattern-body > :is(h2, h3)')
      .evaluateAll((els) => els.map((h) => [`#${h.id}`, h.textContent?.trim()]));

    expect(headings.length, `${href} has no headings`).toBeGreaterThan(0);
    expect(listed, href).toEqual(headings);
  }
});

test('a contents link brings its heading into view below the sticky nav', async ({ page }) => {
  await page.goto(`${BASE}/patterns/backend/cqrs/`);
  await page.waitForLoadState('networkidle');

  // Above the playground, so its late loading cannot move the target
  const name = 'Publish events with the write, not after it';
  await page
    .getByRole('navigation', { name: 'On this plate' })
    .getByRole('link', { name })
    .click();

  await expect(page).toHaveURL(/#publish-events-with-the-write-not-after-it$/);
  const heading = page.getByRole('heading', { name });
  await expect(heading).toBeInViewport();
  const top = await heading.evaluate((h) => h.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(NAV_HEIGHT);
});
