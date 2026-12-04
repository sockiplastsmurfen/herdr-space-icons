# Space icons

Herdr's Spaces list with each project's own icon in place of the color dot or letter. The mod finds a favicon, app icon or logo in the space's project and draws it on a small white tile at the start of the row. A space without a usable icon keeps Herdr's dot or letter. Right-click a space and pick **Change icon…** to choose another icon, any image file, or the letter.

![Space icons](preview.png)

This file is the brief: enough to build Space icons from an empty folder. The files next to it are one build of it. If they don't work on your Herdr, or you want it different, build it again from here.

## What you see

- The usual Spaces list of Herdr's sidebar (`sheet-side`, part `spaces`): on macOS the "Search or run" field, a "Spaces" header with `+`, machine groups ("This computer", other machines), one 30px row per space and 28px rows for worktrees under their repo. The sidebar's other blocks (top row, agents, footer) stay Herdr's `sheet-side`.
- At the start of each top-level space row, an 18×18px mark with 5px rounded corners:
  - **With an icon:** a white (`#ffffff`) tile with the project's icon centered at 14×14px, in full color, clipped to the rounded corners.
  - **Without one:** Herdr's own mark, unchanged: a 9px color dot in an 18px-wide cell (widened from Herdr's 15px so names line up with icon rows), or with Settings › Look › Space marks = letters, the first letter on the space's strong color.
- Worktree rows keep the branch glyph and get no mark. The narrow rail (sidebar under 160px) shows the same icon at 18px, else Herdr's dot or letter, with the status glyph.
- The space name, then the git tail (branch, ↑ahead, ↓behind) where unusual, exactly as in Herdr's `sheet-side`.
- **Right-click menu** (popup at the pointer, 216×292px): Herdr's `sheet-side` space menu, unchanged except for one item. Rename, **Change icon…** (`layers`), New worktree and Open worktree (in a repo), Remove worktree (in a linked worktree), Color (the six swatches), a separator, Close.
- **Icon dialog** (centered, 500×560px, theme `popover` background, 16px padding):
  - A header: a 36px preview of the draft (the icon on its tile at 28px, or the letter on its color), then a 14px semibold title, "Icon for <space>", and a dim line, "Automatic | Letter | <file>. Shown at once. Save keeps it, Cancel undoes it."
  - A wrapping grid of up to 12 candidates. Each cell is 96px wide, with a 40px white tile holding the image at 32px and the file name below (10.5px, truncated, full path as tooltip). The current choice has a 1px accent border.
  - "Looking for icons…" while it reads. "No icons found in this project." when there are none. "N more not shown…" past 12.
  - A color row: a dim 78px label, then 22px swatches with 6px rounded corners and a 2px border (accent on the current one, else the `popover` color).
    - With an icon, the label is "Background". The swatches are: no tile (an outlined box with the `x` glyph), `#ffffff`, `#1f2329`, then Herdr's six avatar colors.
    - With the letter, the label is "Letter color", and only the six avatar colors are shown.
    - Last, a custom swatch: five rainbow stripes, or the custom color once one is set (accent border then, or while the picker is open). Tooltip "Custom color…". Clicking toggles the color picker below the row.
  - **Color picker** (8px rounded box on `raised`, 10px padding): a 28px swatch of the color, a 110px hex `Input` (`#rrggbb`), a dim hint "Drag, or type a hex color.", then three sliders, H (0–360), S and L (0–100). Each groove is 10px high and painted with 24 stripes of the colors it runs through; the thumb is a 14px white circle with a dark 2px border. Dragging updates the hex field, a valid hex updates the sliders, and both set the draft color. Clicking a preset swatch while it is open moves it to that color.
    - Thumbnails use the space's tile color too.
  - A button row: Automatic, Letter, Choose file… (spaces on this computer only; "Waiting…" while the dialog is open), a spacer, then Cancel and Save (`selected` background). The active one of Automatic and Letter uses the `selected` background.

## How it behaves

