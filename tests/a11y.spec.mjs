// Automated accessibility audit (axe-core) against WCAG 2.1 A and AA rules.
import AxeBuilder from '@axe-core/playwright';
import { PAGES, expect, test } from './support/site.mjs';

for (const path of PAGES) {
  test(`${path} has no WCAG 2.1 A/AA violations`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // show all headings immediately
    await page.goto(path);
    await page.waitForLoadState('load');
    if (testInfo.project.name === 'mobile') {
      await page.locator('.hamburger').click(); // audit the open menu too
    }

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
    );
    expect(summary).toEqual([]);
  });
}
