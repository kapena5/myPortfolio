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
  main.js                      Mobile menu, scroll-reveal headings, footer year
  analytics.js                 Google Analytics setup
images/
  icons/                       Logo and social icons (plus their hover versions)
  banner/                      Gradient and cloud layers under each page's hero
  home/                        Home page photos and the bootcamp badge
  skills/                      Skill card photos
  projects/<project>/          Every image used by one case study
docs/                          Downloadable resume
tests/                         Automated tests (see below)
CNAME                          Custom domain for GitHub Pages
_config.yml                    Keeps dev-only files off the live site
```

Third-party scripts loaded from CDNs: [GSAP 3.10.4](https://gsap.com/) with ScrollTrigger (heading animations) and Google Analytics. If GSAP fails to load, or the visitor prefers reduced motion, the headings are simply shown with no animation.

## Working on the site

Preview locally (requires Node 22+):

```bash
npm install
npm start          # http://localhost:4173
```

### Adding a case study

1. Copy `pages/steward.html` to `pages/<name>.html` and replace the content. The section classes (`case-row`, `case-text`, `case-img`, `case-img-h400`…`h700`) are shared by all case studies.
2. Put its images in `images/projects/<name>/`, using lowercase-hyphenated file names.
3. Add the project to the **Projects** dropdown in the header of **every** page, and add a card to the Projects section of `index.html`.
4. Run `npm test`: it fails if a page's navigation differs from the others, if a link or image is missing, or if an image has no `alt` text.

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
| `tests/static.spec.mjs` | HTML basics (lang, title, description, one `h1`, no skipped heading levels), `alt` on every image, no duplicate ids, no buttons nested in links, every local link and asset exists, every page has the same navigation and footer, no unused or oversized images, no spaces or `.DS_Store` in file names |
| `tests/site.spec.mjs` | Desktop and mobile in a real browser: no JS errors or 404s, no sideways scrolling, headings reveal on scroll, headings still show without JS, without GSAP or with reduced motion, mobile menu (open, close, Escape, focus), keyboard-accessible Projects dropdown, project links and resume download |
| `tests/a11y.spec.mjs` | [axe-core](https://github.com/dequelabs/axe-core) audit of every page against WCAG 2.1 A/AA, desktop and mobile, with the mobile menu open |

## Roadmap

Ideas that weren't part of the cleanup:

- **Shared header and footer.** The header and footer are copied into each page (the tests keep the copies in sync). With more case studies, a small static site generator such as [Eleventy](https://www.11ty.dev/) could hold them in one template.
- **Hero GIF.** `images/projects/wild-heart-sanctuary/hero.gif` is 6 MB. Converting it to a looping MP4/WebM `<video>` would make it about 10× smaller.
- **Modern image formats.** Serving WebP/AVIF through `<picture>` would cut page weight further.
- **Resume.** `docs/2022CheResume.pdf` dates from 2022.
- **Contact form.** GitHub Pages can't run server code, so a form would need a hosted service such as Formspree. Until then, the email link is the contact method.
