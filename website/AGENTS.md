# Celeste POS website: rules for AI assistants

This folder is a real project, not a page of the showcase: it has types, tests and a build. The rules
of the [root `AGENTS.md`](../AGENTS.md) hold here too (public repository, `main` only, facts from
`../celeste-pos-dev-main_2`); this file adds what the site needs.

The showcase site of Celeste POS (face payment for Android POS terminals). One idea runs through it: a flat line
means no, a curved line means yes. The product's source code is private and is not in this
repository.

- Code, names, comments and commit messages are in English.
- Site copy is in ten languages, all enabled: en-US at `/`, then es-419, pt-BR, fr, de, ru, zh-Hans,
  ja, ar and hi under their prefixes. All text lives in `src/i18n/dict/<code>.ts`; components hold no
  strings. An enabled language with gaps fails the build and names the missing strings. Arabic is
  right to left, with LTR islands for anything marked `translate="no"`. Every language reads as if a
  native speaker wrote it.
- Stack: Astro 7 static, strict TypeScript, Tailwind CSS v4, Lucide, plain TypeScript for motion.
  No backend, no UI framework. Fonts are self-hosted.
- **Objectivity.** Show only what exists and has been checked. Payments go through a bank simulator;
  no accuracy figures, no certification, no "works in a bank". Every figure keeps its source and date
  in `src/data/facts.ts`. Never a phone number.
- **Nothing that ages.** The site stays true for months without an edit: no lines of code, no counts of
  tests or services, no "as of" dates. Say what a thing is for, not how much of it there is.
- One file per switch: domain `src/config/site.ts`, form `src/config/form.ts`, video
  `src/config/video.ts`, links and chats `src/data/contact.ts`.
- The smile sign is a bare line that bends and gets two dots, never an emoji face.
- Continuous blur, wide shadows and off-screen animation cost frames on a mid-range phone, so
  `(hover: none)` gets lighter versions.
- Tests: `npm test` (the logic, coverage stays at 100% with `npm run test:coverage`) and
  `npm run test:e2e` (the built site in Chrome, on a computer and a phone). Logic that needs no DOM
  goes to `src/lib` with a unit test.
- Check a change in a real browser at 320, 390, 1440 and 2560 px, both themes, every language.

## Before a commit that touches `website/`

No CI does it for you, and a push to `main` publishes the site (Cloudflare Pages builds it), so run it
here, from `website/`:

```bash
npm run fmt && npm run check && npm run test:coverage && npm run build
```

Add `npm run test:e2e` when the change is visible on a page. A failing command is fixed, not skipped.
A new package needs a reason, and `package-lock.json` is committed with it.
