# The Celeste POS website

The site of **[Celeste POS](../README.md)**, a system for paying at an Android terminal with your face and a smile. It
is the title page of the project and a portfolio of its chief architect, Dmitrii Prikhodko. Celeste POS is
non-commercial at this stage, and payments go through a bank simulator.

One idea runs through every page: **a flat line means no, a curved line means yes, a smile.** The
coin is the button and the sun.

## Stack

| Area      | Choice                                                                      |
| --------- | --------------------------------------------------------------------------- |
| Framework | Astro 7, static output, no backend                                          |
| Language  | TypeScript, strict                                                          |
| Styling   | Tailwind CSS v4 and scoped component CSS                                    |
| Icons     | Lucide (`@lucide/astro`)                                                    |
| Motion    | CSS, Web Animations, View Transitions and small TypeScript, no UI framework |
| Camera    | MediaPipe face landmarker in the browser, loaded only in the terminal mode  |
| Fonts     | Geologica and JetBrains Mono, served by the site itself                     |

## Pages

Every page exists in every enabled language: English at `/`, the others under their prefixes (`/ru/`, `/ja/` …).

| Path             | What it shows                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| `/`              | Pull the line, the three steps, doubt means no, Rust, the status, video, people, me                     |
| `/how-it-works/` | The path of one payment, a terminal to try, the three questions of the server, on and off               |
| `/security/`     | "Try to fool it" with four gates, what happens to your face                                             |
| `/inside/`       | Rust and Kotlin, what it is made of, what it needs to run, the journal                                  |
| `/contact/`      | The form on a page of its own; elsewhere it slides in from the right                                    |
| `/privacy/`      | Your data: the form, the camera, the video, what the browser keeps. Linked from the footer and the form |
| 404              | Speaks every enabled language                                                                           |

## Getting started

Requires Node.js 22.12 or newer. Run from this folder.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # the static site in dist/
npm run preview    # serve dist/
npm run check      # types, including the dictionaries
npm test           # unit tests (Vitest)
npm run test:coverage  # the same with coverage: 100% of the logic is required
npm run test:e2e   # end-to-end tests in the installed Chrome (Playwright), on the built site
```

The unit tests cover what needs no browser: the dictionaries of all nine languages (same keys,
same values, no machine typography), formatting, routes, data, the rules of the form, the gallery
and the free room of the form's smiley (`src/lib`). The end-to-end tests open every page in every
language on a computer and a phone and check the theme, the gallery, the gates, the form and the
Rust block. They run under the headers of `public/_headers`, as a host would serve them, with a made-up
camera and without one request to Formspree. `E2E_PORT=4410` moves them to another port.

## What is still a stub, and where to switch it on

Each switch is one file; nothing else changes.

| What                          | File                  | How                                                                                                                                                            |
| ----------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The domain                    | `src/config/site.ts`  | Set `DOMAIN`. Until then the site is `noindex`, with no canonical, hreflang, sitemap, social image or structured data                                          |
| Sending the form              | `src/config/form.ts`  | Set `endpoint` and `mode: "live"`, the service is Formspree: `https://formspree.io/f/<form id>`, already allowed in `public/_headers` and named on `/privacy/` |
| The newest video from YouTube | `src/config/video.ts` | On: the uploads playlist always plays the channel's latest video, with no rebuild. `mode: "clip"` brings back the film fragment                                |
| The channel links             | `src/data/contact.ts` | `LINKS`: YouTube, Telegram, GitHub and LinkedIn, in one place; keep them equal to the bottom of the root README                                                |
| A Telegram chat               | `src/data/contact.ts` | Off. Fill the username and set `mode: "live"`. There is no WhatsApp on purpose: it would show the owner's phone number                                         |
| Photos of the gallery         | `src/assets/gallery/` | Stock photos for now. Put your own under the same numbers, `01.jpg` … `08.jpg`, then the captions                                                              |
| "Read my CV"                  | `src/data/contact.ts` | Set `CV_URL`. Check the file first: the site never shows a phone number                                                                                        |

## Hosting

The build is a folder of static files, `dist/`, and every address starts from the root, so the site
needs a domain or a subdomain of its own (a path like `user.github.io/repo/` breaks it). The camera
works only over HTTPS. `public/_headers` gives a host that reads it (Cloudflare Pages, Netlify) the
cache rules, the security headers and a Content Security Policy, which starts in report-only mode.

The plan is Cloudflare Pages, Direct Upload, on the free plan: no CI, the folder is dragged into the
dashboard.

