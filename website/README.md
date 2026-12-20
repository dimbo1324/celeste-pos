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
| `/contact/`      | The form on a page of its own; elsewhere it slides in from the right, on a phone from below             |
| `/pay/`          | The terminal itself on the whole screen, without the menu: for a QR code, a link, an icon on a phone    |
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
same values, no machine typography), formatting, routes, data, the rules of the form, the gallery,
the free room of the form's smiley and the way it runs (`src/lib`). The end-to-end tests open every
page in every language on a computer and a phone and check the theme, the gallery, the gates, the form
and the Rust block; `steps.spec.ts` and `phone.spec.ts` check what only a phone has. They run under the
headers of `public/_headers`, as a host would serve them, with a made-up camera and without one request
to Formspree. `pay.spec.ts` switches a server off and opens the terminal without it. `E2E_PORT=4410`
moves them to another port.

## Switches: what is on, and what is still a stub

Each switch is one file; nothing else changes.

| What                          | File                  | How                                                                                                                                                                    |
| ----------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The domain                    | `src/config/site.ts`  | Set by `PUBLIC_SITE_URL` in Cloudflare, see Hosting. A build without it is `noindex`, with no canonical, sitemap or social image                                       |
| Sending the form              | `src/config/form.ts`  | On, through Formspree: 50 letters a month on the free plan. `mode: "stub"` turns it off. Another service must be allowed in `public/_headers` and named on `/privacy/` |
| The newest video from YouTube | `src/config/video.ts` | On: the uploads playlist always plays the channel's latest video, with no rebuild. `mode: "clip"` brings back the film fragment                                        |
| The channel links             | `src/data/contact.ts` | `LINKS`: YouTube, Telegram, GitHub and LinkedIn, in one place; keep them equal to the bottom of the root README                                                        |
| Counting visits               | `src/config/stats.ts` | Off. Cloudflare Web Analytics, without cookies: write its `token` there and allow its two addresses in `public/_headers`; a unit test keeps the two together           |
| A Telegram chat               | `src/data/contact.ts` | On. `mode: "off"` hides it. There is no WhatsApp on purpose: it would show the owner's phone number                                                                    |
| Photos of the gallery         | `src/assets/gallery/` | Our own. To change one, put a photo under the same number, `01.jpg` … `09.jpg`, then the captions                                                                      |
| "Read my CV"                  | `src/data/contact.ts` | Set `CV_URL`. Check the file first: the site never shows a phone number                                                                                                |

## Hosting

The site is live at **https://celeste-pos.pages.dev**, on Cloudflare Pages, free plan, since 2026-12-19.
Cloudflare builds it from this repository: **a push to `main` publishes the site** a few minutes later.
It runs no tests, so run them here before the push. A build that fails leaves the last good version up;
an older version comes back from the project's "Deployments" list.

| Setting in Cloudflare | Value                                                                   |
| --------------------- | ----------------------------------------------------------------------- |
| Root directory        | `website`                                                               |
| Build command, output | `npm run build`, `dist`                                                 |
| `NODE_VERSION`        | `24`                                                                    |
| `PUBLIC_SITE_URL`     | The address of the site. Without it a build is closed to search engines |

With a domain of our own: add it under "Custom domains", change `PUBLIC_SITE_URL`, build again, and let
Formspree accept letters from it. Every address starts from the root, so the site needs a domain or a
subdomain of its own; the camera works only over HTTPS. `public/_headers` holds the cache rules, the
security headers and the Content Security Policy: a new outside service must be added there.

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
only when somebody opens the mode, and not in advance for a visitor who saves traffic.

It is one component, `TerminalMode.astro`, in two places: a window over the home page and "How it
works", and the page `/pay/`. The buttons that open the window are links to that page.

| Part                       | What it does                                                                                                                                                | Where                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| The receipt                | A picture with the line of the smile that has just paid, never a face: to share or to save                                                                  | `src/scripts/receipt.ts`, `src/lib/smile-line.ts`         |
| The QR code                | Leads another phone to `/pay/` in the same language: beside the words on a computer, behind a button on a phone. Drawn in the browser, without a package    | `src/lib/qr.ts`, `src/scripts/way.ts`                     |
| An icon on the home screen | A manifest for every language opens `/pay/`; the button comes only with the browser's own offer. Links to the rest of the site go on opening in the browser | `src/pages/[...lang]/site.webmanifest.ts`                 |
| Without a network          | `/pay/`, and no other page, registers a worker. Once the camera's engine is here it keeps a copy of the page; a new version of the site replaces it         | `public/sw.js`, `src/scripts/keep.ts`, `src/lib/built.ts` |

