import "./style.css";
import { icon, MODE_ICONS } from "./icons";
import {
  filterCount, filterLocked, filterState, KEY_OPTIONS, MODES, modeById, toggleFilter,
  type Chip, type Option, type Prompt,
} from "./modes";
import { ShuffleBag } from "./random";
import {
  COUNT_OPTIONS, DEFAULT_SETTINGS, loadSettings, saveSettings, type ModeId, type Settings,
} from "./settings";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const els = {
  tabs: $<HTMLElement>("tabs"),
  card: $<HTMLElement>("card"),
  filterBar: $<HTMLElement>("filter-bar"),
  filters: $<HTMLElement>("filters"),
  next: $<HTMLButtonElement>("next"),
  perRow: $<HTMLElement>("per-row"),
  openSettings: $<HTMLButtonElement>("open-settings"),
  dialog: $<HTMLDialogElement>("settings"),
  settingsBody: $<HTMLElement>("settings-body"),
};

// Static icons in the page shell; their controls keep text labels for screen readers.
els.openSettings.insertAdjacentHTML("afterbegin", icon("gearSix"));
const perRowLabel = $<HTMLElement>("per-row-label");
perRowLabel.insertAdjacentHTML("afterbegin", icon("rows"));
$<HTMLElement>("filters-label").insertAdjacentHTML("afterbegin", icon("funnelSimple"));
els.next.insertAdjacentHTML("beforeend", icon("arrowRight"));

const settings: Settings = loadSettings();
let bag = new ShuffleBag([]);
let poolSignature = "";
/** The row being practised now. */
let current: Prompt[] = [];
/** Set when the settings dialog changes the pool; the row is redrawn when it closes. */
let dirty = false;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The count picker's value for the current mode. */
const count = () => settings.counts[settings.mode] ?? 1;
const countOptions = () => COUNT_OPTIONS[settings.mode];
/** Prompts per row: the count, unless the mode spends it on notes within one prompt. */
const rowLength = () => (modeById(settings.mode).countsNotes ? 1 : count());

// ---- Drawing ----

/** Rebuilds the shuffle bag if the set of possible prompts changed. */
function syncPool(): void {
  const mode = modeById(settings.mode);
  const pool = mode.pool(settings);
  const signature = `${mode.id}:${pool.join(",")}`;
  if (signature === poolSignature) return;
  poolSignature = signature;
  bag = new ShuffleBag(pool);
}

/** Draws one row, with no item repeated inside the row when the pool allows it. */
function drawRow(): Prompt[] {
  syncPool();
  const mode = modeById(settings.mode);
  const used = new Set<string>();
  const row: Prompt[] = [];
  for (let i = 0; i < rowLength(); i++) {
    const id = bag.next(used);
    if (id === undefined) break;
    used.add(id);
    row.push(mode.render(id, settings));
  }
  return row;
}

/** Draws a new row. */
function advance(): void {
  current = drawRow();
  render();
}

// ---- Rendering ----

function renderTabs(): void {
  els.tabs.innerHTML = MODES.map(
    (m, i) =>
      `<button type="button" class="tab" data-mode="${m.id}" aria-pressed="${m.id === settings.mode}"
        title="${esc(m.label)} (${i + 1})">${icon(MODE_ICONS[m.id])}<span class="tab-label">${esc(m.label)}</span></button>`,
  ).join("");
}

function renderPerRow(): void {
  const unit = modeById(settings.mode).countsNotes ? "Notes" : "Per row";
  perRowLabel.title = unit;
  perRowLabel.querySelector(".visually-hidden")!.textContent = unit;
  els.perRow.innerHTML = countOptions().map(
    (n) =>
      `<button type="button" data-count="${n}" aria-pressed="${n === count()}"
        aria-label="${n} ${unit.toLowerCase()}">${n}</button>`,
  ).join("");
}

/** The mode's high-level filters, as toggle buttons under the prompt. */
function renderFilters(): void {
  const mode = modeById(settings.mode);
  els.filterBar.hidden = !mode.filters.length;
  els.filters.innerHTML = mode.filters
    .map((f, i) => {
      const state = filterState(settings, f);
      const pressed = state === "on" ? "true" : state === "off" ? "false" : "mixed";
      const locked = filterLocked(settings, mode, f);
      const box = icon(state === "on" ? "checkSquare" : state === "off" ? "square" : "minusSquare");
      const part = state === "mixed"
        ? `<span class="part" aria-hidden="true">${filterCount(settings, f)}/${f.values.length}</span>`
        : "";
      return `<button type="button" class="filter" data-filter="${i}" aria-pressed="${pressed}"
        ${locked ? `aria-disabled="true" title="At least one must stay on"` : ""}>${box}<span>${esc(f.label)}</span>${part}</button>`;
    })
    .join("");
  fitFilters();
}

/** Puts the filters two by two when one line can't hold them. Measured with every count
    showing, the widest the row gets, so tapping a filter never changes the layout. */
