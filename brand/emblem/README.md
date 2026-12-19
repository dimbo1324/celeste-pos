# Celeste emblem: a capybara in a face-scan frame

A calm blue capybara in profile inside the four corners of a face scanner: the frame says "we
recognise you", the capybara says "relaxed and friendly". Clean vectors, made by code.

Overview of everything in one picture: `catalogue.png`.

## Themes

- **main**: white tile, full-colour capybara and blue frame, as in the reference. For light places
  and the default app icon.
- **blue**: blue gradient tile, white capybara with a light-blue body. For colourful places and
  social avatars.
- **dark**: dark navy tile, brighter capybara and frame. For dark interfaces.

## Folders

- `svg/`: the sources, every shape a plain outline (no fonts, no strokes, no external links).
  - `celeste-icon-<theme>.svg`: rounded-square app icon, from 48 px; `-small.svg` for 16-32 px (bolder
    frame, eye and nose, wider gaps, so the drawing survives at small sizes).
  - `celeste-circle-<theme>.svg` and `-small.svg`: round icons.
  - `celeste-avatar-<theme>.svg`: square without transparent corners, for services that crop a circle.
  - `celeste-mark-<name>.svg`: the emblem without a tile on a transparent background: `color` (light
    backgrounds), `color-on-dark` (dark backgrounds), `blue` (one-colour gradient), `white`, `black`
    (one colour; eye, nose and ear are cut out, for print and engraving).
  - `celeste-logo-horizontal-<variant>.svg`, `celeste-logo-stacked-<variant>.svg`: the emblem with the
    word "Celeste" (Inter Display SemiBold, letters converted to outlines): `color`, `on-dark`, `white`,
    `black`.
- `png/<theme>/`: app icons 16, 24, 32, 48, 64, 128, 180 (iPhone), 192 (Android), 256, 512, 1024 px.
- `png/circle/<theme>/`: round icons, the same sizes.
- `png/avatar/`: for services that crop a circle themselves: 640
  and 1024 px. Upload `celeste-avatar-blue-1024.png` or `celeste-avatar-main-1024.png`.
- `png/mark/`: the emblem without a tile, 64, 256, 512, 1024 px.
- `png/logo/`: logos 128, 256, 512 px high.
- `ico/`: Windows and website icons (`celeste-<theme>.ico` square, `celeste-circle-<theme>.ico` round),
  each file holds 16, 24, 32, 48, 64, 128, 256.
- `geometry.json`: the exact outline of every part (in a 1254 x 1254 space), the
  scale of each layout and every colour.

## Colours

| Part           | main (light)                      | dark                  |
| -------------- | --------------------------------- | --------------------- |
| Tile           | `#FFFFFF` → `#EAF2FF`             | `#141C5C` → `#05071F` |
| Frame          | `#16B8FF` → `#0A62F0`             | `#5FD3FF` → `#1D7BFF` |
| Head           | `#74D0FF` → `#3A8EF8` → `#1450E0` | the same              |
| Body           | `#0B1360` → `#1A3DB4` → `#2F93FD` | `#1B2CA6` → `#4FA6FF` |
| Eye, nose      | `#0B1258`                         | `#070C44`             |
| Word "Celeste" | `#0B1258`                         | `#FFFFFF`             |

The **blue** theme: tile `#22A6FF` → `#1A2B9C`, white head, ears and frame, body `#CFE1FF`, eye and
nose `#12238A`.

## How to rebuild

The scripts are in [`../../studio/emblem/`](../../studio/emblem/).
