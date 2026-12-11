// Shared helpers for the test suite.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Every HTML page on the site, as paths relative to the repo root. */
export const PAGES = ['index.html', 'pages/steward.html', 'pages/wild_heart_sanctuary.html'];

const require = createRequire(import.meta.url);
const gsapDir = dirname(require.resolve('gsap/package.json'));
const GSAP = {
  'gsap.min.js': readFileSync(join(gsapDir, 'dist/gsap.min.js')),
  'ScrollTrigger.min.js': readFileSync(join(gsapDir, 'dist/ScrollTrigger.min.js')),
};

/**
 * Keeps tests hermetic: the GSAP CDN scripts are served from node_modules
 * (same pinned version) and every other third-party request (analytics,
 * Google Fonts) is answered with an empty response.
 *
 * Pass `{ gsap: false }` to simulate the CDN being unreachable.
 */
export async function routeExternal(page, { gsap = true } = {}) {
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => {
    const url = route.request().url();
    const file = Object.keys(GSAP).find((name) => url.endsWith('/' + name));
    if (file) {
      return gsap
        ? route.fulfill({ body: GSAP[file], contentType: 'text/javascript' })
        : route.abort();
    }
    return route.fulfill({ status: 204, body: '' });
  });
}

/**
 * A `page` fixture that routes external requests and records any problem a
 * visitor could hit: uncaught exceptions, console errors, and failed requests
 * for the site's own files. Each test asserts `problems` is empty when it is done.
 */
export const test = base.extend({
  problems: async ({ page }, use) => {
    const problems = [];
    page.on('pageerror', (err) => problems.push(`page error: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') problems.push(`console error: ${msg.text()}`);
    });
    page.on('response', (res) => {
      if (res.url().startsWith('http://localhost') && res.status() >= 400) {
        problems.push(`HTTP ${res.status()}: ${res.url()}`);
      }
    });
    page.on('requestfailed', (req) => {
      if (req.url().startsWith('http://localhost')) problems.push(`request failed: ${req.url()}`);
    });
    await routeExternal(page);
    await use(problems);
  },
});

export { expect };