function fitFilters(): void {
  const { filters } = modeById(settings.mode);
  const counts = [...els.filters.children].flatMap((button, i) => {
    const total = filters[i].values.length;
    if (total < 2 || button.querySelector(".part")) return [];
    const part = document.createElement("span");
    part.className = "part";
    part.textContent = `${total}/${total}`;
    button.append(part);
    return [part];
  });
  els.filters.classList.remove("stacked");
  const right = (el: HTMLElement) => el.getBoundingClientRect().right;
  const overflows = right(els.filters) > right(els.filterBar.parentElement!) + 0.5;
  for (const part of counts) part.remove();
  els.filters.classList.toggle("stacked", overflows);
}

function chipList(chips: Chip[], className: string): string {
  const grid = chips.length === 12 ? " bars" : ""; // 12-bar blues reads best as 3 rows of 4
  return `<ol class="${className}${grid}">${chips
    .map((c) => {
      const octave = c.octave ? ` data-octave="${c.octave}"` : "";
      const label = c.octave ? ` aria-label="${esc(c.text)} (${c.octave < 0 ? "low" : "high"})"` : "";
      return `<li class="chip"${octave}${label}>${esc(c.text)}</li>`;
    })
    .join("")}</ol>`;
}

function tile(p: Prompt): string {
  // --chars lets the title scale to fit its tile (see .tile .title in CSS).
  const longestLine = Math.max(...p.title.split("\n").map((line) => line.length));
  return `
    <article class="tile" style="--chars:${Math.max(longestLine, 5)}">
      <p class="title">${esc(p.title)}</p>
      ${p.subtitle ? `<p class="subtitle">${esc(p.subtitle)}</p>` : ""}
      ${p.sequence ? chipList(p.sequence, "chips sequence") : ""}
    </article>`;
}

function row(prompts: Prompt[]): string {
  const multi = prompts.length > 1 ? " multi" : "";
  return `<div class="row${multi}" style="--n:${prompts.length}">${prompts.map(tile).join("")}</div>`;
}

function render(): void {
  if (!current.length) {
    els.card.innerHTML = `
      <p class="kind">Nothing to draw</p>
      <p class="empty">Your filters leave no options for ${esc(modeById(settings.mode).label.toLowerCase())}.
        Turn some back on in <button type="button" class="link" data-action="settings">Settings</button>.</p>`;
    return;
  }

  els.card.innerHTML = `
    <p class="kind">${esc(current[0].kind)}</p>
    ${row(current)}`;
  fitRow();
}

/** Portrait tablets stack the prompts two to a row (see .row in CSS), which suits a tall
    screen. On a squarer one the stacked rows can push the page past the screen: then the
    row goes back across, as in landscape, so the practice screen never scrolls for it. */
function fitRow(): void {
  const r = els.card.querySelector<HTMLElement>(".row");
  if (!r) return;
  r.classList.remove("across");
  const root = document.documentElement;
  if (root.scrollHeight > root.clientHeight) r.classList.add("across");
}

let fitPending = false;
window.addEventListener("resize", () => {
  if (fitPending) return;
  fitPending = true;
  requestAnimationFrame(() => {
    fitPending = false;
    fitFilters(); // first: it changes the height left for the row
    fitRow();
  });
});
// Text is measured in the web fonts: check again once they have loaded.
void document.fonts.ready.then(() => {
  fitFilters();
  fitRow();
});

function toggleGroup<V extends string | number>(setting: keyof Settings, label: string, options: Option<V>[]): string {
  const selected = settings[setting] as unknown as V[];
  return `
    <fieldset class="group">
      <legend>${esc(label)}</legend>
      <div class="toggles">${options
        .map(
          (o) => `<label class="toggle">
            <input type="checkbox" data-setting="${setting}" value="${o.value}" ${selected.includes(o.value) ? "checked" : ""} />
            <span>${esc(o.label)}</span></label>`,
        )
        .join("")}</div>
    </fieldset>`;
}

function radioGroup<V extends string | number>(name: string, label: string, options: Option<V>[], selected: V): string {
  return `
    <fieldset class="group">
      <legend>${esc(label)}</legend>
      <div class="toggles">${options
        .map(
          (o) => `<label class="toggle"><input type="radio" name="${name}" value="${o.value}"
            ${o.value === selected ? "checked" : ""} /><span>${esc(o.label)}</span></label>`,
        )
        .join("")}</div>
    </fieldset>`;
}

function renderSettings(): void {
  const mode = modeById(settings.mode);
  const prefs: Option<Settings["sixPref"]>[] = [
    { value: "either", label: "Either" },
    { value: "sharp", label: "♯ (F♯, D♯m)" },
    { value: "flat", label: "♭ (G♭, E♭m)" },
  ];
  els.settingsBody.innerHTML = `
    <section>
      <h3>All modes</h3>
      ${toggleGroup("keys", "Keys / roots in rotation", KEY_OPTIONS)}
      <div class="row-actions">
        <button type="button" class="ghost small" data-action="all-keys">All</button>
        <button type="button" class="ghost small" data-action="no-keys">None</button>
      </div>
      ${radioGroup("sixPref", "Six-accidental keys spelled as", prefs, settings.sixPref)}
    </section>
    <section>
      <h3>${esc(mode.label)}</h3>
      ${mode.groups.map((g) => toggleGroup(g.setting, g.label, g.options)).join("")}
      <p id="pool-size" class="pool-size"></p>
    </section>`;
  renderPoolSize();
}

