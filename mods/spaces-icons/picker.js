// The Change icon dialog: this mod opened as an overlay, props { mode: "icon", space }.
// "Change icon…" in a space's right-click menu (menus.js) opens it. Every choice shows
// in the sidebar at once; Save keeps it, Cancel or Escape puts back what was there.

import { div, svg, image } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, SliderState, Slider, SliderTrack, SliderIndicator, SliderThumb } from "gpui-base";
import { spaces, panes, props, openOverlay, closeOverlay, theme, shared, setShared } from "herdr";
import { listCandidates, materialize, chooseFile, useFile } from "./icons.js";

const MOD = "spaces-icons";
// What people picked, by space id: false for the letter, a path (on the space's machine) for a file.
export const CHOICE = "spaces-icons.choice";
const MAX_SHOWN = 12;
// The tile behind an icon, by space id: "none", a #hex, or a palette name. Default white.
export const TILE = "spaces-icons.tile";
// Herdr's strong avatar colors (as in sheet-side's spaces.js), then the extra tile choices.
const MARK = { ansi6: "#1b8a7e", ansi3: "#c8653a", ansi4: "#3f74d9", ansi5: "#7461e0", ansi2: "#2f8f55", ansi1: "#c24f84" };
const TILES = ["none", "#ffffff", "#1f2329", ...Object.keys(MARK)];
const LETTERS = Object.keys(MARK);

function hex(c, t) {
  return c.startsWith("#") ? c : (MARK[c] ?? t[c] ?? "#ffffff");
}

// The tile color to draw behind a space's icon, or null for none.
export function tileOf(id, t) {
  const c = (shared(TILE) ?? {})[id] ?? "#ffffff";
  return c === "none" ? null : hex(c, t);
}

function setIn(key, id, value) {
  setShared(key, { ...(shared(key) ?? {}), [id]: value });
}

export function choiceOf(id) {
  return (shared(CHOICE) ?? {})[id];
}

function setChoice(id, value) {
  const all = { ...(shared(CHOICE) ?? {}) };
  if (value === undefined) delete all[id];
  else all[id] = value;
  setShared(CHOICE, all);
}

export function openIconDialog(space) {
  openOverlay({ mod: MOD, kind: "dialog", width: 500, height: 560, props: { mode: "icon", space } });
}

// Where a space is now: its first terminal's live folder, else where it was made.
function place(s) {
  const tabs = new Set((s.tabs ?? []).map((t) => t.id));
  return panes().find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder;
}

// --- Colors: #rrggbb <-> hue (0-360), saturation and lightness (0-100). ---
function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[0, 8, 4].map((n) => Math.round(f(n) * 255).toString(16).padStart(2, "0")).join("")}`;
}
function hexToHsl(c) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}
const isHex = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);

export function initOverlay(v, cx) {
  const p = props() ?? {};
  v.mode = p.mode;
  v.spaceId = p.space;
  v.found = null;
  v.root = null;
  v.waiting = false;
  v.file = null; // { path, rel }: a file from Choose file…
  v.custom = false; // the color picker is open
  v.handle = cx.focus_handle();
  v.handle.focus();
  // What the space had when the dialog opened, for Cancel (undefined: not set).
  v.orig = {
    choice: choiceOf(v.spaceId),
    tile: (shared(TILE) ?? {})[v.spaceId],
    letter: (shared("space.colors") ?? {})[v.spaceId],
  };
  // What the dialog shows now; apply() writes it to the sidebar.
  v.draft = {
    choice: choiceOf(v.spaceId),
    tile: (shared(TILE) ?? {})[v.spaceId] ?? "#ffffff",
    letter: (shared("space.colors") ?? {})[v.spaceId] ?? "ansi6",
  };
  v.hue = SliderState.new({ min: 0, max: 360, value: 0 });
  v.sat = SliderState.new({ min: 0, max: 100, value: 70 });
  v.lit = SliderState.new({ min: 0, max: 100, value: 50 });
  v.hex = InputState.new({ placeholder: "#rrggbb" });
  const fromSliders = (_value, cx) => {
    if (v.syncing) return;
    const c = hslToHex(v.hue.value(), v.sat.value(), v.lit.value());
    setColor(v, c);
    v.syncing = true;
    v.hex.set_value(c);
    v.syncing = false;
    applySoon(v);
    cx.notify();
  };
  for (const s of [v.hue, v.sat, v.lit]) {
    s.on("change", fromSliders);
    s.on("release", () => apply(v));
  }
  v.hex.on("change", (_e, cx) => {
    if (v.syncing) return;
    const text = v.hex.value().trim();
    const c = (text.startsWith("#") ? text : `#${text}`).toLowerCase();
    if (!isHex(c)) return;
    setColor(v, c);
    syncSliders(v, c);
    apply(v);
    cx.notify();
  });
  v.hex.on("submit", () => save(v));
  const s = spaces().find((x) => x.id === v.spaceId);
  if (!s) return;
  const folder = place(s);
  const chosen = v.draft.choice;
  if (typeof chosen === "string" && chosen) {
    cx.spawn(async (cx) => {
      const rel = await useFile(s.machine ?? null, chosen).catch(() => null);
      if (rel) { v.file = { path: chosen, rel }; cx.notify(); }
    });
  }
  cx.spawn(async (cx) => {
    try {
      const { root, list } = await listCandidates(folder, s.machine ?? null);
      v.root = root;
      v.found = [];
      v.more = Math.max(0, list.length - MAX_SHOWN);
      for (const c of list.slice(0, MAX_SHOWN)) {
        const rel = await materialize(s.machine ?? null, c.path, c.stamp).catch(() => null);
        if (rel) v.found.push({ rel, path: c.path, name: c.rel });
        cx.notify();
      }
    } catch {
      v.found = [];
    }
    cx.notify();
  });
}

