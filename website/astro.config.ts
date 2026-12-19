import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { fontFamilies } from "./src/config/fonts.ts";

export default defineConfig({
  // The site's address lives in src/config/site.ts; without it the site builds as noindex.
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  // Inline elements rely on the whitespace between them; compression would glue words.
  compressHTML: false,
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  devToolbar: { enabled: false },
  fonts: fontFamilies(),
  image: { responsiveStyles: false },
  vite: { plugins: [tailwindcss()] },
});