function renderPoolSize(): void {
  const el = document.getElementById("pool-size");
  if (!el) return;
  const n = modeById(settings.mode).pool(settings).length;
  el.textContent = n === 0 ? "Nothing selected: no prompts can be drawn." : `${n} possible prompts in rotation.`;
}

// ---- Events ----

function setMode(id: ModeId): void {
  if (settings.mode === id) return;
  settings.mode = id;
  saveSettings(settings);
  renderTabs();
  renderPerRow();
  renderFilters();
  advance();
}

/** Changes the count (row length, or solfege notes), and redraws so the change shows at once. */
function setCount(n: number): void {
  if (!countOptions().includes(n) || n === count()) return;
  settings.counts[settings.mode] = n;
  saveSettings(settings);
  renderPerRow();
  advance();
}

function stepCount(direction: 1 | -1): void {
  const options = countOptions();
  const i = options.indexOf(count());
  const next = options[Math.min(Math.max(i + direction, 0), options.length - 1)];
  if (next !== undefined) setCount(next);
}

function onSettingsChanged(): void {
  saveSettings(settings);
  renderPoolSize();
  renderFilters();
  dirty = true;
}

/** A filter tap redraws the row at once, so the change shows where the player is looking. */
function onFilterTapped(index: number): void {
  const mode = modeById(settings.mode);
  const filter = mode.filters[index];
  if (!filter || filterLocked(settings, mode, filter)) return;
  Object.assign(settings, toggleFilter(settings, filter));
  saveSettings(settings);
  renderFilters();
  advance();
}

els.tabs.addEventListener("click", (e) => {
  const tab = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-mode]");
  if (tab) setMode(tab.dataset.mode as ModeId);
});

els.next.addEventListener("click", advance);

els.perRow.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-count]");
  if (button) setCount(Number(button.dataset.count));
});

els.filters.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
  if (button) onFilterTapped(Number(button.dataset.filter));
});

els.card.addEventListener("click", (e) => {
  const action = (e.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
  if (action === "settings") openSettings();
});

function openSettings(): void {
  renderSettings();
  els.dialog.showModal();
}
els.openSettings.addEventListener("click", openSettings);

// Changes made in the dialog take effect when it closes, with a fresh row.
els.dialog.addEventListener("close", () => {
  if (!dirty) return;
  dirty = false;
  advance();
});

// Click on the backdrop closes the dialog.
els.dialog.addEventListener("click", (e) => {
  if (e.target === els.dialog) els.dialog.close();
});

els.settingsBody.addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  if (input.name === "sixPref") {
    settings.sixPref = input.value as Settings["sixPref"];
  } else if (input.dataset.setting) {
    const key = input.dataset.setting as keyof Settings;
    const numeric = typeof (DEFAULT_SETTINGS[key] as unknown[])[0] === "number";
    // Re-read every checkbox of the group so the stored order follows the options' order.
    const values = [...els.settingsBody.querySelectorAll<HTMLInputElement>(`input[data-setting="${key}"]:checked`)].map(
      (i) => (numeric ? Number(i.value) : i.value),
    );
    (settings as unknown as Record<string, unknown>)[key] = values;
  }
  onSettingsChanged();
});

els.settingsBody.addEventListener("click", (e) => {
  const action = (e.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
  if (action !== "all-keys" && action !== "no-keys") return;
  settings.keys = action === "all-keys" ? KEY_OPTIONS.map((o) => o.value) : [];
  renderSettings();
  onSettingsChanged();
});

document.addEventListener("keydown", (e) => {
  if (els.dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement;
  const onControl = target.matches("button, input, select, textarea");
  if ((e.key === " " || e.key === "Enter") && !onControl) {
    e.preventDefault();
    advance();
  } else if (e.key === "ArrowRight") {
    advance();
  } else if (e.key === "+" || e.key === "=") {
    stepCount(1);
  } else if (e.key === "-" || e.key === "_") {
    stepCount(-1);
  } else if (/^[1-9]$/.test(e.key) && MODES[Number(e.key) - 1]) {
    setMode(MODES[Number(e.key) - 1].id);
  }
});

// ---- Screen wake lock (keeps the screen on while practising) ----

// Always on: the app is read at the piano, hands busy, so the screen must not sleep.

let wakeLock: WakeLockSentinel | null = null;

async function acquireWake(): Promise<void> {
  if (wakeLock || document.visibilityState !== "visible") return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch {
    // Not allowed yet (some browsers want a user gesture); retried on the next tap.
  }
}

if ("wakeLock" in navigator) {
  void acquireWake();
  // The browser drops the lock when the tab is hidden; take it back on return.
  document.addEventListener("visibilitychange", () => void acquireWake());
  // Fallback for browsers that only grant the lock after a user gesture.
  document.addEventListener("pointerdown", () => void acquireWake());
  document.addEventListener("keydown", () => void acquireWake());
}

// ---- Start ----

renderTabs();
renderPerRow();
renderFilters();
advance();
