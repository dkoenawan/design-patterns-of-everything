import { test, expect } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// Every page shares the site footer, so a reader who scrolls to the end of any
// page can reach the four domains and the four reference pages from there.
const expected = [
  `${BASE}/frontend/`,
  `${BASE}/backend/`,
  `${BASE}/data/`,
  `${BASE}/infra/`,
  `${BASE}/patterns-catalog/`,
  `${BASE}/case-studies/`,
  `${BASE}/anti-patterns/`,
  `${BASE}/about/`,
];

test('site footer links every domain and reference page on every page', async ({ request }) => {
  const sitemap = await (await request.get(`${BASE}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(paths.length).toBeGreaterThan(20);

  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const footer = html.match(/<footer class="site-footer[\s\S]*?<\/footer>/)?.[0];
    expect(footer, path).toBeTruthy();
    const hrefs = [...footer!.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
    // The wordmark links home; the columns hold the eight pages, in order.
    expect(hrefs, path).toEqual([`${BASE}/`, ...expected]);
  }

  for (const href of expected) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test('site footer reference column is a labelled navigation landmark', async ({ page }) => {
  await page.goto(`${BASE}/`);
  const reference = page.getByRole('navigation', { name: 'Reference navigation' });
  await expect(reference.getByRole('link')).toHaveText(['Patterns', 'Case studies', 'Anti-patterns', 'About']);
  await expect(page.getByRole('navigation', { name: 'Domain navigation' }).getByRole('link')).toHaveCount(4);
});