function close() {
  closeOverlay(props()?.overlay);
}

// Whether the draft shows an icon (so the colors are the tile's) or the letter.
function showsIcon(v) {
  const c = v.draft.choice;
  if (c === false) return false;
  if (typeof c === "string" && c) return true;
  return Boolean((shared("space.icons") ?? {})[v.spaceId]) || Boolean(v.found?.length);
}

// The icon the draft would show, as a path image() takes, or null.
function draftIcon(v) {
  const c = v.draft.choice;
  if (c === false) return null;
  if (typeof c === "string" && c) return v.found?.find((f) => f.path === c)?.rel ?? (v.file?.path === c ? v.file.rel : null);
  if (v.orig.choice === undefined) return (shared("space.icons") ?? {})[v.spaceId] ?? null;
  return v.found?.[0]?.rel ?? null;
}

function colorNow(v) {
  return showsIcon(v) ? v.draft.tile : v.draft.letter;
}

function setColor(v, c) {
  if (showsIcon(v)) v.draft.tile = c;
  else v.draft.letter = c;
}

function syncSliders(v, c) {
  const [h, s, l] = hexToHsl(c);
  v.syncing = true;
  v.hue.set_value(h);
  v.sat.set_value(s);
  v.lit.set_value(l);
  v.syncing = false;
}

function showInPicker(v, c) {
  syncSliders(v, c);
  v.syncing = true;
  v.hex.set_value(c);
  v.syncing = false;
}

function openCustom(v, t) {
  v.custom = !v.custom;
  const now = colorNow(v);
  if (v.custom) showInPicker(v, now === "none" ? "#ffffff" : hex(now, t));
}

// Writes the draft where the sidebar reads it (only what differs).
function apply(v) {
  const id = v.spaceId;
  v.appliedAt = Date.now();
  if (!spaces().some((s) => s.id === id)) return;
  const { choice, tile, letter } = v.draft;
  if (choice !== choiceOf(id)) setChoice(id, choice);
  if (tile !== ((shared(TILE) ?? {})[id] ?? "#ffffff")) setIn(TILE, id, tile);
  if (letter !== (shared("space.colors") ?? {})[id]) setIn("space.colors", id, letter);
}

// While a slider is dragged: at most a few writes a second (its release writes the last one).
function applySoon(v) {
  if (Date.now() - (v.appliedAt ?? 0) > 120) apply(v);
}

// Puts a key's value for this space back as it was, or removes it if it wasn't set.
function restore(key, id, value) {
  const all = { ...(shared(key) ?? {}) };
  if (all[id] === value) return;
  if (value === undefined) delete all[id];
  else all[id] = value;
  setShared(key, all);
}

function save(v) {
  apply(v);
  close();
}

function cancel(v) {
  const id = v.spaceId;
  if (spaces().some((s) => s.id === id)) {
    if (choiceOf(id) !== v.orig.choice) setChoice(id, v.orig.choice);
    restore(TILE, id, v.orig.tile);
    restore("space.colors", id, v.orig.letter);
  }
  close();
}

