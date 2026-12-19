# Celeste POS showcase: rules for AI assistants

The one rule file of this repository. Claude Code, Codex, Gemini, Copilot and the others all read it;
`CLAUDE.md` and `GEMINI.md` only point here. An explicit instruction of the owner in the conversation
overrides anything below.

This is the **public** shop window of Celeste POS: the README, the website, the brand, the code of the
films and music, the downloads page. The product itself lives in a private repository. Everything
committed here can be read by anyone, forever.

Reports to the owner are in Russian. Everything in the repository is in English; the only other
languages are the dictionaries of the website.

## How work goes here

- Commit straight to `main`. No branches, no pull requests, no CI, no gates, no task checklists.
- Small commits: `type: what and why` (`feat`, `fix`, `docs`, `chore`, `refactor`).
- Push when the owner asks: a push publishes.
- Never rewrite published history, never force-push.
- Two habits replace the checks: look at your own diff, and run the skill `publish-check` before a
  commit that adds or copies anything.
- `website/` is the exception. It is a real project with tests: follow `website/AGENTS.md`.

## Where the truth is: `../celeste-pos-dev`

The private repository lies next to this one on the owner's computer. Before you write or change any
statement about the product, read it there, never from memory and never from this repository's own
older text.

| Question                                   | File in `../celeste-pos-dev`                         |
| ------------------------------------------ | ---------------------------------------------------- |
| What is built right now                    | `docs/architecture/overview.md`                      |
| What is done, what comes next              | `internal/docs/ROADMAP.md`                           |
| What the owner decided                     | `internal/docs/open-questions.md` (D-88: this split) |
| What must never break                      | `docs/architecture/invariants.md`                    |
| How security works                         | `docs/architecture/security.md`                      |
| How recent all this is                     | `git -C ../celeste-pos-dev log -5 --date=iso-strict` |

- It is **read-only** from here: a change to the product is a separate task in that repository.
- Never open its secrets: `.env*`, `out/`, `dist/`, keys and certificates.
- Take facts, not text: say it again in plain public English.
- If the folder is missing, say so and leave the statement as it is. Do not guess.
- The skill `refresh-from-dev` goes through every public statement in one pass.

## What never enters this repository

- Source code of the product, its contracts, migrations, configuration or internal documents.
- Keys, certificates, passwords, tokens, server addresses, terminal identifiers, logs.
- Names, logos, screens or documents of customers and partners.
- Faces, voices and personal data of real people. The author's own photos on the website are the
  exception, at the owner's word.
- Material without a known licence. Name the source and the licence of anything from outside in
  `LICENSE.md` or next to it.

If the owner asks for something from this list, say what it would reveal and wait for a clear yes.

## Say only what is true

Celeste POS is a working prototype with a bank simulator, and the text says so. No accuracy figures,
no certification, no "works in a bank", no real money. A figure has a source and a date. What is not
done yet is never shown as done.

## Where things live

| Folder       | What belongs there                                                                  |
| ------------ | ----------------------------------------------------------------------------------- |
| `README.md`  | The face of the project. Channel addresses are set once, at the very bottom          |
| `assets/`    | Pictures of the main README, nothing else                                           |
| `brand/`     | The emblem, the mascot, fonts, icons: finished files                                |
| `studio/`    | Code that makes films, sound, 3D and the emblem; one folder per thing, each with a README |
| `website/`   | The site, a project of its own                                                      |
| `downloads/` | One page. Builds go to GitHub Releases, never into git                              |

## Keeping it tidy

- A new file goes into an existing folder. A new root folder needs a reason and a line in the README
  table and in the table above.
- One thing, one place: no copies, no `old`, `new`, `v2` or `final` in names, no empty folders. Git
  keeps the history.
- Names are in English, lower case, with hyphens. Python packages use underscores.
- Finished brand files are made by `studio/`: change the code, run it, commit both.
- Videos, sound, 3D working files and archives never enter git. A picture stays under 5 MB.
- What nobody uses is deleted. After moving or deleting a file, fix every link to it.
- The same fact can stand in the README and on the website: change both in one commit. The channel
  addresses are at the bottom of `README.md` and in `LINKS` of `website/src/data/contact.ts`.
- Markdown is short: a first sentence that says what this is, then tables and lists.

## The assistants' own files

`AGENTS.md` is the only place with rules. Skills are written in `.claude/skills/`; `.codex/skills/`
holds pointers to them. Changing a rule means changing it here, once. Loosening "What never enters this
repository" needs the owner's clear yes.
