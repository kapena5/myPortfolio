// Browser tests: each runs in the "desktop" and "mobile" projects (see playwright.config.mjs).
import { PAGES, expect, routeExternal, test } from './support/site.mjs';

const isMobile = (testInfo) => testInfo.project.name === 'mobile';

for (const path of PAGES) {
  test.describe(path, () => {
    test('loads with no errors, missing files or broken images', async ({ page, problems }) => {
      await page.goto(path);
      await page.waitForLoadState('load');

      const brokenImages = await page.$$eval('img', (imgs) =>
        imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'))
      );
      expect(brokenImages).toEqual([]);
      expect(problems).toEqual([]);
    });

    test('does not scroll sideways', async ({ page, problems }) => {
      await page.goto(path);
      await page.waitForLoadState('load');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(problems).toEqual([]);
    });

    test('section headings reveal when scrolled into view', async ({ page, problems }) => {
      await page.goto(path);
      const headings = page.locator('.revealUp');
      expect(await headings.count()).toBeGreaterThan(0);
      await expect(headings.first()).toBeHidden(); // hidden until scrolled to

      for (const heading of await headings.all()) {
        // Centre it: ScrollTrigger reveals a heading once its top passes 90% of the viewport.
        await heading.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await expect(heading).toBeVisible();
      }
      expect(problems).toEqual([]);
    });

    test('shows the footer with the current year', async ({ page }) => {
      await routeExternal(page);
      await page.goto(path);
      await expect(page.locator('footer')).toContainText(`2022–${new Date().getFullYear()}`);
    });
  });
}

test.describe('progressive enhancement', () => {
  test('headings stay visible if the animation library fails to load', async ({ page }) => {
    await routeExternal(page, { gsap: false });
    await page.goto('index.html');
    await expect(page.locator('#about-title')).toBeVisible();
    await expect(page.locator('#contact-title')).toBeVisible();
  });

  test('headings are shown without animation when reduced motion is preferred', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await routeExternal(page);
    await page.goto('index.html');
    await expect(page.locator('#contact-title')).toBeVisible();
    const cloudAnimation = await page
      .locator('.clouds img')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(cloudAnimation).toBe('none');
  });

  test('headings are visible with JavaScript disabled', async ({ browser }, testInfo) => {
    const context = await browser.newContext({ ...testInfo.project.use, javaScriptEnabled: false });
    const page = await context.newPage();
    await routeExternal(page);
    await page.goto('index.html');
    await expect(page.locator('#about-title')).toBeVisible();
    await context.close();
  });
});

test.describe('navigation', () => {
  test('mobile menu opens, closes and is keyboard friendly', async ({ page, problems }, testInfo) => {
    test.skip(!isMobile(testInfo), 'The hamburger menu only exists on small screens');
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
    // Project links are reachable without hover on touch screens.
    await expect(menu.getByRole('link', { name: 'Wild Heart Sanctuary' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(menu).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/stop-scrolling/);

    await toggle.click();
    await menu.getByRole('link', { name: 'Steward' }).click();
    await expect(page).toHaveURL(/pages\/steward\.html$/);
    await expect(page.locator('h1')).toHaveText('Steward App Design');
    expect(problems).toEqual([]);
  });

  test('projects dropdown opens on hover and keyboard focus', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'Desktop-only dropdown');
    await routeExternal(page);
    await page.goto('index.html');

    const dropdown = page.locator('.projects-content');
    await expect(dropdown).toBeHidden();
    await page.locator('.nav-item-dropdown > .nav-link').hover();
    await expect(dropdown).toBeVisible();

    await page.mouse.move(0, 600);
    await expect(dropdown).toBeHidden();
    await page.locator('.nav-item-dropdown > .nav-link').focus();
    await expect(dropdown).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(dropdown.getByRole('link', { name: 'Steward' })).toBeFocused();
  });

  test('case study pages link back to the projects section', async ({ page }, testInfo) => {
    await routeExternal(page);
    await page.goto('pages/wild_heart_sanctuary.html');
    if (isMobile(testInfo)) await page.locator('.hamburger').click();
    await page.locator('#nav-menu').getByRole('link', { name: 'Projects', exact: true }).click();
    await expect(page).toHaveURL(/index\.html#projects$/);
    await expect(page.locator('#projects')).toBeInViewport();
  });

  test('home page project buttons open their case studies', async ({ page }) => {
    await routeExternal(page);
    for (const [name, heading] of [
      ['View the Steward case study', 'Steward App Design'],
      ['View the Wild Heart Sanctuary case study', 'Wild Heart Sanctuary Redesign'],
    ]) {
      await page.goto('index.html');
      await page.getByRole('link', { name }).click();
      await expect(page.locator('h1')).toHaveText(heading);
    }
  });

  test('resume button downloads the PDF', async ({ page }) => {
    await routeExternal(page);
    await page.goto('index.html');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Resume' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  });
});
