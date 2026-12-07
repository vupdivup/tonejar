import "./style.css";
import { KEY_OPTIONS, MODES, modeById, type Chip, type Option, type Prompt } from "./modes";
import { ShuffleBag } from "./random";
import {
  COUNT_OPTIONS, DEFAULT_SETTINGS, loadSettings, saveSettings, type ModeId, type Settings,
} from "./settings";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const els = {
  tabs: $<HTMLElement>("tabs"),
  card: $<HTMLElement>("card"),
  upcoming: $<HTMLElement>("upcoming"),
  next: $<HTMLButtonElement>("next"),
  perRow: $<HTMLElement>("per-row"),
  wake: $<HTMLButtonElement>("wake"),
  openSettings: $<HTMLButtonElement>("open-settings"),
  dialog: $<HTMLDialogElement>("settings"),
  settingsBody: $<HTMLElement>("settings-body"),
};

const settings: Settings = loadSettings();
let bag = new ShuffleBag([]);
let poolSignature = "";
/** The row being practised now, and the row after it (shown faded). */
let current: Prompt[] = [];
let upcoming: Prompt[] = [];
let revealed = false;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const rowLength = () => settings.counts[settings.mode] ?? 1;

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

/** Starts fresh: new current row and new upcoming row. */
function restart(): void {
  current = drawRow();
  upcoming = drawRow();
  revealed = false;
  render();
}

/** The faded row moves up; a new one is drawn behind it. */
function advance(): void {
  current = upcoming.length ? upcoming : drawRow();
  upcoming = drawRow();
  revealed = false;
  render();
}

function reveal(): void {
  if (!current.length || revealed) return;
  revealed = true;
  render();
}

// ---- Rendering ----

function renderTabs(): void {
  els.tabs.innerHTML = MODES.map(
    (m, i) =>
      `<button type="button" class="tab" data-mode="${m.id}" aria-pressed="${m.id === settings.mode}"
        title="${esc(m.label)} (${i + 1})">${esc(m.label)}</button>`,
  ).join("");
}

function renderPerRow(): void {
  els.perRow.innerHTML = COUNT_OPTIONS.map(
    (n) =>
      `<button type="button" data-count="${n}" aria-pressed="${n === rowLength()}"
        aria-label="${n} per row">${n}</button>`,
  ).join("");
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

function tile(p: Prompt, showAnswer: boolean): string {
  // --chars lets the title scale to fit its tile (see .tile .title in CSS).
  return `
    <article class="tile" style="--chars:${Math.max(p.title.length, 5)}">
      <p class="title">${esc(p.title)}</p>
      ${p.subtitle ? `<p class="subtitle">${esc(p.subtitle)}</p>` : ""}
      ${p.sequence ? chipList(p.sequence, "chips sequence") : ""}
      ${showAnswer && p.reveal.length
        ? `<dl class="answer">${p.reveal
            .map((r) => `<div class="answer-row"><dt>${esc(r.label)}</dt><dd>${chipList(r.chips, "chips small")}</dd></div>`)
            .join("")}</dl>`
        : ""}
    </article>`;
}

function row(prompts: Prompt[], showAnswers: boolean): string {
  const multi = prompts.length > 1 ? " multi" : "";
  return `<div class="row${multi}" style="--n:${prompts.length}">${prompts.map((p) => tile(p, showAnswers)).join("")}</div>`;
}

function render(): void {
  if (!current.length) {
    els.card.innerHTML = `
      <p class="kind">Nothing to draw</p>
      <p class="empty">Your filters leave no options for ${esc(modeById(settings.mode).label.toLowerCase())}.
        Turn some back on in <button type="button" class="link" data-action="settings">Settings</button>.</p>`;
    els.upcoming.innerHTML = "";
    return;
  }

  const showAnswers = revealed || settings.alwaysShowAnswers;
  const hasAnswers = current.some((p) => p.reveal.length);
  els.card.innerHTML = `
    <p class="kind">${esc(current[0].kind)}</p>
    ${row(current, showAnswers)}
    ${hasAnswers && !showAnswers
      ? `<button type="button" class="reveal" data-action="reveal">Show ${current.length > 1 ? "answers" : "answer"}</button>`
      : ""}`;

  els.upcoming.innerHTML = upcoming.length
    ? `<p class="kind">Up next</p>${row(upcoming, false)}`
    : "";
}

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
      <label class="switch">
        <input type="checkbox" data-flag="alwaysShowAnswers" ${settings.alwaysShowAnswers ? "checked" : ""} />
        <span>Always show answers</span>
      </label>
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
  restart();
}

