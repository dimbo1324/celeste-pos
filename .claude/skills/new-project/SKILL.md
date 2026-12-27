---
name: new-project
description: Use when the owner starts another project that should have the same setup as this one - a public showcase and a private product repository side by side, a website, YouTube, Telegram and LinkedIn, and assistants that already know the rules. Also when somebody asks how the setup is carried over.
---

# Another project with the same setup

The kit is this repository itself. `new_project.py` takes the rules, skills and channel profiles that are in
use here, puts the names of the new project in place of ours, cuts out what belongs to us alone (the text
between `<!-- own: … -->` and `<!-- /own -->`) and makes two folders side by side. So the kit never falls
behind: a rule improved here is in the next project.

1. Ask the owner for the passport in one message. Every value except `name` and `slug` may be empty; a
   channel or a website without an address is left out.

   | Key                               | Meaning                                                                    |
   | --------------------------------- | -------------------------------------------------------------------------- |
   | `name`, `short`                   | The full name and the one word people will use                             |
   | `slug`                            | The folder and the repository; the private one adds `-dev`                 |
   | `line`                            | The slogan                                                                 |
   | `owner`, `first_name`             | Who stands behind it                                                       |
   | `github`                          | The account or the organization                                            |
   | `site`                            | The address of the website, without `https://`                             |
   | `telegram`, `youtube`, `linkedin` | The handles, without `@`                                                   |
   | `tag`                             | The tag of every post, without `#`                                         |
   | `words`                           | Words that only this project uses: the next kit warns if one slips through  |

2. Write it to a JSON file outside the repository, in the form of `passport.json` here, and run:

   ```bash
   python .claude/skills/new-project/new_project.py <passport of the new project>
   ```

   Both folders appear next to this one (`--into` names another place). Nothing is overwritten. A channel that
   this project does not have itself, such as Telegram, comes without a profile: start it from
   `channels/template.md`.
3. The script ends with the list of places marked "To fill in". Go through them with the owner: what the
   product is, what may be said about it, the licence, the look.
4. Show the owner both folders. After a yes: first commit in each, then the two repositories on GitHub, the
   showcase public, the product private.
5. The website comes when there is something to show. Start from `website/` here: its stack, tests, switches
   in `src/config/` and the languages are ready; the pages, the dictionaries and the pictures are written anew.
6. Tools of `studio/` are copied one at a time, when the new project needs one: sound and voices
   (`film/csound/`, `film/cvoice/`), the banner, the cover of a film.

## Keeping the kit alive

- A rule that fits any project is written without our names. What is ours alone goes between the `own` marks,
  and the mark says what the next project should write there.
- `passport.json` holds the names the script looks for. When one of them changes here, change it there.
- After a change in the rules, run the script into a temporary folder: it stops if one of our names is left.