The drawn terminal of `/how-it-works/` needs no camera. On a narrow screen it stands right under its
heading with only the step that is due; its two buttons come out under it when it is time to smile, and
the page leads the visitor to them and then up to the receipt (`lead` in `src/scripts/terminal.ts`).

## The form and its smiley

The smiley sits in the form (`src/scripts/mate.ts`): it has a word for every answer, goes flat when the
writing stops and finds room for itself where it covers nothing (`src/lib/room.ts`).

| When                                                        | What it does                                                                                                     | Where                                           |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| The cursor leaves the form, the window or goes to the cross | Jumps out of the form, runs after the cursor over the whole page, looks at it and begs; gives up after 7 seconds | `src/scripts/mate-loose.ts`, `src/lib/chase.ts` |
| The cursor goes into a list of saved names or addresses     | Nothing: the browser says that the pointer is gone, but it was lost in the middle of the page, not at its edge   | `src/lib/leaving.ts`                            |
| The browser fills several fields at once                    | One glad word for all of them                                                                                    | `src/scripts/form.ts`                           |
| A finger pulls the sheet down, on a phone                   | Holds on to its edge; the sheet comes back when it is let go early, and closes when it is pulled on              | `src/scripts/pull.ts`                           |

## What a phone has of its own

The same idea, texts and colours, but the scenes are made for one hand and a narrow screen. The phone
layout ends at 48rem; some scenes keep it up to 64rem, the way of a payment up to 72rem, the menu up to
75rem. **The same query stands in the styles and in the script of a scene, so change both.** With less
motion asked for, everything stands still and is seen at once.

| What                        | On a phone                                                                                                       | Where                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| The menu                    | Leaves on the way down, comes back with the first move up                                                        | `src/scripts/header.ts`                      |
| The first screen            | After the smile, a button to do the same with one's own                                                          | `src/scripts/hero.ts`                        |
| The coin                    | Rolls along the line to the side the phone is tilted to                                                          | `src/lib/roll.ts`, `hero.ts`                 |
| A tap in the hand           | One for yes, two for no, a short one for a key                                                                   | `src/scripts/buzz.ts`                        |
| The bar of the browser      | Takes the colour of the page right under it                                                                      | `src/scripts/bar.ts`, `src/lib/tint.ts`      |
| Short notes                 | Hang on one line; a finger moves the row (`.stops`)                                                              | `src/styles/global.css`                      |
| "Look. Smile. Paid."        | The words take turns over one line that bends as the page goes by                                                | `src/scripts/walk.ts`, `src/lib/wire.ts`     |
| "Who I'd like to meet"      | The cards lie down one on another                                                                                | `src/scripts/stack.ts`                       |
| The way of a payment        | The coin rolls down the line with the page                                                                       | `src/scripts/how.ts`                         |
| "Try to fool it"            | One big gate at a time; the answer and the buttons stay on the same screen                                       | `src/scripts/security.ts`, `src/lib/tour.ts` |
| "What happens to your face" | One picture: a snapshot breaks into numbers, the numbers fold into an ID                                         | `FaceMorph.astro`, `src/scripts/morph.ts`    |
| The form                    | One question at a time, the optional fields behind a button, the smiley and the coin on the edge of the keyboard | `src/scripts/steps.ts`                       |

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
| The page of the terminal        | `src/views/Pay.astro`                                    |
| The form and its smiley         | `src/components/form/`, `src/scripts/form.ts`, `mate.ts` |
| Motion                          | `src/scripts/`                                           |
| Social images                   | `tools/og.mjs`, then `public/og/`                        |
| The icon a phone cuts to shape  | `tools/icon.mjs`, then `public/brand/`                   |

## Credits

- Sunset: "Anochecer en Colonia del Sacramento" by Mx. Granger, CC0,
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Anochecer_en_Colonia_del_Sacramento.jpg).
- Fonts: Geologica and JetBrains Mono, SIL Open Font License 1.1 (`src/assets/fonts/*/OFL.txt`).
- Icons: [Lucide](https://lucide.dev), ISC.
- Rust logo: © Rust Foundation, CC BY 4.0, unchanged in shape. Celeste POS is not affiliated with the
  Rust Foundation.
- Face landmarker: MediaPipe by Google, Apache 2.0 (`src/assets/models/face_landmarker.task`).
- Ferris the crab: Karen Rustad Tölva, [public domain](https://rustacean.net).
- The clip on the way to Russian (`public/media/russian.*`) is not our own work; it stands here at the
  owner's word.
- Gallery: the author's own photographs, see `src/assets/gallery/README.md`.
- Photographs of the author, emblem, film and the picture of the flag: from the Celeste POS project.

## Licence

Proprietary, see [LICENSE.md](../LICENSE.md).
