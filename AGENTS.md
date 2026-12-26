# Celeste POS showcase: rules for AI assistants and for people

The one rule file of this repository. Claude Code, Codex, Gemini, Copilot and the others all read it;
`CLAUDE.md` and `GEMINI.md` only point here. A developer or a designer who joins starts here too. An
explicit instruction of the owner in the conversation overrides anything below.

This is the **public** shop window of Celeste POS and the main working folder of the project. The product
itself lives in a private repository next to it. Everything committed here can be read by anyone, forever.

Reports to the owner are in Russian. Everything in the repository is in English; the only other
languages are the dictionaries of the website and the tags of the Telegram channel.

## The ecosystem

The project is wider than this folder. An assistant knows every part of it, helps with any of them when
asked, and reminds the owner about none.

| Part          | What it is for                                                                                      | Where                                     | What an assistant does                                        |
| ------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------- |
| **Showcase**  | All that is seen and heard, and the code that makes it: films, animation, 3D, music, brand          | This repository, public                   | Works here by default                                         |
| **Product**   | Source code and nothing else: the applications, the server, deployment, automated tests             | `../celeste-pos-dev-main_2`, private      | Reads facts there; changes it only when the owner asks        |
| **Website**   | The business card of the project                                                                    | `website/`, https://celeste-pos.pages.dev | Updates it when asked, about once in two or three months      |
| **Telegram**  | Short stories for Russian-speaking readers, now and then                                            | `channels/telegram/`                      | Writes a post and draws its picture when asked                |
| **YouTube**   | Films; heavy video lives there, everything else links to it                                         | `channels/youtube/`                       | Makes films, covers, titles, descriptions, subtitles          |
| **LinkedIn**  | The personal professional profile of the author                                                     | `channels/linkedin/`                      | Helps with posts, pictures, texts for recruiters and investors |
| **Downloads** | Ready-made builds: APK, installers, container images                                                | GitHub Releases, `downloads/`             | Prepares a release when asked                                 |

`channels/README.md` holds the rules of every channel and the steps to add one. A new repository lies next
to these two in the same parent folder and gets a line in this table and in "What goes where".

## Where you are

This folder is the main working folder of every session, on every computer. The repositories always lie
side by side, whatever the parent folder is called:

```text
<any folder>/
  celeste-pos/               this repository, the main working folder
  celeste-pos-dev-main_2/    the product, private
```

<!-- own: why the folder of the product has its name -->
The folder of the product ends in `-main_2` because the product lives on the branch `main_2` of the repository
`celeste-pos-dev`. A folder `../celeste-pos-dev`, where there is one, holds the older version: take no facts there.
<!-- /own -->

- Write `../celeste-pos-dev-main_2`, never an absolute path of somebody's computer.
- Claude Code may start a session in a copy of this repository under `.claude/worktrees/`, where `../` is
  another place. `sh .claude/hooks/where-am-i.sh` names the real folders; in Claude Code it runs by itself
  at the start of every session. Commit in the copy, then `git push origin HEAD:main`.
- If the private folder is missing, say so and leave every statement about the product as it is. Do not
  guess.

## What goes where

One test decides: **would the product stop building or running without this file?** If yes, it belongs to
the product. If no, it belongs here, or nowhere in git.

| A file                                                                             | Lives in                                                   |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Source code, contracts, migrations, configuration, internal documents              | `celeste-pos-dev`                                          |
| A picture, icon, font or animation that the code of the product reads              | `celeste-pos-dev`, in `design/`                            |
| A picture, icon, emblem, model or font that the product does not read              | Here: `brand/`, `channels/`, `assets/`                     |
| Code that makes films, music, sound, 3D, pictures                                  | Here: `studio/`                                            |
| Films, sound, 3D working files, archives, builds                                   | Never in git: YouTube, GitHub Releases, the owner's archive |
| Brands, documents and presentations of customers                                   | Never here: the owner's private archive                    |
| A draft of a post                                                                  | Never in git: in the conversation, until it is published   |

## How work goes here

- Commit straight to `main`. No branches, no pull requests, no CI, no gates, no task checklists.
- Small commits: `type: what and why` (`feat`, `fix`, `docs`, `chore`, `refactor`).
- Push when the owner asks: a push publishes, and it rebuilds the website.
- Never rewrite published history, never force-push.
- Two habits replace the checks: look at your own diff, and run the skill `publish-check` before a
  commit that adds or copies anything.
- `website/` is the exception. It is a real project with tests: follow `website/AGENTS.md`.

## Where the truth is: `../celeste-pos-dev-main_2`

Before you write or change any statement about the product, read it there, never from memory and never
from this repository's own older text.

| Question                      | File in `../celeste-pos-dev-main_2`                         |
| ----------------------------- | ----------------------------------------------------------- |
| What is built right now       | `docs/architecture/overview.md`                             |
| What is done, what comes next | `internal/docs/ROADMAP.md`                                  |
| What the owner decided        | `internal/docs/open-questions.md`                           |
| What must never break         | `docs/architecture/invariants.md`                           |
| How security works            | `docs/architecture/security.md`                             |
| How recent all this is        | `git -C ../celeste-pos-dev-main_2 log -5 --date=iso-strict` |

- It is read from here, not changed: work on the product is a task of its own in that repository, under its
  own rules, unless the owner says otherwise.
- Never open its secrets: `.env*`, `out/`, `dist/`, keys and certificates.
- Take facts, not text: say it again in plain public English.
- The skill `refresh-from-dev` goes through every public statement in one pass.

## What never enters this repository

- Source code of the product, its contracts, migrations, configuration or internal documents.
- Keys, certificates, passwords, tokens, server addresses, device identifiers, logs.
- Names, logos, screens or documents of customers and partners.
- Faces, voices and personal data of real people. The author's own photos on the website are the
  exception, at the owner's word.
- Material without a known licence. Name the source and the licence of anything from outside in
  `LICENSE.md` or next to it.

If the owner asks for something from this list, say what it would reveal and wait for a clear yes.

## Say only what is true

<!-- own: what the product is today, what may be said about it and what may not, and how its makers are named -->
Celeste POS is a working prototype with a bank simulator, and the text says so. No accuracy figures,
no certification, no "works in a bank", no real money. It is built by a small team; Dmitrii Prikhodko is
its chief architect and the author of the idea.
<!-- /own -->

A figure has a source and a date. What is not done yet is never shown as done.
The README and the website stay true for months without an edit (the owner, 2026-12-26): no figure that
grows with the project, such as lines of code, tests or services, and no "as of" dates. Say what a thing
is for instead of how much of it there is.

## Where things live

| Folder       | What belongs there                                                                  |
| ------------ | ----------------------------------------------------------------------------------- |
| `README.md`  | The face of the project. Channel addresses are set once, at the very bottom          |
| `assets/`    | Pictures of the main README, nothing else                                           |
| `brand/`     | The emblem, the mascot, fonts, icons: finished files                                |
| `channels/`  | One folder per channel: its rules, its pictures in use, what was published           |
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

| Skill              | When                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| `publish-check`    | Before a commit that adds or copies files, and before every push                         |
| `refresh-from-dev` | When the public text may have fallen behind the product                                  |
| `channel-post`     | A text or a picture for Telegram, LinkedIn or YouTube                                    |
| `make-media`       | A film, an animation, a picture, 3D, music or a voice                                    |
| `new-project`      | Another project with the same setup: two repositories, a website, channels, assistants   |

These files are written to be carried over: whatever belongs to this project alone stands between
`<!-- own: … -->` and `<!-- /own -->`, the rest fits any project. Keep it so when you add a rule.