- Agent statuses show as in Herdr's `sheet-side`: rows don't change color, and the rail shows `●` for blocked or done and `·` otherwise. Icons don't react to status.
- Click selects a space and dragging reorders, both unchanged.
- Right-click opens this mod's copy of Herdr's space menu. Keys, items and colors behave as Herdr's. **Change icon…** closes it and opens the icon dialog.
- In the icon dialog:
  - The dialog keeps what the space had when it opened (`orig`: `choice`, `tile`, `letter`, each possibly unset) and what it shows now (`draft`). Clicking a candidate, **Automatic**, **Letter**, a swatch or a valid hex writes the draft to shared state at once (`apply`, only what differs), so the sidebar shows it within a second; the dialog stays open. A dragged slider writes at most every 120ms, and once more on release.
  - **Save** (or Enter, with the picker closed, or Enter in the hex field) applies and closes. **Cancel** or Escape writes `orig` back (removing keys that were unset) and closes. Closing the dialog any other way keeps what is shown.
  - **Choose file…** opens the macOS file dialog, starting in the project and filtered to images. The chosen file is applied and cached (`useFile`) for the preview. Cancelling the file dialog changes nothing.
  - The color row is the tile's when the draft shows an icon (a chosen file, or Automatic with an icon found), else the letter's. With an icon, the color is the tile: "none" draws the icon at 18px with no tile, any other color keeps the 14px icon on that tile. With the letter, it writes Herdr's shared `space.colors` (a token or a `#hex`; Herdr draws both), which the shipped space picker reads too.
- **Finding an icon.** The project is the git top of the space's first terminal's folder, or the space's folder when there is no repo. The home folder and `/` are never searched. Only these folders are listed (no deep search): `.`, `web`, `public`, `wwwroot`, `docroot`, `html`, `static`, `assets`, `assets/icons`, `assets/images`, `assets/img`, `images`, `img`, `src/assets`, `src/public`, `app`, `app/public`, `src/app`, `resources/public`, `{web,wwwroot,docroot}/themes/custom/*`, `web/themes/custom/*/{favicon,images}`, `wwwroot/themes/custom/*/favicon`, `wp-content/themes/*` (with `assets/images`, `images`), `web/app/themes/*` (with `assets/images`), `public/wp-content/themes/*`.
- **Candidates and ranking.** Names: `favicon*.svg`, `favicon*.png`, `favicon.ico`, `icon.svg`, `icon.png`, `apple-touch-icon*.png`, `apple-icon*.png`, `android-chrome-*.png`, `logo.svg`, `logo.png`. Non-empty files of 512 KB or less. Scores:

  | Score | Files |
  | --- | --- |
  | 100 | `favicon.svg`, `icon.svg` |
  | 90 | `apple-touch-icon*`, `apple-icon*` |
  | 88 | `android-chrome-*` |
  | 86 | other `favicon*.svg` |
  | 85 | `favicon-96/128/192/256*` |
  | 82 | `icon.png` |
  | 80 | `favicon-32*` |
  | 78 | `favicon.png` |
  | 70 | `favicon.ico` |
  | 60 | other `favicon*` |
  | 40 | `logo.svg` |
  | 35 | `logo.png` |

  Then −5 inside a `/themes/` path, and −0.1 per path segment. The best 4 are tried in order. One is kept only when its width/height is 0.67–1.5: the SVG `viewBox` or `width`/`height`, or `sips` pixel size for raster images. An unknown size counts as square.
- **Tile colors.** Shared `spaces-icons.tile` maps a space id to `"none"`, a `#hex`, or an avatar color name (`ansi6`…). The default is `#ffffff`.
- **Choices.** Shared `spaces-icons.choice` maps a space id to `false` (the letter) or an absolute path on the space's machine. A chosen file is used as it is, even if it's wide. A choice beats `icons.json`, which beats the automatic pick.
- **Overrides.** `mods/spaces-icons/icons.json` maps a space name to a path (relative to the project, or absolute), or to `false` for the letter. It is read at most every 5 seconds. Saving it reloads the mod.
- **Updates.** The mod looks for an icon when a space first appears, when its name or folder changes, and 10 minutes after the last look. The checks ride the sidebar's 250ms tick, one batch at a time. If a machine is away, the space keeps the icon it had.
- Nothing animates. The row redraws only when an icon changes.