function button(id, label, t, onClick, primary = false) {
  return div()
    .id(id)
    .px(12)
    .py(5)
    .rounded(6)
    .cursor_pointer()
    .text_size(12)
    .text_color(primary ? t.foreground : t.muted)
    .bg(primary ? t.selected : t.raised ?? t.hover)
    .hover((s) => s.bg(t.hover).text_color(t.foreground))
    .on_click(onClick)
    .child(label);
}

// A slider whose groove shows the colors it runs through (`at(x)`: x 0..1 -> #hex).
function colorSlider(state, label, at, t) {
  const steps = 24;
  return h_flex().gap(8).items_center()
    .child(div().w(14).flex_none().text_size(11).text_color(t.dim).child(label))
    .child(div().flex_1().child(Slider.new(state).child(
      SliderTrack.new(state).flex().items_center().h(18).w_full().child(
        SliderIndicator.new(state).relative().w_full().h(10).rounded(5).overflow_hidden()
          .child(h_flex().absolute().top(0).left(0).size_full()
            .children(Array.from({ length: steps }, (_, i) => div().flex_1().h_full().bg(at((i + 0.5) / steps)))))
          .child(SliderThumb.new(state).size(14).rounded(7).bg("#ffffff").border_2().border_color("#1b1b1b").ml(-7))))));
}

function colorPicker(v, t) {
  const h = v.hue.value(), s = v.sat.value(), l = v.lit.value();
  const now = hslToHex(h, s, l);
  return v_flex().gap(6).p(10).rounded(8).bg(t.raised ?? t.hover)
    .child(h_flex().gap(10).items_center()
      .child(div().size(28).flex_none().rounded(6).bg(isHex(colorNow(v)) ? colorNow(v) : now).border_1().border_color(t.border))
      .child(div().w(110).child(Input.new(v.hex)))
      .child(div().flex_1().text_size(11).text_color(t.dim).child("Drag, or type a hex color.")))
    .child(colorSlider(v.hue, "H", (x) => hslToHex(x * 360, 85, 55), t))
    .child(colorSlider(v.sat, "S", (x) => hslToHex(h, x * 100, l), t))
    .child(colorSlider(v.lit, "L", (x) => hslToHex(h, s, x * 100), t));
}

// A small preview of the draft: the icon on its tile, or the letter on its color.
function preview(v, s, t) {
  const icon = draftIcon(v);
  if (icon) {
    const tile = v.draft.tile === "none" ? null : hex(v.draft.tile, t);
    return h_flex().size(36).flex_none().rounded(9).overflow_hidden().when(Boolean(tile), (b) => b.bg(tile))
      .items_center().justify_center().child(image(icon).size(tile ? 28 : 36));
  }
  return h_flex().size(36).flex_none().rounded(9).bg(hex(v.draft.letter, t)).items_center().justify_center()
    .text_size(18).font_bold().text_color("#ffffff").child([...s.name][0]?.toUpperCase() ?? "?");
}

