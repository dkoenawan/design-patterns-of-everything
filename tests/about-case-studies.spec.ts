import { test, expect } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// The about page lists every case study with the patterns it applied. Each
// entry must match the study page it opens.
test('about page lists each case study with the patterns it applied', async ({ page, request }) => {
  await page.goto(`${BASE}/case-studies/`);
  const indexed = await page
    .locator('article.entry .entry-link')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')!.replace(/\/$/, '')));
  expect(indexed.length).toBeGreaterThan(0);

  await page.goto(`${BASE}/about/`);
  const work = await page.locator('.work-item').evaluateAll((items) =>
    items.map((el) => ({
      ref: el.querySelector('.work-ref')!.textContent!.trim(),
      title: el.querySelector('.work-link')!.textContent!.trim(),
      href: el.querySelector('.work-link')!.getAttribute('href')!,
      patterns: [...el.querySelectorAll('.work-pattern-link')].map((a) => a.getAttribute('href')!),
    }))
  );
  expect(work.map((w) => w.href.replace(/\/$/, '')).sort()).toEqual([...indexed].sort());

  for (const { ref, title, href, patterns } of work) {
    await page.goto(href);
    await expect(page.locator('h1'), href).toContainText(title);
    await expect(page.locator('main'), href).toContainText(ref);
    const applied = await page
      .locator('a.pattern-link:not([href*="/anti-patterns"])')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
    expect([...patterns].sort(), href).toEqual([...applied].sort());
    for (const pattern of patterns) {
      expect((await request.get(pattern)).status(), pattern).toBe(200);
    }
  }
});

test('about page closing link opens the patterns catalogue', async ({ page }) => {
  await page.goto(`${BASE}/about/`);
  await page.getByRole('link', { name: 'Explore patterns →' }).click();
  await expect(page).toHaveURL(new RegExp(`${BASE}/patterns-catalog/?$`));
});
