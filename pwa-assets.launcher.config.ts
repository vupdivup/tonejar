import { defineConfig } from "@vite-pwa/assets-generator/config";

// Generates the home-screen icons (PWA 192/512, maskable, apple-touch) from
// public/icon-launcher.svg: the bound page without its frame, because launchers cut icons into
// their own rounded shapes and a square rule inside them clashes. The SVG is full bleed and keeps
// its marks inside the maskable safe zone, so maskable and apple icons need no padding.
const page = { background: "#f4eee1" };

export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    transparent: { sizes: [192, 512] },
    maskable: { sizes: [512], padding: 0, resizeOptions: page },
    apple: { sizes: [180], padding: 0, resizeOptions: page },
  },
  images: ["public/icon-launcher.svg"],
});