## Built from

- **One mod**, `mods/spaces-icons/`: `main.js`, `spaces.js`, `menus.js`, `sidebar.js` (from Herdr), `icons.js`, `picker.js` (its own) and `mod.json` (`{ "place": "none", "title": "Spaces (project icons)", "cloned_from": { "name": "sheet-side", "version": "0.1.20" } }`). It is a copy of Herdr's shipped `sheet-side` with the files the Spaces part needs; `agents.js` is left out.
- **The layout.** Herdr's `main` has a block `"id": "spaces"` with `content: { mod: "sheet-side", props: { part: "spaces" } }`. In a personal layout (`layout.clone` of `main`), change only `mod` to `"spaces-icons"`. A layout rebuilt from `main` by a script (such as a ddev setup) needs that change in the script.
- **`main.js`:** `sheet-side`'s main, cut to the Spaces part: `button`, `search`, `heading`, `revealSpace`, `cancelSpaceDrag`, `spaceList`. `init` and `render` check props first: `mode` → `picker.js` (`initOverlay`, `renderOverlay`); `menu` → `SidebarMenu` from `menus.js`; otherwise the list.
- **`spaces.js` changes:**
  - imports `image` from `gpui-kit`, `findIcon`/`RESCAN` from `./icons.js`, `choiceOf`/`tileOf` from `./picker.js`;
  - `iconMark(id, path, t, size)`: an 18px rounded `h_flex` with the tile color (or none) and `image(path)` at 14px, or 18px without a tile;
  - `this.icons` (space id → path or null) and `this.iconLook` (space id → `{key, at}`);
  - `checkNew` reads `panes()` once and calls `checkIcons(now, spaces, panes, cx)`; the key is `[name, machine, place(space), choice]`;
  - work runs in `cx.spawn`, guarded by `iconsBusy` and `checking()`. On change it writes shared `space.icons` (`{spaceId: "data/spaces-icons/<hash>.<ext>"}`) and calls `cx.notify()`;
  - `row()` and `compact()` draw `iconMark` when there is an icon, else the original mark;
  - `menu(w)` opens `{ mod: "spaces-icons", kind: "popup", width: 216, height: 292, props: { menu: "space", space } }`.
- **`menus.js` change:** after Rename, `{ label: "Change icon…", icon: "layers", action }` that closes the menu and calls `openIconDialog(id)`.
- **`picker.js`:** the dialog only. `openIconDialog(id)` opens `{ mod: "spaces-icons", kind: "dialog", width: 500, height: 560, props: { mode: "icon", space } }`. The picker uses `gpui-base`'s `InputState`/`Input` and `SliderState`/`Slider`/`SliderTrack`/`SliderIndicator`/`SliderThumb`, all created in `initOverlay` (never in render), with a `syncing` flag so the sliders and the hex field don't echo each other. `tileOf(id, theme)` is the tile color, or null for none; `choiceOf(id)` the choice. It lists candidates with `listCandidates` and caches each with `materialize`. Choices go to shared `spaces-icons.choice`; the look key in `checkIcons` includes it, so a new choice is looked up on the next tick. Letter swatches use `sheet-side`'s strong colors (`ansi6 #1b8a7e`, `ansi3 #c8653a`, `ansi4 #3f74d9`, `ansi5 #7461e0`, `ansi2 #2f8f55`, `ansi1 #c24f84`).
- **`icons.js`:** `findIcon(name, folder, machine, choice)` runs one `sh -c` script through `exec(..., { on: machine })`. The script resolves the root (`git rev-parse --show-toplevel`), lists the folders above and prints `mtime size path` per candidate (`stat -c` on Linux, `stat -f` on macOS).
  - The chosen file is copied into the app home as `data/spaces-icons/<fnv1a(machine|path|mtime size)>.<ext>`, because `image()` only takes paths inside `~/.config/herdr-app`. Keep it outside `mods/` so writing it doesn't reload mods. An existing copy is reused (`test -s`).
  - Local files use `cp` + `mv`.
  - Remote files use `base64 <path>` on the machine, decoded locally with `printf %s "$1" | base64 -d`.
  - `.ico` becomes PNG with `sips -s format png`.
  - Also exported: `listCandidates(folder, machine)` → `{ root, list }`, every candidate best first, without the aspect filter; `useFile(machine, path)`; `materialize`; and `chooseFile(folder, name)`. The last one runs `osascript` with `choose file … of type {"public.image", "public.svg-image", "com.microsoft.ico"} default location`, a 10-minute timeout, and returns null when cancelled or unavailable.
