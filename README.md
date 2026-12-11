# Che Schumacher — UX/UI Portfolio

Source for [www.cheschumacher.com](https://www.cheschumacher.com): a static site (HTML, CSS and a little JavaScript) served by GitHub Pages from the `main` branch. There is no build step: what's in the repo is what ships.

## Project layout

```
index.html                     Home page: hero, about, skills, projects, contact
pages/
  steward.html                 Case study: Steward beverage journaling app
  wild_heart_sanctuary.html    Case study: Wild Heart Sanctuary website redesign
css/style.css                  All styles, organised into numbered sections (tokens → responsive)
js/
  main.js                      Mobile menu, image lightbox, footer year
  analytics.js                 Google Analytics setup
images/
  icons/logo.png               Favicon
  home/                        Home page photos and the bootcamp badge
  projects/<project>/          Every image used by one case study
docs/                          Downloadable resume
tests/                         Automated tests (see below)
CNAME                          Custom domain for GitHub Pages
_config.yml                    Keeps dev-only files off the live site
```

Fonts are [Prata](https://fonts.google.com/specimen/Prata) for headings (it has one weight, so headings are never bold) and [Inter](https://fonts.google.com/specimen/Inter) for text, from Google Fonts. The only third-party script is Google Analytics. Colors, fonts and spacing are set once as variables at the top of `css/style.css`.

## Working on the site

Preview locally (requires Node 22+):

```bash
npm install
npm start          # http://localhost:4173
```

### Adding a case study

1. Copy `pages/steward.html` to `pages/<name>.html` and replace the content. Every case study uses the same blocks: title and summary (`case-header`, `case-hero`, `facts`, `problem-outcome`, `stats`), numbered sections (`case-section` with a `prose` column and `figure`s), and a `next-project` link at the end.
2. Put its images in `images/projects/<name>/`, using lowercase-hyphenated file names. Wrap each case study image in `<a href="same image" class="zoom">` so it opens in the lightbox, and give every `<img>` its `width` and `height`.
3. Add a card to the Case studies section of `index.html`, and point the other case studies' "Next case study" links so they form a loop.
4. Run `npm test`. It fails if a page's header differs from the others, if a link or image is missing, if an image has no `alt` text or size, or if a `[PLACEHOLDER]` is left in visible text.

Both case studies have HTML comments marking details worth adding, such as your role and the timeline in the summary block.

### Images

Give every `<img>` an `alt`. Describe what the image shows, or use `alt=""` for purely decorative images. Keep each image under 2 MB; resize screenshots to at most about 2× the size they're displayed at. The tests enforce the size limit and fail on images that no page uses.

## Tests

```bash
npx playwright install chromium   # first time only
npm test
```

The suite uses [Playwright](https://playwright.dev/) and runs on every push and pull request (`.github/workflows/test.yml`). Network calls to CDNs and analytics are stubbed, so the tests run offline.

| File | What it checks |
| --- | --- |
| `tests/static.spec.mjs` | HTML basics (lang, title, description, one `h1`, no skipped heading levels), `alt` on every image, no duplicate ids, no buttons nested in links, every local link and asset exists, every page has the same navigation and footer, no unused or oversized images, no spaces or `.DS_Store` in file names, every image has a size, case study images enlarge, resume linked from every page, no `[PLACEHOLDER]` text shipped |
| `tests/site.spec.mjs` | Desktop and mobile in a real browser: no JS errors or 404s, no sideways scrolling once every image has loaded, sticky header, content readable without JS, home page section order, hero buttons, clickable project cards, contact links, case study lightbox (open, Escape, close button, focus, no-JS fallback), next-project and back links, header navigation, mobile menu (open, close, Escape, focus), skip link |
| `tests/a11y.spec.mjs` | [axe-core](https://github.com/dequelabs/axe-core) audit of every page against WCAG 2.1 A/AA, desktop and mobile, with the mobile menu open |

## Roadmap

Ideas that weren't part of the cleanup:

- **Shared header and footer.** The header and footer are copied into each page (the tests keep the copies in sync). With more case studies, a small static site generator such as [Eleventy](https://www.11ty.dev/) could hold them in one template.
- **Before/after.** A screenshot of the original Wild Heart Sanctuary donation page would turn section 04 into a before/after comparison.
- **Missing facts.** Your role, timeline and measured results for each project (see the HTML comments in each case study).
- **Modern image formats.** Serving WebP/AVIF through `<picture>` would cut page weight further.
- **Resume.** `docs/2022CheResume.pdf` dates from 2022.
- **Contact form.** GitHub Pages can't run server code, so a form would need a hosted service such as Formspree. Until then, the email link is the contact method.
