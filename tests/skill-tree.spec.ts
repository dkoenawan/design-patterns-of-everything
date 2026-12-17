import { test, expect } from '@playwright/test';

const BASE = '/design-patterns-of-everything';

// The skill tree nodes are SVG <g role="button"> elements, so keyboard reach
// and Enter / Space / Escape handling are hand-wired rather than native.
for (const domain of ['backend', 'data', 'infra', 'frontend']) {
  test(`skill tree nodes are keyboard-operable: ${domain}`, async ({ page }) => {
    await page.goto(`${BASE}/${domain}`);
    const island = page.locator('astro-island[component-url*="SkillTree"]:not([ssr])');
    await island.waitFor();

    // Exposed to assistive technology: a group of buttons, not an opaque image
    const tree = island.getByRole('group', { name: /skill progression/i });
    const nodes = tree.getByRole('button');
    await expect(nodes).toHaveCount(6);
    for (const node of await nodes.all()) {
      await expect(node).toHaveAttribute('tabindex', '0');
    }

    const panel = island.locator('[aria-live="polite"]');
    const first = nodes.nth(0);
    const second = nodes.nth(1);
    const firstName = ((await first.getAttribute('aria-label')) ?? '').split(' — ')[0];
    const secondName = ((await second.getAttribute('aria-label')) ?? '').split(' — ')[0];

    // Tab moves from one node to the next
    await first.focus();
    await page.keyboard.press('Tab');
    await expect(second).toBeFocused();

    // Enter selects and shows the note
    await page.keyboard.press('Enter');
    await expect(second).toHaveAttribute('aria-pressed', 'true');
    await expect(panel).toContainText(secondName);

    // Space selects another node without scrolling the page
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await first.focus();
    await page.keyboard.press(' ');
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(second).toHaveAttribute('aria-pressed', 'false');
    await expect(panel).toContainText(firstName);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

    // Escape clears the selection
    await page.keyboard.press('Escape');
    await expect(first).toHaveAttribute('aria-pressed', 'false');
    await expect(panel).toContainText(/select a skill/i);
  });
}
