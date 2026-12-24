#!/bin/sh
# Names the folders of the project: the main working folder and the private repository beside it.
# Claude Code runs it at the start of a session (.claude/settings.json), anybody can run it by hand.
# It only reads. The private repository has the name of this one plus "-dev-main_2".
common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
here=$(git rev-parse --path-format=absolute --show-toplevel)
main=$(dirname "$common")
private="$main-dev-main_2"

state() { echo "branch $(git -C "$1" branch --show-current), last commit $(git -C "$1" log -1 --format=%cs)"; }

echo "Main working folder: $main ($(state "$main"))"
if [ -e "$private/.git" ]; then
  echo "Private repository with the product: $private ($(state "$private"))"
else
  echo "Private repository with the product: not found at $private. Leave statements about the product as they are and say so."
fi
if [ "$here" != "$main" ]; then
  echo "This session works in a copy of the main folder: $here"
  echo "Commit here, publish with: git push origin HEAD:main"
fi
