---
name: channel-post
description: Use when the owner asks for a text or a picture for a public channel - a Telegram post, a LinkedIn post or profile text, a message for a recruiter or an investor, a title, description or cover for YouTube. Also when a new channel joins the project.
---

# A text or a picture for a channel

1. Read `channels/README.md`, then the `README.md` of the channel asked for: its readers, language, tone,
   limits and what was already published there. Two channels asked for means two different texts.
2. Find the story. It comes from the owner's words, from what was built
   (`git -C ../celeste-pos-dev-main_2 log -15 --date=iso-strict`, `internal/docs/ROADMAP.md` there) or from what the
   last post promised. One idea for one post.
3. Check every figure and every statement about the product where `AGENTS.md` says the truth is. What
   cannot be confirmed is left out, and the owner is told.
4. Write in the language of the channel, as a person would say it aloud. Keep the limits of the channel:
   count the characters, tags and links included.
5. A picture comes from `brand/` and from code in `studio/`. Look at it at the size of a phone before you
   show it. Text on it is short and can be read there.
6. Give the owner the finished text, ready to copy, and the full path of the picture. The draft stays out
   of git: this repository is public.
7. The owner publishes. After that, add a line to "Published" in the README of the channel: date, what it
   was about, link.

Never: names of customers, server addresses, a phone number, promises with a date, facts about the owner
that the owner did not give, a reminder that it is time to post.

## A new channel

Follow "Adding a channel" in `channels/README.md`. Ask the owner only what the template asks and the
channel itself does not show.
