# YouTube

[youtube.com/@celeste-pos](https://www.youtube.com/@celeste-pos), the home of everything that moves. A
film lives here and nowhere else: the repository, the website and Telegram carry its link.

| Question              | Answer                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Who watches it        | People who meet the product for the first time, and engineers who want to see how it is made    |
| Language              | English, with subtitles                                                                         |
| What goes there       | Films about what is built. Later: how the work goes, how the stack was chosen, technical reviews, half-promotional films |
| What never goes there | Vlogs, streams, faces of people who did not agree in writing                                    |
| How often             | When a film is ready                                                                            |

The newest film appears on the website by itself: its player shows the latest upload of the channel.

## How a film goes out

- **Title**: what the viewer will understand, up to 100 characters.
- **Description**: two sentences for those who read nothing else, what is in the film, an honest line
  about where the project stands, the chapters (the first one at `0:00`), sources of the figures, and
  "AI-generated voices" when the voices are synthetic. Up to 5,000 bytes.
- **Tags**: up to 500 characters in all.
- **Subtitles**: the `.srt` file that the code of the film writes.
- **Cover**: [`../../studio/thumbnail/`](../../studio/thumbnail/) draws it, 1280 × 720.

The code of the films, their music and voices is in [`../../studio/film/`](../../studio/film/).

## Sizes and limits

Checked in December 2026.

- Banner: 2560 × 1440, up to 6 MB. Only the middle of it is seen on a phone: keep the text inside the
  central 1540 × 420.
- Avatar: a square of 800 × 800 or more; YouTube shows it as a circle.

<!-- own: the pictures in use and the films that are out -->
## Files

| File                                                       | Where it stands                        |
| ---------------------------------------------------------- | -------------------------------------- |
| [`avatar.png`](avatar.png), [`avatar.svg`](avatar.svg)     | The avatar of the channel              |
| [`banner.png`](banner.png)                                 | The banner of the channel              |
| [`cover-pay-with-a-smile.png`](cover-pay-with-a-smile.png) | The cover of the first film            |

## Published

| Date       | Film                                                        | Length | Link                                                             |
| ---------- | ----------------------------------------------------------- | ------ | ---------------------------------------------------------------- |
| 2026-12-19 | Pay with Your Face and a Smile: How Celeste Pay Works       | 6:21   | [rZYQWTLAwzA](https://www.youtube.com/watch?v=rZYQWTLAwzA)        |
<!-- /own -->
