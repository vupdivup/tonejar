// Phosphor icons, Light weight (MIT, https://phosphoricons.com). Vite inlines each SVG
// into the bundle at build time, so they work offline and only these few are shipped.
import arrowRight from "@phosphor-icons/core/assets/light/arrow-right-light.svg?raw";
import checkSquare from "@phosphor-icons/core/assets/light/check-square-light.svg?raw";
import funnelSimple from "@phosphor-icons/core/assets/light/funnel-simple-light.svg?raw";
import gearSix from "@phosphor-icons/core/assets/light/gear-six-light.svg?raw";
import microphone from "@phosphor-icons/core/assets/light/microphone-light.svg?raw";
import minusSquare from "@phosphor-icons/core/assets/light/minus-square-light.svg?raw";
import musicNotes from "@phosphor-icons/core/assets/light/music-notes-light.svg?raw";
import path from "@phosphor-icons/core/assets/light/path-light.svg?raw";
import pianoKeys from "@phosphor-icons/core/assets/light/piano-keys-light.svg?raw";
import rows from "@phosphor-icons/core/assets/light/rows-light.svg?raw";
import square from "@phosphor-icons/core/assets/light/square-light.svg?raw";
import stairs from "@phosphor-icons/core/assets/light/stairs-light.svg?raw";
import type { ModeId } from "./settings";

const SVGS = {
  arrowRight, checkSquare, funnelSimple, gearSix, microphone, minusSquare, musicNotes, path, pianoKeys, rows, square, stairs,
};

export type IconName = keyof typeof SVGS;

/** Inline SVG markup for an icon. It is decorative: give its control a text label. */
export function icon(name: IconName): string {
  return SVGS[name].replace("<svg ", '<svg class="icon" aria-hidden="true" focusable="false" ');
}

export const MODE_ICONS: Record<ModeId, IconName> = {
  keys: "pianoKeys",
  scales: "stairs",
  chords: "musicNotes",
  progressions: "path",
  solfege: "microphone",
};
