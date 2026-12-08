import { test, expect } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// The catalog's filters must be operable by name with a screen reader, and
// its headings must not skip a level under the page's h1.
test('patterns catalog filters are labelled, grouped and announced', async ({ page }) => {
  await page.goto(`${BASE}/patterns-catalog`);
  // Astro removes the island's `ssr` attribute once React has hydrated it.
  await page.locator('astro-island:has(.catalog-container):not([ssr])').waitFor();

  const search = page.getByRole('searchbox', { name: 'Search patterns' });
  await expect(search).toBeVisible();

  const domains = page.getByRole('group', { name: 'By Domain' });
  const complexity = page.getByRole('group', { name: 'By Complexity' });
  await expect(domains.getByRole('checkbox')).toHaveCount(5);
  await expect(complexity.getByRole('checkbox')).toHaveCount(4);

  // Filter changes are announced through a live status region.
  const status = page.getByRole('status').filter({ hasText: /of \d+ patterns/ });
  const total = Number((await status.textContent())!.match(/of (\d+)/)![1]);
  await expect(status).toHaveText(`${total} of ${total} patterns`);
  await domains.getByRole('checkbox', { name: 'Backend' }).uncheck();
  await expect(status).not.toHaveText(`${total} of ${total} patterns`);

  // Card titles sit directly under the h1, one per visible card.
  const levels = await page.locator('main h1, main h2, main h3, main h4').evaluateAll(
    (els) => els.map((el) => Number(el.tagName[1])),
  );
  levels.slice(1).forEach((level, i) => {
    expect(level, `heading ${i + 2} skips a level`).toBeLessThanOrEqual(levels[i] + 1);
  });
  await expect(page.locator('.pattern-card h2')).toHaveCount(await page.locator('.pattern-card').count());
});