- **Herdr functions:** `exec`, `appHome`, `readTextFile`, `spaces`, `panes`, `shared`/`setShared`, `checking`, plus everything `sheet-side` already uses (`hc machine ls`, `git`, `watchFolder`, `run`, `openOverlay`, `layoutOptions`).
- **Art:** none of its own. It uses `mods/workspace-chrome/*.svg` from Herdr, as `sheet-side` does.

## Watch out

- `image()` paths are relative to the app home. An absolute project path won't draw: copy the file in first.
- Writing cached images under `mods/` reloads every mod copy on each write. Use `data/`.
- Don't search deep. A recursive `find` in a large project (node_modules, vendor, Drupal core) is slow and finds library favicons. The fixed folder list is the point.
- Never search the home folder. A space at `~` or a parent folder of many projects (not a repo) would otherwise pick a random project's icon. Spaces named `~` are skipped.
- Wide logos look like dots at 14px. The aspect filter drops them, and the letter is better.
- Dark, transparent favicons vanish on a dark sidebar. That is why the tile is white.
- `sips` exists only on macOS: catch its failure. `.ico` is then skipped, and size checks treat the image as square.
- WordPress *Site Icons* live in `wp-content/uploads` under generated names, referenced from the database. File search can't find them; use `icons.json`.
- Colors must be real colors: `"transparent"` is rejected and the view stops re-rendering. Use the background color (`t.popover`) for an unselected border.
- `herdr-app check` renders the sidebar only. The menu and dialog need props, which the CLI can't pass: open them from the running window to see them.
- `sheet-side`'s menus have no way to add items, so the space menu is this mod's copy. New items Herdr adds there won't appear.
- The mod opens itself by name (`"spaces-icons"`). If you rename it, rename that too.
- It's a fork of a shipped mod. Herdr's later changes to `sheet-side` won't arrive: rebuild from this recipe on a new copy when Herdr's sidebar moves on. Herdr 0.1.20 replaced the separate `spaces` mod with `sheet-side`; a layout still naming `spaces-icons` in place of `spaces` was dropped when the layout was rebuilt from `main`.
- Disclose before adding: it runs programs (`sh`, `git`, `stat`, `cp`, `mv`, `rm`, `mkdir`, `test`, `base64`, `sips`, `osascript`, and `hc` from the original), reads files in the project folders above, and writes to `data/spaces-icons/`. No network.

## Done when

- `herdr-app check mods/spaces-icons` passes.
- A space whose repo has `web/favicon.svg` (or `public/favicon.ico` on macOS) shows that icon on a white tile within a second or two of the sidebar loading.
- A space with only a wide `logo.svg` (for example a 400×100 viewBox) and a space at `~` keep their letter and color.
- `{"<space>": false}` in `icons.json` brings the letter back after saving. A path there shows that file.
- Replacing the favicon in a project shows the new one after the next look (10 minutes, or when the space's folder changes).
- Shared `space.icons` lists exactly the spaces that show an icon.
- In Change icon…, clicking thumbnails, swatches and the color picker changes the sidebar at once: the icon, the tile (no tile shows the bare icon at full size) or the letter's color, which Herdr's space picker shows too. Save keeps it; Cancel or Escape brings back what was there. A hex typed in the picker moves the sliders, and dragging them updates the hex.
- Right-clicking a space shows Rename, Change icon…, the worktree items where they apply, and Close. Each one does what Herdr's menu does.
- In Change icon…, a thumbnail shows that icon in the sidebar. Letter brings the letter back. Automatic restores the automatic pick. Choose file… with an image shows that image. A choice survives renaming the space.
- Worktree nesting, git tails, machine groups, drag to reorder and the right-click menu work as in Herdr's `sheet-side`.
