# Studio

The code that draws, animates and scores everything {{name}} shows, one folder per thing, each with a
README: what it makes, what it runs on, how to run it.

> To fill in: a table of the tools, once there are any.

## House rules

- The file you start (`make_*.py`, `__main__.py`) holds an entry point and nothing else; the work is in the
  package next to it.
- Paths live in one module per package, `paths.py`. Every script writes outside the repository: films,
  sound and working files never enter git.
- Every sound, font, model or tool from outside is named with its licence, and the licence allows
  commercial use.
