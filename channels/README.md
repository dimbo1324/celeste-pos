# Channels

Where Celeste POS speaks, to whom, and how a post looks there. One folder for each channel, with its
rules and the pictures in use.

| Channel                      | Readers                                    | Language       | What goes there                                              | Address                                                          |
| ---------------------------- | ------------------------------------------ | -------------- | ------------------------------------------------------------ | ---------------------------------------------------------------- |
| [`telegram/`](telegram/)     | Russian-speaking people, not only from IT  | Russian        | Short stories about the project, each with a picture         | [t.me/celeste_pos](https://t.me/celeste_pos)                     |
| [`youtube/`](youtube/)       | Everybody who is curious about the product | English        | Films: what is built, how it works, what it is made with     | [youtube.com/@celeste-pos](https://www.youtube.com/@celeste-pos) |
| [`linkedin/`](linkedin/)     | Employers, recruiters, investors, partners | English        | The personal professional profile of the project's author     | [linkedin.com/in/dimbo1324](https://www.linkedin.com/in/dimbo1324/) |
| [`../website/`](../website/) | Partners, investors, employers             | All of its menu | The business card of the project                             | [celeste-pos.pages.dev](https://celeste-pos.pages.dev)           |
| [`../README.md`](../README.md) | Developers and designers                 | English        | This repository                                              | [github.com/dimbo1324/celeste-pos](https://github.com/dimbo1324/celeste-pos) |

## Common rules

- **The owner publishes.** An assistant or a designer prepares the text and the picture. There is no
  schedule: nobody reminds the owner that it is time for a post.
- **Drafts stay out of git.** This repository is public: a committed draft is a published one.
- **Heavy things live in one place.** A film is on YouTube, a build in
  [GitHub Releases](../downloads/); every other channel carries the link.
- **One story, told anew in each channel.** Telegram gets a short tale, LinkedIn the professional side of
  it, YouTube the picture. The same text is never pasted twice.
- **Only what is true.** The rules of [`AGENTS.md`](../AGENTS.md) hold for every post: a figure has a
  source and a date, a prototype is called a prototype, no customer is named.
- **One look.** Emblem, colours and fonts come from [`../brand/`](../brand/). The code that draws a
  picture goes to [`../studio/`](../studio/).

## Adding a channel

1. Make a folder named after it and copy [`template.md`](template.md) there as `README.md`. Answer its
   questions.
2. Add a line to the table above and to "The ecosystem" in [`AGENTS.md`](../AGENTS.md).
3. Add the address at the bottom of the main [`README.md`](../README.md) and in `LINKS` of
   `website/src/data/contact.ts`.
4. Put the avatar and the cover next to its `README.md`.

A channel that is closed loses its folder and its three lines. Git remembers it.
