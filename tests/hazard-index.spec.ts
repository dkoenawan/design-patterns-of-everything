import { test, expect } from '@playwright/test';

const PAGE = '/design-patterns-of-everything/anti-patterns/';

// The index is built from the same register as the entries below it: it lists
// each entry once, with matching name, domain and severity, most severe first.
test('hazard index lists every catalog entry, most severe first', async ({ page }) => {
  await page.goto(PAGE);
  const links = await page.getByRole('navigation', { name: 'Index of Hazards' }).getByRole('link').all();
  expect(links.length).toBeGreaterThan(0);
  await expect(page.locator('article.entry')).toHaveCount(links.length);

  const hrefs = new Set<string>();
  const severities: number[] = [];
  for (const link of links) {
    const href = (await link.getAttribute('href'))!;
    hrefs.add(href);
    const entry = page.locator(`article.entry${href}`);
    await expect(entry.locator('h2')).toContainText((await link.locator('.index-name').textContent())!);
    await expect(entry.locator('.entry-domain')).toContainText((await link.locator('.index-domain').textContent())!);
    const label = (await link.locator('.index-severity-label').textContent())!;
    await expect(entry.locator('.entry-severity-label')).toContainText(label);
    severities.push(['Minor', 'Low', 'Moderate', 'High', 'Critical'].indexOf(label));
  }
  expect(hrefs.size).toBe(links.length);
  expect(severities).toEqual([...severities].sort((a, b) => b - a));
});

test('hazard index link brings its entry into view below the sticky nav', async ({ page }) => {
  await page.goto(PAGE);
  const link = page.getByRole('navigation', { name: 'Index of Hazards' }).getByRole('link').last();
  const href = (await link.getAttribute('href'))!;
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  const heading = page.locator(`article.entry${href} h2`);
  await expect(heading).toBeInViewport();
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(52);
});

test('hazard index fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(PAGE);
  for (const link of await page.locator('.index-link').all()) {
    const fits = await link.evaluate((el) =>
      el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= window.innerWidth);
    expect(fits, (await link.getAttribute('href'))!).toBe(true);
  }
});
