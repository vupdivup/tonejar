import { defineConfig } from "@vite-pwa/assets-generator/config";

// Generates the browser-tab icons (favicon.ico, PWA 64) from public/icon.svg: the same frameless
// page as the home-screen icons, with the marks scaled up to stay legible at 16px. The home-screen icons come from
// public/icon-launcher.svg via pwa-assets.launcher.config.ts. Run both with `npm run icons` after
// changing either SVG; the output is committed.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    transparent: { sizes: [64], favicons: [[48, "favicon.ico"]] },
    maskable: { sizes: [] },
    apple: { sizes: [] },
  },
  images: ["public/icon.svg"],
});