1. `npm run build` with no domain set: the site is closed to search engines. Upload `dist/` and note
   the address the project gets.
2. On that address, try every language, the 404 page, the camera from a phone, the video and one real
   letter from the form. The browser console must name nothing the policy would block.
3. Write the address into `DOMAIN` in `src/config/site.ts`, build and upload again: search engines,
   the sitemap and the pictures of shared links switch on together.
4. Rename the header in `public/_headers` to `Content-Security-Policy`, and let Formspree accept
   letters from this address only.

`tests/e2e/hosting.spec.ts` checks the folder itself: its limits (1,000 files by drag and drop, 25 MiB
a file), dead links, what must not be public, and that a build is wholly closed or wholly open.

## Languages

The site speaks nine languages, all enabled, in this menu order: English (US) at `/`, then Spanish
(Latin America) `/es/`, Portuguese (Brazil) `/pt/`, French `/fr/`, German `/de/`, Russian `/ru/`,
Chinese (Simplified) `/zh/`, Japanese `/ja/` and Arabic `/ar/`. `src/i18n/locales.ts` lists them;
the menu, the addresses, the sitemap and `hreflang` are built from that list. All text lives in
`src/i18n/dict/<code>.ts`, and components hold none. Each language is written for its readers, not
word for word: see the note at the top of each dictionary.

- Chinese, Japanese and Arabic bring their own font (`@fontsource-variable/noto-sans-sc`, `-jp`,
  `-arabic`), loaded on that language only.
- Arabic is written right to left: the page has `dir="rtl"` and mirrors. Code, sums, handles and
  figures (everything marked `translate="no"`) stay left to right, and so do the photo strip and the
  keypad of the terminal. Numbers keep Western digits (`intl` in the locale).
- Big headings fit their column by their longest unbreakable word (`longest()` in
  `src/i18n/index.ts`); Chinese and Japanese break between characters, so only their Latin words
  count.

To add a language: write its dictionary with every key of the English one, add it to
`src/i18n/locales.ts` and `src/i18n/dictionaries.ts`. A missing string stops the build, which names
it.

## The terminal mode

"Pay with your own smile" turns the visitor's device into a Celeste POS terminal. The camera is read in
the browser only: nothing is recognized, kept or sent, and the page says that it is an imitation.
Without a camera a button answers for the smile. The browser gives the camera only to a page opened
over HTTPS or from `localhost`. The model and its engine (about 18 MB, less when compressed) load
only when somebody opens the mode.

## Where to change things

| What                            | File                                                     |
| ------------------------------- | -------------------------------------------------------- |
| Text                            | `src/i18n/dict/`                                         |
| Figures, their source and date  | `src/data/facts.ts`                                      |
| The privacy page                | `src/views/Privacy.astro`, `privacy` in the dictionaries |
| Emails, links, topics           | `src/data/contact.ts`                                    |
| Colours of both themes and Rust | `src/styles/global.css`                                  |
| Sections of the home page       | `src/components/home/`                                   |
| The other pages                 | `src/views/`                                             |
| Gallery: shapes and captions    | `src/data/gallery.ts`, `gallery` in the dictionaries     |
| The journal                     | `src/data/journal.ts`, `journal` in the dictionaries     |
| The terminal                    | `src/components/terminal/`, `src/scripts/terminal.ts`    |
| Motion                          | `src/scripts/`                                           |
| Social images                   | `tools/og.mjs`, then `public/og/`                        |

## Credits

- Sunset: "Anochecer en Colonia del Sacramento" by Mx. Granger, CC0,
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Anochecer_en_Colonia_del_Sacramento.jpg).
- Fonts: Geologica and JetBrains Mono, SIL Open Font License 1.1 (`src/assets/fonts/*/OFL.txt`).
- Icons: [Lucide](https://lucide.dev), ISC.
- Rust logo: © Rust Foundation, CC BY 4.0, unchanged in shape. Celeste POS is not affiliated with the
  Rust Foundation.
- Face landmarker: MediaPipe by Google, Apache 2.0 (`src/assets/models/face_landmarker.task`).
- Ferris the crab: Karen Rustad Tölva, [public domain](https://rustacean.net).
- Gallery: stock photos by eight photographers, [Unsplash License](https://unsplash.com/license);
  names and pages in `src/assets/gallery/README.md`.
- Photographs of the author, emblem, film and the picture of the flag: from the Celeste POS project.

## Licence

Proprietary, see [LICENSE.md](../LICENSE.md).
