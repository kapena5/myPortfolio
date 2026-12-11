// Browser tests: each runs in the "desktop" and "mobile" projects (see playwright.config.mjs).
import { PAGES, expect, routeExternal, test } from './support/site.mjs';

const isMobile = (testInfo) => testInfo.project.name === 'mobile';
const CASE_STUDIES = [
  ['pages/steward.html', 'Steward'],
  ['pages/wild_heart_sanctuary.html', 'Wild Heart Sanctuary'],
];

/** Scrolls through the page so lazy-loaded images load. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

for (const path of PAGES) {
  test.describe(path, () => {
    test('loads with no errors, missing files or broken images', async ({ page, problems }) => {
      await page.goto(path);
      await scrollThrough(page);
      await page.waitForLoadState('networkidle');

      const brokenImages = await page.$$eval('img:not(.lightbox img)', (imgs) =>
        imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'))
      );
      expect(brokenImages).toEqual([]);
      expect(problems).toEqual([]);
    });

    test('does not scroll sideways, even after every image has loaded', async ({ page, problems }) => {
      await page.goto(path);
      await scrollThrough(page); // lazy images can only widen the page once they load
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(problems).toEqual([]);
    });

    test('keeps the header visible while scrolling', async ({ page }) => {
      await routeExternal(page);
      await page.goto(path);
      await page.evaluate(() => window.scrollTo({ top: 2000, behavior: 'instant' }));
      await expect(page.locator('.site-header')).toBeInViewport();
      await expect(page.locator('.wordmark')).toBeVisible();
    });

    test('shows the footer with the current year', async ({ page }) => {
      await routeExternal(page);
      await page.goto(path);
      await expect(page.locator('footer')).toContainText(`2022–${new Date().getFullYear()}`);
    });

    test('content is readable with JavaScript disabled', async ({ browser }, testInfo) => {
      const context = await browser.newContext({ ...testInfo.project.use, javaScriptEnabled: false });
      const page = await context.newPage();
      await routeExternal(page);
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('main h2').first()).toBeVisible();
      await context.close();
    });
  });
}

test.describe('home page', () => {
  test('puts the work right after the hero', async ({ page }) => {
    await routeExternal(page);
    await page.goto('index.html');
    const ids = await page.$$eval('main > section[id]', (sections) => sections.map((s) => s.id));
    expect(ids).toEqual(['work', 'about', 'contact']);
  });

  test('hero buttons go to the work and the resume', async ({ page }) => {
    await routeExternal(page);
    await page.goto('index.html');
    const hero = page.locator('.hero');
    await expect(hero.locator('h1')).toBeVisible();
    await hero.getByRole('link', { name: 'View my work' }).click();
    await expect(page.locator('#work-title')).toBeInViewport();

    const resume = hero.getByRole('link', { name: /Resume/ });
    await expect(resume).toHaveAttribute('href', 'docs/2022CheResume.pdf');
    await expect(resume).toHaveAttribute('target', '_blank');
  });

  for (const [path, title] of CASE_STUDIES) {
    test(`the ${title} card opens its case study`, async ({ page }) => {
      await routeExternal(page);
      await page.goto('index.html');
      // The whole card is clickable, not just the link text.
      const card = page.locator('.project-card', { has: page.getByRole('heading', { name: title }) });
      await card.click();
      await expect(page).toHaveURL(new RegExp(path.replace('.', '\\.') + '$'));
      await expect(page.locator('h1')).toHaveText(title);
    });
  }

  test('contact section offers email and social links', async ({ page }) => {
    await routeExternal(page);
    await page.goto('index.html');
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', { name: 'che.schumacher@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:che.schumacher@gmail.com'
    );
    for (const name of ['LinkedIn', 'GitHub', 'Instagram']) {
      await expect(contact.getByRole('link', { name: new RegExp(name) })).toHaveAttribute('target', '_blank');
    }
  });
});

test.describe('case studies', () => {
  for (const [path, title] of CASE_STUDIES) {
    test(`${title}: images open in the lightbox and close with Escape`, async ({ page, problems }) => {
      await page.goto(path);
      const first = page.locator('a.zoom').first();
      const alt = await first.locator('img').getAttribute('alt');
      await expect(first).toHaveAccessibleName(`Enlarge image: ${alt}`);

      await first.click();
      const dialog = page.locator('dialog.lightbox');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('img')).toHaveAttribute('alt', alt);
      await expect.poll(() => dialog.locator('img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
      await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(first).toBeFocused();

      await first.click();
      await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
      expect(problems).toEqual([]);
    });

    test(`${title}: links back to all work and on to the next case study`, async ({ page }) => {
      await routeExternal(page);
      await page.goto(path);
      const [, otherTitle] = CASE_STUDIES.find(([p]) => p !== path);
      await page.locator('.next-project').click();
      await expect(page.locator('h1')).toHaveText(otherTitle);

      await page.getByRole('link', { name: 'All work' }).click();
      await expect(page).toHaveURL(/index\.html#work$/);
      await expect(page.locator('#work-title')).toBeInViewport();
    });
  }

  test('lightbox images fall back to opening the full image without JavaScript', async ({ browser }, testInfo) => {
    const context = await browser.newContext({ ...testInfo.project.use, javaScriptEnabled: false });
    const page = await context.newPage();
    await routeExternal(page);
    await page.goto('pages/wild_heart_sanctuary.html');
    await page.locator('a.zoom').first().click();
    await expect(page).toHaveURL(/\.png$/);
    await context.close();
  });
});

test.describe('navigation', () => {
  test('desktop shows every link in the header', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'Mobile uses the menu button');
    await routeExternal(page);
    await page.goto('pages/steward.html');
    await expect(page.locator('.hamburger')).toBeHidden();
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const name of ['Work', 'About', 'Contact', /Resume/]) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }
    await nav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/index\.html#about$/);
    await expect(page.locator('#about-title')).toBeInViewport();
  });

  test('mobile menu opens, closes and is keyboard friendly', async ({ page, problems }, testInfo) => {
    test.skip(!isMobile(testInfo), 'The menu button only exists on small screens');
    await page.goto('index.html');

    const toggle = page.locator('.hamburger');
    const menu = page.locator('#nav-menu');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAccessibleName('Close menu');
    await expect(menu).toBeVisible();
    await expect(page.locator('body')).toHaveClass(/stop-scrolling/);

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(menu).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/stop-scrolling/);

    await toggle.click();
    await menu.getByRole('link', { name: 'Contact' }).click();
    await expect(menu).toBeHidden();
    await expect(page.locator('#contact-title')).toBeInViewport();
    expect(problems).toEqual([]);
  });

  test('skip link jumps to the main content', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'Keyboard test');
    await routeExternal(page);
    await page.goto('pages/wild_heart_sanctuary.html');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });
});
