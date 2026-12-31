import { test, expect } from '@playwright/test';

const base = '/design-patterns-of-everything';

// Relative luminance of a computed rgb() colour, 0 (black) to 1 (white)
const luminance = (rgb: string) => {
  const [r, g, b] = rgb.match(/[\d.]+/g)!.map((n) => {
    const c = Number(n) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test.describe('Print edition', () => {
  for (const path of [
    '/about',
    '/backend',
    '/anti-patterns',
    '/patterns-catalog',
    '/case-studies/backend-api-redesign',
    '/patterns/backend/cqrs',
  ]) {
    test(`${path} prints readable ink without the screen furniture`, async ({ page }) => {
      await page.goto(base + path);
      await expect(page.locator('.site-nav')).toBeVisible();
      await page.emulateMedia({ media: 'print' });

      await expect(page.locator('.site-nav')).toBeHidden();
      await expect(page.locator('.site-footer')).toBeHidden();
      await expect(page.locator('astro-island[component-url*="AtlasBackdrop"]')).toBeHidden();
      await expect(page.locator('main h1')).toBeVisible();

      // Every visible piece of text outside the drawn diagrams has at least
      // 4.5:1 contrast with white paper
      const colours = await page.evaluate(() => {
        const seen = new Map<string, string>();
        const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent!.trim();
          const el = walker.currentNode.parentElement!;
          if (!text || el.closest('svg, style, script') || !el.checkVisibility()) continue;
          seen.set(getComputedStyle(el).color, text.slice(0, 40));
        }
        return [...seen];
      });
      expect(colours.length).toBeGreaterThan(0);
      const faint = colours.filter(([colour]) => 1.05 / (luminance(colour) + 0.05) < 4.5);
      expect(faint).toEqual([]);
    });
  }

  test('the about page keeps its credentials and drops the animated plates', async ({ page }) => {
    await page.goto(`${base}/about`);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.cert-badge')).toHaveCount(4);
    await expect(page.locator('.cert-badge').first()).toBeVisible();
    await expect(page.getByText('8 yr', { exact: true })).toBeVisible();
    await expect(page.locator('.radar-row')).toBeHidden();
    await expect(page.locator('.timeline-row')).toBeHidden();
  });

  test('pattern pages wrap code and leave out the playground', async ({ page }) => {
    await page.setViewportSize({ width: 680, height: 960 }); // roughly A4 inside the margins
    await page.goto(`${base}/patterns/backend/cqrs`);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#live-playground')).toBeHidden();
    await expect(page.locator('#live-playground + p')).toBeHidden();
    await expect(page.locator('#when-to-use')).toBeVisible();
    const clipped = await page
      .locator('.pattern-body pre')
      .evaluateAll((pres) => pres.filter((p) => p.scrollWidth > p.clientWidth + 1).length);
    expect(clipped).toBe(0);
  });

  test('the home chart still prints as drawn', async ({ page }) => {
    await page.goto(base + '/');
    await expect(page.locator('[data-star]').first()).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-star]').first()).toBeVisible();
    await expect(page.locator('astro-island[component-url*="AtlasBackdrop"] > div')).toBeVisible();
  });
});
