import { test, expect, type Page } from '@playwright/test';

const ABOUT = '/design-patterns-of-everything/about/';

// The ProfileSheet island on /about: one meter per domain whose fill width
// matches its aria-valuenow once the row has been seen.
const meters = (page: Page) => page.locator('[role="meter"]');

async function waitForSheet(page: Page) {
  const island = page.locator('astro-island:has([role="meter"])');
  await island.scrollIntoViewIfNeeded();
  await page.locator('astro-island:has([role="meter"]):not([ssr])').waitFor();
}

// Fill width as a percentage of its track, rounded.
async function fillPercents(page: Page) {
  return meters(page).evaluateAll((els) =>
    els.map((el) => {
      const fill = el.firstElementChild as HTMLElement;
      return Math.round((fill.getBoundingClientRect().width / el.getBoundingClientRect().width) * 100);
    }),
  );
}

async function levels(page: Page) {
  return meters(page).evaluateAll((els) => els.map((el) => Number(el.getAttribute('aria-valuenow'))));
}

test('proficiency bars fill to their level once scrolled into view', async ({ page }) => {
  await page.goto(ABOUT);
  await waitForSheet(page);
  await expect(meters(page)).toHaveCount(4);
  const expected = await levels(page);
  await expect.poll(() => fillPercents(page), { timeout: 5000 }).toEqual(expected);
});

test('with reduced motion the bars are drawn at their level without animating', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(ABOUT);
  await waitForSheet(page);
  const expected = await levels(page);
  // No stagger or transition: every bar is already full on the first check.
  await expect.poll(() => fillPercents(page), { timeout: 1000, intervals: [50] }).toEqual(expected);
  const transitions = await meters(page).evaluateAll((els) =>
    els.map((el) => getComputedStyle(el.firstElementChild as Element).transitionDuration),
  );
  for (const t of transitions) expect(t).toBe('0s');
});

test('the proficiency sheet fits a 360px phone without widening the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(ABOUT);
  await waitForSheet(page);
  const overflow = await meters(page).evaluateAll((els) => {
    const sheet = els[0].parentElement!.parentElement!;
    return sheet.scrollWidth - sheet.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
  for (const box of await meters(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThan(40);
    expect(box.right).toBeLessThanOrEqual(360);
  }
});
