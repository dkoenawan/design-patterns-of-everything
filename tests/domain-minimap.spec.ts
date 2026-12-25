import { test, expect } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// The "Celestial position" chart on each domain page draws one star per
// pattern in the domain; each star must open that pattern's page.
for (const domain of ['frontend', 'backend', 'data', 'infra']) {
  test(`${domain} star chart links every star to its pattern page`, async ({ page, request }) => {
    await page.goto(`${BASE}/${domain}/`);
    const chart = page.getByRole('group', { name: /^Star chart of the/ });
    const stars = await chart.getByRole('link').evaluateAll((as) =>
      as.map((a) => ({ href: a.getAttribute('href')!, name: a.textContent!.trim() })));

    const entries = page.locator('.meta-item', { hasText: 'Entries' }).locator('.meta-num');
    await expect(entries).toHaveText(String(stars.length));

    for (const { href, name } of stars) {
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
      const heading = (await response.text()).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1];
      expect(heading, href).toContain(name);
    }
  });
}

test('star chart stars open by pointer and by keyboard', async ({ page }) => {
  const target = new RegExp(`${BASE}/patterns/backend/cqrs/$`);

  await page.goto(`${BASE}/backend/`);
  const star = page.getByRole('group', { name: /^Star chart of the/ }).getByRole('link', { name: 'CQRS' });
  await star.locator('text').click();
  await expect(page).toHaveURL(target);

  await page.goto(`${BASE}/backend/`);
  await star.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(target);
});
