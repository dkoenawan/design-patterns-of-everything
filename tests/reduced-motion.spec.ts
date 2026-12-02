import { test, expect, type Page } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// Every page that hosts an animated canvas diagram.
const animatedPages = ['backend', 'data', 'infra', 'frontend', 'about', 'anti-patterns'];

/** Pixel snapshot of every canvas on the page, in document order. */
function snapshotCanvases(page: Page) {
  return page.$$eval('canvas', (canvases) =>
    (canvases as HTMLCanvasElement[]).map((c) => c.toDataURL()),
  );
}

/** Number of canvases with at least one painted pixel. */
function paintedCanvasCount(page: Page) {
  return page.$$eval('canvas', (canvases) =>
    (canvases as HTMLCanvasElement[]).filter((c) => {
      if (!c.width || !c.height) return false;
      const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] !== 0) return true;
      return false;
    }).length,
  );
}

async function open(page: Page, slug: string) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(`${BASE}/${slug}`);
  await page.waitForLoadState('networkidle');
  // Some diagrams are client:visible islands; bring each into view to hydrate it.
  for (const canvas of await page.locator('canvas').all()) {
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(300);
  return errors;
}

for (const slug of animatedPages) {
  test(`reduced motion holds the diagrams still: /${slug}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await open(page, slug);

    const first = await snapshotCanvases(page);
    expect(first.length).toBeGreaterThan(0);
    // The still is a settled frame, not an empty plate.
    expect(await paintedCanvasCount(page)).toBe(first.length);

    await page.waitForTimeout(700);
    expect(await snapshotCanvases(page)).toEqual(first);
    expect(errors).toEqual([]);
  });
}

test('diagrams animate by default and resume when reduced motion is turned off', async ({ page }) => {
  const errors = await open(page, 'backend');
  const moving = await snapshotCanvases(page);
  await page.waitForTimeout(700);
  expect(await snapshotCanvases(page)).not.toEqual(moving);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(300);
  const still = await snapshotCanvases(page);
  await page.waitForTimeout(700);
  expect(await snapshotCanvases(page)).toEqual(still);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForTimeout(700);
  expect(await snapshotCanvases(page)).not.toEqual(still);
  expect(errors).toEqual([]);
});
