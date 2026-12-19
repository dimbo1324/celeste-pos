/**
 * The gallery on the home page. Each place shows the photo `src/assets/gallery/<number>.<type>`, so
 * changing a photo needs no change in the code; a place without its file is left out.
 * Captions live in the dictionaries (`gallery.items`), by the same numbers.
 */
import type { ImageMetadata } from "astro";

export interface GalleryPlace {
  /** The file name without its type. */
  readonly file: string;
  /** Width to height of the frame. */
  readonly ratio: number;
  /** How the frame hangs, in degrees. */
  readonly tilt: number;
}

const PLACES: readonly GalleryPlace[] = [
  { file: "01", ratio: 4 / 5, tilt: -2.2 },
  { file: "02", ratio: 3 / 2, tilt: 1.4 },
  { file: "03", ratio: 4 / 5, tilt: -1.2 },
  { file: "04", ratio: 3 / 2, tilt: 2 },
  { file: "05", ratio: 4 / 3, tilt: -1.6 },
  { file: "06", ratio: 4 / 5, tilt: 1.8 },
  { file: "07", ratio: 1, tilt: -2 },
  { file: "08", ratio: 4 / 3, tilt: 1.2 },
];

const files = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/gallery/*.{jpg,jpeg,png,webp,avif}",
  { eager: true },
);

/**
 * The places that have a photo, each with the index of its words in `gallery.items` and the photo
 * itself; a place whose file is missing is left out.
 */
export function placesWithPhotos<T>(
  places: readonly GalleryPlace[],
  found: Readonly<Record<string, { default: T }>>,
): (GalleryPlace & { words: number; photo: T })[] {
  return places.flatMap((place, i) => {
    const hit = Object.entries(found).find(([path]) =>
      path.split("/").pop()?.startsWith(`${place.file}.`),
    );
    return hit ? [{ ...place, words: i, photo: hit[1].default }] : [];
  });
}

export const GALLERY = placesWithPhotos(PLACES, files);
