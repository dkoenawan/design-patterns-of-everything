import { test, expect, type Page } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// The nav overflowed every page below ~1024px, and wide comparison tables
// overflowed pattern pages on phones (schema-driven-validation and
// micro-frontend-architecture have the widest ones).
const PAGES = [
  '/',
  '/backend/',
  '/anti-patterns/',
  '/case-studies/backend-api-redesign/',
  '/patterns/data/schema-driven-validation/',
  '/patterns/frontend/micro-frontend-architecture/',
];

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

for (const width of [360, 768]) {
  test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(`${BASE}${path}`);
      expect(await horizontalOverflow(page), `${path} at ${width}px`).toBe(0);
    }
  });
}

test('the nav folds behind a Contents button on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${BASE}/backend/`);

  const toggle = page.locator('.site-nav .nav-toggle');
  const links = page.locator('#site-nav-links');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(links).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(links).toBeVisible();
  await expect(links.locator('a[aria-current="page"]')).toHaveText('Backend');

  // Escape closes the panel and returns focus to the button
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(links).toBeHidden();
  await expect(toggle).toBeFocused();

  // A click outside the nav closes it too
  await toggle.click();
  await page.locator('main').click({ position: { x: 10, y: 400 } });
  await expect(links).toBeHidden();

  // The sticky bar keeps its 52px height, so anchor offsets elsewhere still hold
  const bar = await page.locator('.site-nav').boundingBox();
  expect(bar!.height).toBeLessThanOrEqual(53); // 52px bar + 0.5px hairline
});

test('the nav shows every link inline on wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE}/backend/`);
  await expect(page.locator('.site-nav .nav-toggle')).toBeHidden();
  await expect(page.locator('#site-nav-links a')).toHaveCount(8);
  for (const link of await page.locator('#site-nav-links a').all()) {
    await expect(link).toBeVisible();
  }
});

test('wide pattern tables scroll inside a focusable region', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${BASE}/patterns/data/schema-driven-validation/`);
  const region = page.locator('.pattern-body .table-scroll').first();
  await expect(region).toHaveAttribute('role', 'region');
  await expect(region).toHaveAttribute('tabindex', '0');
  const scrolls = await region.evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(scrolls, 'table is wider than the screen and scrolls within its region').toBe(true);
});
