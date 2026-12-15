import { test, expect } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

const studies = [
  'backend-api-redesign',
  'data-pipeline-migration',
  'infra-platform-migration',
  'frontend-micro-frontend-migration',
];
const domains = ['frontend', 'backend', 'data', 'infra'];

// Each domain page lists every case study whose "Patterns applied" sidebar
// names one of the domain's patterns, with exactly those patterns. The
// expectation is read from the study pages themselves, so the two cannot drift.
test('domain pages list the case studies that apply their patterns', async ({ page, request }) => {
  // domain -> study href -> sorted pattern hrefs in that domain
  const expected = new Map<string, Map<string, string[]>>(domains.map((d) => [d, new Map()]));
  for (const slug of studies) {
    const href = `${BASE}/case-studies/${slug}/`;
    const html = await (await request.get(href)).text();
    for (const [, link] of html.matchAll(/<a href="([^"]+)" class="pattern-link"/g)) {
      const domain = link.match(new RegExp(`^${BASE}/patterns/([\\w-]+)/[\\w-]+/$`))?.[1];
      if (!domain) continue; // anti-pattern links share the class
      const byStudy = expected.get(domain)!;
      byStudy.set(href, [...(byStudy.get(href) ?? []), link].sort());
    }
  }

  for (const domain of domains) {
    await page.goto(`${BASE}/${domain}`);
    const items = await page.locator('.study-list > li').evaluateAll((lis) =>
      lis.map((li) => ({
        href: li.querySelector('a.study-link')!.getAttribute('href')!,
        patterns: [...li.querySelectorAll('a.study-pattern')].map((a) => a.getAttribute('href')!).sort(),
      })));
    const want = [...expected.get(domain)!].map(([href, patterns]) => ({ href, patterns }));
    expect(want.length, domain).toBeGreaterThan(0);
    expect(new Map(items.map((i) => [i.href, i.patterns])), domain)
      .toEqual(new Map(want.map((w) => [w.href, w.patterns])));
    await expect(page.locator('a.study-register-link')).toHaveAttribute('href', `${BASE}/case-studies/`);
  }
});
