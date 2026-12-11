// Static checks on the HTML/CSS source. These run without a browser and catch
// broken links, missing files, invalid markup patterns and accessibility basics.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import * as cheerio from 'cheerio';
import { expect, test } from '@playwright/test';
import { PAGES, ROOT } from './support/site.mjs';

const load = (page) => cheerio.load(readFileSync(join(ROOT, page), 'utf8'));

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

/** Resolves a local href/src against the page, returning a repo-relative path or null for external URLs. */
function resolveLocal(page, ref) {
  if (!ref || /^(https?:|mailto:|tel:|data:|\/\/)/.test(ref)) return null;
  const [path] = ref.split(/[?#]/);
  if (!path) return null; // same-page anchor
  return posix.normalize(posix.join(posix.dirname(page), decodeURIComponent(path)));
}

for (const page of PAGES) {
  test.describe(page, () => {
    const $ = load(page);

    test('has the document basics', () => {
      expect($('html').attr('lang')).toBe('en');
      expect($('meta[charset]').length).toBe(1);
      expect($('meta[name="viewport"]').attr('content')).toContain('width=device-width');
      expect($('title').text().trim()).not.toBe('');
      expect($('meta[name="description"]').attr('content')?.trim()).toBeTruthy();
      expect($('link[rel="icon"]').length).toBe(1);
    });

    test('has one h1 and no skipped heading levels', () => {
      expect($('h1').length).toBe(1);
      let previous = 0;
      $('h1, h2, h3, h4, h5, h6').each((_, el) => {
        const level = Number(el.tagName[1]);
        expect(level, `<${el.tagName}> "${$(el).text().trim()}" follows h${previous}`).toBeLessThanOrEqual(previous + 1);
        previous = level;
      });
    });

    test('every image has an alt attribute', () => {
      const missing = $('img:not([alt])').map((_, el) => $(el).attr('src')).get();
      expect(missing).toEqual([]);
    });

    test('has no duplicate ids', () => {
      const ids = $('[id]').map((_, el) => $(el).attr('id')).get();
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    });

    test('does not nest interactive elements', () => {
      expect($('a button, button a, a a').length).toBe(0);
    });

    test('links that open a new tab use rel="noopener"', () => {
      $('a[target="_blank"]').each((_, el) => {
        expect($(el).attr('rel') ?? '', $(el).attr('href')).toContain('noopener');
      });
    });

    test('every local link and asset exists', () => {
      const refs = [
        ...$('[src]').map((_, el) => $(el).attr('src')).get(),
        ...$('[href]').map((_, el) => $(el).attr('href')).get(),
      ];
      const broken = refs
        .map((ref) => resolveLocal(page, ref))
        .filter((file) => file && !existsSync(join(ROOT, file)));
      expect(broken).toEqual([]);
    });

    test('same-page anchors point at an existing id', () => {
      $('a[href^="#"]').each((_, el) => {
        const id = $(el).attr('href').slice(1);
        expect($(`[id="${id}"]`).length, `#${id}`).toBe(1);
      });
    });

    test('links to other pages target an existing id', () => {
      $('a[href*=".html#"]').each((_, el) => {
        const href = $(el).attr('href');
        const [file, id] = href.split('#');
        const target = cheerio.load(readFileSync(join(ROOT, resolveLocal(page, file)), 'utf8'));
        expect(target(`[id="${id}"]`).length, href).toBe(1);
      });
    });
  });
}

test('every page shares the same navigation and footer', () => {
  // Resolve each nav link to a site path so pages at different depths compare equal.
  const signature = (page) => {
    const $ = load(page);
    const links = $('header a')
      .map((_, el) => {
        const href = $(el).attr('href');
        const hash = href.includes('#') ? href.slice(href.indexOf('#')) : '';
        if (href.startsWith('#')) return page + hash;
        return (resolveLocal(page, href) ?? href) + hash;
      })
      .get();
    return { links, footer: $('footer').text().replace(/\s+/g, ' ').trim() };
  };
  const [first, ...rest] = PAGES;
  for (const page of rest) expect(signature(page), page).toEqual(signature(first));
});

test('every page loads the shared stylesheet and scripts', () => {
  for (const page of PAGES) {
    const $ = load(page);
    const local = (sel, attr) => $(sel).map((_, el) => resolveLocal(page, $(el).attr(attr))).get().filter(Boolean);
    expect(local('link[rel="stylesheet"]', 'href'), page).toContain('css/style.css');
    expect(local('script[src]', 'src'), page).toEqual(expect.arrayContaining(['js/analytics.js', 'js/main.js']));
  }
});

test('every url() in the stylesheet exists', () => {
  const css = readFileSync(join(ROOT, 'css/style.css'), 'utf8');
  const urls = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
  const broken = urls
    .map((u) => resolveLocal('css/style.css', u))
    .filter((file) => file && !existsSync(join(ROOT, file)));
  expect(broken).toEqual([]);
});

test('every image in images/ is used by a page', () => {
  const used = new Set(
    PAGES.flatMap((page) => {
      const $ = load(page);
      return $('[src], link[href]').map((_, el) => resolveLocal(page, $(el).attr('src') ?? $(el).attr('href'))).get();
    })
  );
  const unused = walk(join(ROOT, 'images'))
    .map((file) => relative(ROOT, file).split('\\').join('/'))
    .filter((file) => !used.has(file));
  expect(unused).toEqual([]);
});

test('images stay within the size budget', () => {
  const BUDGET = 2 * 1024 * 1024;
  const oversized = walk(join(ROOT, 'images'))
    .map((file) => ({ file: relative(ROOT, file).split('\\').join('/'), size: statSync(file).size }))
    .filter(({ size }) => size > BUDGET)
    .map(({ file, size }) => `${file} (${(size / 1024 / 1024).toFixed(1)} MB)`);
  expect(oversized).toEqual([]);
});

test('file and folder names are web-safe', () => {
  const bad = walk(ROOT)
    .map((file) => relative(ROOT, file).split('\\').join('/'))
    .filter((file) => !/^(\.git|node_modules|test-results|playwright-report)\//.test(file))
    .filter((file) => /\s/.test(file) || /\.DS_Store$/.test(file));
  expect(bad).toEqual([]);
});

test('every page links to the resume PDF', () => {
  for (const page of PAGES) {
    const $ = load(page);
    const hrefs = $('a[href$=".pdf"]').map((_, el) => resolveLocal(page, $(el).attr('href'))).get();
    expect(hrefs.length, page).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(dirname(href)).toBe('docs');
      expect(existsSync(join(ROOT, href)), href).toBe(true);
    }
  }
});

test('case study images link to an enlargeable copy of themselves', () => {
  for (const page of PAGES.filter((p) => p.startsWith('pages/'))) {
    const $ = load(page);
    const zooms = $('a.zoom');
    expect(zooms.length, page).toBeGreaterThan(0);
    zooms.each((_, el) => {
      const img = $(el).find('img');
      expect(img.length).toBe(1);
      expect($(el).attr('href')).toBe(img.attr('src'));
    });
    expect($('dialog.lightbox').length, page).toBe(1);
  }
});

test('no unfinished placeholders ship to the live site', () => {
  for (const page of PAGES) {
    // Comments are fine (they hold notes for later); visible text is not.
    const $ = load(page);
    const text = $('body').text();
    expect(text, page).not.toMatch(/\[[A-Z][A-Z ,'.]+\]|lorem ipsum|TODO/i);
  }
});

test('images declare their size so the page does not jump while loading', () => {
  for (const page of PAGES) {
    const $ = load(page);
    const missing = $('img[src]')
      .filter((_, el) => !$(el).attr('width') || !$(el).attr('height'))
      .map((_, el) => $(el).attr('src'))
      .get();
    expect(missing, page).toEqual([]);
  }
});
