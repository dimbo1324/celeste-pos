---
name: refresh-from-dev
description: Use when the public text may have fallen behind the product, when the owner asks to update the showcase, or before a release or a post - compares every public statement with the private repository next door and fixes what is stale.
---

# Refresh the showcase from the product

1. `git -C ../celeste-pos-dev-main_2 status -sb` and `git -C ../celeste-pos-dev-main_2 log -15 --date=iso-strict`:
   what changed since this repository last spoke about the product
   (`git log -1 --date=iso-strict -- README.md website/src/data`).
2. Read `docs/architecture/overview.md`, the summary table of `internal/docs/ROADMAP.md` and the newest
   decisions in `internal/docs/open-questions.md` there. Read only; never `.env*`, `out/`, `dist/` or
   keys.
3. Compare with the statements here:
   - `README.md`: the status note and every section that says what the product does, how it is built, what
     each language is for and the short answers;
   - `website/src/data/facts.ts`: the few figures that do not grow, each with its source and date. Add
     none that does (lines of code, tests, services): `AGENTS.md`, "Say only what is true";
   - `website/src/data/journal.ts` and the dictionaries, when a fact in them changed;
   - the pictures in `assets/`: name the ones that no longer match;
   - the published films in `channels/youtube/README.md`: a film cannot be corrected, so name to the owner
     every sentence in it that is no longer true.
4. Change only what is stale, in the README and on the website together. In the website follow
   `website/AGENTS.md`; a changed sentence changes in all nine languages.
5. Run `publish-check`, commit to `main`, and tell the owner in Russian what was stale, what it says
   now and what you could not confirm.