/** Changes how many items a row has, and redraws so the change shows at once. */
function setRowLength(n: number): void {
  if (!COUNT_OPTIONS.includes(n) || n === rowLength()) return;
  settings.counts[settings.mode] = n;
  saveSettings(settings);
  renderPerRow();
  restart();
}

function stepRowLength(direction: 1 | -1): void {
  const i = COUNT_OPTIONS.indexOf(rowLength());
  const next = COUNT_OPTIONS[Math.min(Math.max(i + direction, 0), COUNT_OPTIONS.length - 1)];
  if (next !== undefined) setRowLength(next);
}

function onSettingsChanged(): void {
  saveSettings(settings);
  renderPoolSize();
  // Keep the row being practised; redraw what's coming so it follows the new settings.
  if (!current.length) restart();
  else {
    upcoming = drawRow();
    render();
  }
}

els.tabs.addEventListener("click", (e) => {
  const tab = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-mode]");
  if (tab) setMode(tab.dataset.mode as ModeId);
});

els.next.addEventListener("click", advance);

els.perRow.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-count]");
  if (button) setRowLength(Number(button.dataset.count));
});

els.card.addEventListener("click", (e) => {
  const action = (e.target as HTMLElement).closest<HTMLElement>("[data-action]")?.dataset.action;
  if (action === "settings") openSettings();
  else reveal(); // tapping anywhere on the card shows the answers
});

function openSettings(): void {
  renderSettings();
  els.dialog.showModal();
}
els.openSettings.addEventListener("click", openSettings);

// Click on the backdrop closes the dialog.
els.dialog.addEventListener("click", (e) => {
  if (e.target === els.dialog) els.dialog.close();
});

els.settingsBody.addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  if (input.name === "sixPref") {
    settings.sixPref = input.value as Settings["sixPref"];
  } else if (input.dataset.flag === "alwaysShowAnswers") {
    settings.alwaysShowAnswers = input.checked;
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
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    reveal();
  } else if (e.key === "+" || e.key === "=") {
    stepRowLength(1);
  } else if (e.key === "-" || e.key === "_") {
    stepRowLength(-1);
  } else if (/^[1-9]$/.test(e.key) && MODES[Number(e.key) - 1]) {
    setMode(MODES[Number(e.key) - 1].id);
  }
});

// ---- Screen wake lock (keeps the screen on while practising) ----

let wakeLock: WakeLockSentinel | null = null;
let wantWake = false;

function renderWake(): void {
  const on = wakeLock !== null;
  els.wake.setAttribute("aria-pressed", String(on));
  els.wake.textContent = on ? "Screen stays on" : "Keep screen on";
}

async function acquireWake(): Promise<void> {
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
      renderWake();
    });
  } catch {
    wantWake = false;
  }
  renderWake();
}

if ("wakeLock" in navigator) {
  els.wake.hidden = false;
  els.wake.addEventListener("click", async () => {
    wantWake = !wantWake;
    if (wantWake) await acquireWake();
    else await wakeLock?.release();
  });
  // The browser drops the lock when the tab is hidden; take it back on return.
  document.addEventListener("visibilitychange", () => {
    if (wantWake && !wakeLock && document.visibilityState === "visible") void acquireWake();
  });
}

// ---- Start ----

renderTabs();
renderPerRow();
restart();
