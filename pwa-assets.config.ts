import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

// Generates the PNG icons (favicon, PWA 64/192/512, maskable, apple-touch) from public/icon.svg.
// Run with `npm run icons` after changing the SVG; the output is committed.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: "#1d1b17" } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: "#1d1b17" } },
  },
  images: ["public/icon.svg"],
});
