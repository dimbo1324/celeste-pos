# {{name}}: rules of the product repository

The one rule file of this repository, for AI assistants and for people. `CLAUDE.md` and `GEMINI.md` only
point here. An explicit instruction of the owner in the conversation overrides anything below.

This is the **private** repository of {{name}}: the source code of the product and nothing else. All that is
seen and heard (films, pictures, the website, posts, the brand) lives in the public showcase
`../{{slug}}`, which always lies next to this folder.

Reports to the owner are in Russian. Code, comments, commit messages and documents are in English.

## What belongs here

One test decides: **would the product stop building or running without this file?** If not, it does not
belong here.

| A file                                                         | Lives in                                         |
| -------------------------------------------------------------- | ------------------------------------------------ |
| Source code, tests, migrations, contracts, deployment          | Here                                             |
| A picture, icon, font or sound that the code reads             | Here, next to the code that reads it             |
| Any other picture, film, sound, model, presentation            | `../{{slug}}`: `brand/`, `studio/`, `channels/`  |
| Heavy results: builds, films, archives                         | GitHub Releases of the showcase, YouTube         |
| Customers' documents and brands                                | Outside both repositories                        |

## Where the truth is

The showcase reads these files and never guesses, so they are kept true.

| Question                              | File                              |
| ------------------------------------- | --------------------------------- |
| What is built right now               | `docs/architecture/overview.md`   |
| What must never break                 | `docs/architecture/invariants.md` |
| How security works                    | `docs/architecture/security.md`   |
| What is done, what comes next         | `internal/docs/ROADMAP.md`        |
| What the owner decided                | `internal/docs/open-questions.md` |
| Words that must never become public   | `internal/public-denylist.txt`    |

## How work goes here

1. Before a task: `git status -sb`, `git log -10 --date=iso-strict`, the roadmap, the overview.
2. Change only what the task needs. Something else is wrong? Write it down, do not mix it in.
3. Code comes with tests. A test is never weakened to make a build green.
4. Run what checks the code you touched before you commit. Say plainly what was not checked.
5. Small commits: `type: what and why` (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`).
6. Push when the owner asks. Never rewrite published history, never force-push.
7. Finished a step: update the roadmap and the overview in the same commit.

## Always

- No secrets in git: passwords, keys, tokens, `.env`. A key that reached git is replaced, not deleted.
- Errors are handled, never swallowed. A doubtful result is a failure, not a success.
- A new dependency needs a reason and a licence that allows commercial use.
- No path of somebody's computer in the code: the project runs on any machine with the documented tools.
- Names say what things are; a comment explains why, never what.
