---
name: publish-check
description: Use before a commit that adds, copies or moves files here and before every push - a one-minute look for anything that must not become public.
---

# Is this safe to publish?

1. `git add -A`, then `git status --short` and `git diff --cached --stat`: every file is meant to be
   there, nothing generated, no file over 5 MB.
2. Look for private words. Their lists are private too, so they live next door, one in each folder of
   the product:

   ```bash
   for list in ../celeste-pos-dev/internal/public-denylist.txt \
     ../celeste-pos-dev-main_2/internal/public-denylist.txt; do
     git grep --cached -niE -f "$list"
   done
   ```

   No output is the good answer. If a list is missing, say so and read the diff with extra care.
3. Look at every new picture yourself: no customer logos, no real faces, no addresses, no keys on a
   screen, no place of shooting in the file. No draft of a post that is not out yet.
4. Anything copied from the private repository: is it a finished public material, not source code, a
   contract, a configuration or an internal document?
5. Anything from outside: its licence allows publishing it and is named.
6. Links: files that moved or went are no longer linked.

Found something? Take it out before the commit. If it was already pushed, tell the owner at once:
deleting a file does not unpublish it, and a key must be replaced.