function renderIcon(v, t, cx) {
  const s = spaces().find((x) => x.id === v.spaceId);
  if (!s) return div().p(16).child("This space is gone.");
  const chosen = v.draft.choice;
  const current = chosen === false ? "Letter" : typeof chosen === "string" ? chosen.split("/").pop() : "Automatic";
  const pick = (value, cx) => { v.draft.choice = value; apply(v); cx.notify(); };
  const icon = showsIcon(v);
  const tile = v.draft.tile === "none" ? null : hex(v.draft.tile, t);
  const now = colorNow(v);
  const list = icon ? TILES : LETTERS;
  const custom = isHex(now) && !list.includes(now);
  const swatch = (c, i) => div()
    .id(`sis-${i}`)
    .size(22)
    .rounded(6)
    .cursor_pointer()
    .border_2()
    .border_color(c === now ? t.accent : t.popover)
    .child(c === "none"
      ? h_flex().size_full().rounded(4).border_1().border_color(t.border).items_center().justify_center().child(svg("mods/workspace-chrome/x.svg").size(11).text_color(t.dim))
      : div().size_full().rounded(4).bg(hex(c, t)).when(c === "#ffffff" || c === "#1f2329", (el) => el.border_1().border_color(t.border)))
    .tooltip(c === "none" ? "No tile" : c === "#ffffff" ? "White" : c === "#1f2329" ? "Dark" : "Herdr color")
    .on_click((_e, cx) => {
      setColor(v, c);
      apply(v);
      if (v.custom && c !== "none") showInPicker(v, hex(c, t)); // the open picker moves to this color
      cx.notify();
    });
  // The last swatch: the custom color (or a rainbow "+"), which opens the picker.
  const customSwatch = div()
    .id("sis-custom")
    .size(22)
    .rounded(6)
    .cursor_pointer()
    .border_2()
    .border_color(custom || v.custom ? t.accent : t.popover)
    .tooltip("Custom color…")
    .on_click((_e, cx) => { openCustom(v, t); cx.notify(); })
    .child(custom
      ? div().size_full().rounded(4).bg(now)
      : h_flex().size_full().rounded(4).overflow_hidden()
          .children(["#e5484d", "#f5a524", "#46a758", "#3e63dd", "#8e4ec6"].map((c) => div().flex_1().h_full().bg(c))));
  const colors = h_flex().gap(4).items_center()
    .child(div().w(78).flex_none().text_color(t.dim).child(icon ? "Background" : "Letter color"))
    .children(list.map(swatch))
    .child(customSwatch);
  const grid = v.found === null
    ? div().text_color(t.dim).child("Looking for icons…")
    : v.found.length === 0
      ? div().text_color(t.dim).child(v.root ? "No icons found in this project." : "This space has no project folder to look in.")
      : h_flex().flex_wrap().gap(8).children(v.found.map((c, i) => v_flex()
          .id(`sic-${i}`)
          .w(96)
          .p(6)
          .gap(5)
          .items_center()
          .rounded(8)
          .border_1()
          .border_color(chosen === c.path ? t.accent : t.popover)
          .cursor_pointer()
          .hover((st) => st.bg(t.hover))
          .tooltip(c.name)
          .on_click((_e, cx) => pick(c.path, cx))
          .child(h_flex().size(40).rounded(8).overflow_hidden().when(Boolean(tile), (b) => b.bg(tile)).items_center().justify_center().child(image(c.rel).size(tile ? 32 : 40)))
          .child(div().w_full().text_size(10.5).text_color(t.muted).truncate().child(c.name.split("/").pop()))));
  return v_flex()
    .id("spaces-icons-picker")
    .track_focus(v.handle)
    .size_full()
    .min_h(0)
    .p(16)
    .gap(12)
    .bg(t.popover)
    .text_size(12.5)
    .text_color(t.foreground)
    .on_key_down((e) => {
      if (e.key === "escape") cancel(v);
      else if (e.key === "enter" && !v.custom) save(v);
    })
    .child(h_flex().gap(12).items_center()
      .child(preview(v, s, t))
      .child(v_flex().gap(3).flex_1().min_w(0)
        .child(div().text_size(14).font_semibold().truncate().child(`Icon for ${s.name}`))
        .child(div().text_color(t.dim).truncate().child(`${current}. Shown at once. Save keeps it, Cancel undoes it.`))))
    .child(v_flex().flex_1().min_h(0).id("sic-scroll").overflow_y_scroll().child(grid)
      .when(Boolean(v.more), (el) => el.child(div().pt(8).text_size(11).text_color(t.dim).child(`${v.more} more not shown. Use Choose file… for them.`))))
    .child(colors)
    .when(v.custom, (el) => el.child(colorPicker(v, t)))
    .child(h_flex().gap(8).items_center()
      .child(button("sib-auto", "Automatic", t, (_e, cx) => pick(undefined, cx), chosen === undefined))
      .child(button("sib-letter", "Letter", t, (_e, cx) => pick(false, cx), chosen === false))
      .when(!s.machine, (el) => el.child(button("sib-file", v.waiting ? "Waiting…" : "Choose file…", t, (_e, cx) => {
        if (v.waiting) return;
        v.waiting = true;
        cx.notify();
        cx.spawn(async (cx) => {
          const path = await chooseFile(v.root ?? place(s), s.name);
          v.waiting = false;
          if (path) {
            const rel = await useFile(null, path).catch(() => null);
            if (rel) v.file = { path, rel };
            v.draft.choice = path;
            apply(v);
          }
          cx.notify();
        });
      })))
      .child(div().flex_1())
      .child(button("sib-cancel", "Cancel", t, () => cancel(v)))
      .child(button("sib-save", "Save", t, () => save(v), true)));
}

export function renderOverlay(v, cx) {
  const t = theme();
  return renderIcon(v, t, cx);
}
