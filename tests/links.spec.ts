import { test, expect, type APIRequestContext } from '@playwright/test';

// Site-wide link check. Every page in the sitemap is fetched, and every
// internal <a href> on it must resolve; when the link carries a #fragment, the
// target page must have an element with that id. Earlier 404s (catalog cards,
// pattern breadcrumbs) were caught one page at a time; this covers every link,
// including ones added later.

const BASE = '/design-patterns-of-everything/';

async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get(`${BASE}sitemap.xml`)).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

function anchorHrefs(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)].map((m) =>
    m[1].replace(/&amp;/g, '&')
  );
}

function hasId(html: string, id: string): boolean {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\sid="${escaped}"`).test(html);
}

test('every internal link on every page resolves, including #fragments', async ({ request }) => {
  test.setTimeout(120_000);

  const pages = await sitemapPaths(request);
  expect(pages.length).toBeGreaterThan(0);

  const html = new Map<string, string>();
  const status = new Map<string, number>();
  const fetchPage = async (path: string) => {
    if (!status.has(path)) {
      const res = await request.get(path);
      status.set(path, res.status());
      if (res.ok() && (res.headers()['content-type'] ?? '').includes('text/html')) {
        html.set(path, await res.text());
      }
    }
  };

  await Promise.all(pages.map(fetchPage));

  const broken: string[] = [];
  let checked = 0;
  for (const source of pages) {
    const body = html.get(source);
    expect(body, `${source} did not return HTML`).toBeTruthy();

    for (const href of anchorHrefs(body!)) {
      if (/^(mailto:|tel:|javascript:|data:)/.test(href)) continue;
      const url = new URL(href, `http://localhost${source}`);
      if (url.host !== 'localhost') continue; // external
      checked++;

      const target = url.pathname;
      if (!`${target}/`.startsWith(BASE)) {
        broken.push(`${source} → ${href} (outside the site base)`);
        continue;
      }
      await fetchPage(target);
      const code = status.get(target)!;
      if (code >= 400) {
        broken.push(`${source} → ${href} (${code})`);
        continue;
      }

      const fragment = decodeURIComponent(url.hash.slice(1));
      if (fragment && html.has(target) && !hasId(html.get(target)!, fragment)) {
        broken.push(`${source} → ${href} (no element with id "${fragment}")`);
      }
    }
  }

  expect(checked).toBeGreaterThan(pages.length);
  expect(broken, broken.join('\n')).toEqual([]);
});
