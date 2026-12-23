import { test, expect } from '@playwright/test';

const INDEX = '/design-patterns-of-everything/case-studies/';

// The index summarises each study by hand, so its figures can drift from the
// study itself. Every figure it quotes must appear on the study page, and its
// pattern links must match the study's "Patterns applied" sidebar.
test('case-studies index agrees with each study it lists', async ({ page }) => {
  await page.goto(INDEX);
  const entries = await page.locator('article.entry').evaluateAll((articles) =>
    articles.map((el) => ({
      href: el.querySelector('.entry-link')!.getAttribute('href')!,
      facts: [...el.querySelectorAll('.row-value')].map((v) => v.textContent).join(' '),
      patterns: [...el.querySelectorAll('.row-pattern-link')].map((a) => a.getAttribute('href')),
    }))
  );
  expect(entries).toHaveLength(4);

  for (const { href, facts, patterns } of entries) {
    await page.goto(`${href}/`);
    const study = (await page.locator('main').textContent())!;
    const figures = facts.match(/\d[\d.,]*(?:[%×+]|[MK]\b)?/g) ?? [];
    expect(figures.length, href).toBeGreaterThan(0);
    for (const figure of figures) {
      const escaped = figure.replace(/[.+]/g, '\\$&');
      expect(study, `${href}: ${figure}`).toMatch(new RegExp(`(?<![\\d.])${escaped}(?!\\d)`));
    }

    const applied = await page
      .locator('a.pattern-link:not([href*="/anti-patterns"])')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(patterns, href).toEqual(applied);
  }
});
