---
name: make-media
description: Use for any work on films, animation, GIFs, pictures, icons, 3D, music, sound or voice - making something new, changing what exists, or bringing finished material from a designer or another tool into the project.
---

# Films, pictures, music

1. Read `studio/README.md` and the README of the tool you need: what it makes, what it runs on, where its
   working files are. A tool that does the job is changed, not written again.
2. Working files live outside git, in the folders named by the variables of `studio/README.md`. Ask the
   owner where they are now if a folder is missing: working files are sometimes packed into archives.
3. Agree on the idea before the long work: a sketch, one frame, ten seconds. A complicated part (a model,
   a scheme, a theme of the score) gets its own step and its own look by the owner.
4. Make it, then look at it yourself: every chapter by its contact sheet, every picture at the size at which
   it will be seen, every sound to the end.
5. Put the result where it belongs:
   - a finished picture that is in use: `brand/` or `channels/<channel>/`, under 5 MB;
   - the code that makes it: `studio/<thing>/` with a README, paths in `paths.py`;
   - a film: YouTube, published by the owner; its line goes to `channels/youtube/README.md`;
   - everything heavy: the working folder and the owner's archive, never git.
6. A library, sound, font, model or voice from outside: its licence must allow commercial use. Name it, its
   version and its licence in the README of the tool, and in `LICENSE.md` if the file itself is here.
7. Run `publish-check` and tell the owner in Russian what was made, with the full path of each file.

## The house style

- Every element means something; nothing is there only to decorate.
<!-- own: the one visual idea that runs through everything -->
- One idea runs through everything: a flat line means no, a line bent into a smile means yes.
<!-- /own -->
- Text in a frame is large, stands still long enough to be read twice, and has no dashes.
- Nothing lies on top of anything else; a connection in a scheme is long enough to see what moves along it.
- Motion is smooth: no flicker, no bands in a gradient (dither, a little grain), soft transitions.
- Music is serious and belongs to a film, not to a game. Sound follows the picture to the frame. Loudness
  for YouTube: −14 LUFS, true peak at most −1 dBTP.
- What a film says about the product is as strict as the README: `AGENTS.md`, "Say only what is true".

## People

A face or a voice of a real person is biometric data. It is used only with that person's written consent,
stays on the owner's computer, and enters neither git nor an archive that is sent anywhere. Never clone a
voice without such a consent.
