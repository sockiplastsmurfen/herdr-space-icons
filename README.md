# Space icons for Herdr

A [Herdr](https://herdr.dev) mod that puts each project's own icon in the
Spaces sidebar. It finds the favicon, app icon or logo in the space's folder
and shows it where Herdr draws the color dot or letter. A space without an icon
keeps its color dot or letter, as before.

![Before and after: letters become project icons](preview.png)

## What it does

- **Finds the icon in your project.** It looks in the git top of the space
  (or its folder) and in the usual web roots and theme folders. See
  [Where it looks](#where-it-looks).
- **Picks the best one.** Square icons made for small sizes win:
  `favicon.svg` / `icon.svg`, then `apple-touch-icon.png`, large
  `favicon-*.png`, `favicon.ico`, and a theme's `logo.svg` / `logo.png`
  last. Wide logos are skipped, because they can't be read at 18 px.
- **Keeps it readable.** Each icon is drawn on a small white tile, the way a
  browser tab shows it, so dark favicons stay visible in dark themes.
- **Falls back to Herdr's mark.** No icon, the home folder, or an icon that
  can't be read: the space keeps its color dot or letter (Settings › Look ›
  Space marks).
- **Stays current.** It looks again when a space moves to another folder,
  and every 10 minutes.
- **Lets you choose.** Right-click a space and pick **Change icon…** to choose
  one of the icons found in the project, any image file, or the letter.
- **Works on other machines.** For a space on another machine (`hc machine`),
  the icon is read there and copied to this computer.

Everything else is Herdr's own Spaces list, unchanged: the search field,
worktrees nested under their repo, branch, ahead/behind, machines and drag to
reorder. The right-click menu has Herdr's items (Rename, New/Open/Remove
worktree, Color, Close) plus **Change icon…**. The rest of the sidebar (agents,
the machine and settings row) stays Herdr's own.

## Herdr versions

| Space icons | Herdr | Built on |
| --- | --- | --- |
| [v2.x](https://github.com/sockiplastsmurfen/herdr-space-icons/releases) | 0.1.20 and later | the Spaces part of `sheet-side` |
| [v1.0.0](https://github.com/sockiplastsmurfen/herdr-space-icons/releases/tag/v1.0.0) | 0.1.19 and older | the separate `spaces` mod |

Herdr 0.1.20 replaced the sidebar's `spaces` mod with `sheet-side`. A layout
that still points its Spaces block at an older Space icons stops showing icons
once the layout is rebuilt from Herdr's `main`: install v2 and follow step 2
below again.

## Install

Ask the agent you run in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/sockiplastsmurfen/herdr-space-icons
```

Or do it by hand:

1. Copy `mods/spaces-icons/` to `~/.config/herdr-app/mods/spaces-icons/`.
2. Point your layout's Spaces block at it. Herdr's own layouts are read-only,
   so make a copy first:

   ```sh
   herdr-app do layout.clone '{"name":"main","as":"my-main"}'
   ```

   In `~/.config/herdr-app/layouts/my-main.json`, find the block with
   `"id": "spaces"`. Its content is `{"mod": "sheet-side", "props": {"part":
   "spaces"}}`. Change only the mod, so it reads:

   ```json
   "content": { "mod": "spaces-icons", "props": { "part": "spaces" } }
   ```

   If a script builds your layout from Herdr's `main` again after each update,
   make it do this step too.
3. Check it:

   ```sh
   herdr-app check ~/.config/herdr-app/mods/spaces-icons
   ```

To go back, change the block's mod back to `"sheet-side"` or switch layouts
with `ctrl-shift-l`.

## Choose an icon yourself

Right-click a space and pick **Change icon…**. The dialog shows a preview of
the space's mark at the top, and:

- **The icons found in the project**, as thumbnails (up to 12, wide logos
  included). Click one to use it.
- **Automatic**: go back to the icon it finds by itself.
- **Letter**: keep Herdr's color dot or letter.
- **Choose file…**: any image, in the macOS file dialog. Only for spaces on
  this computer.
- **Background** (with an icon): the tile behind it. Choose no tile, white
  (the default), dark, one of Herdr's six avatar colors, or any color.
- **Letter color** (without an icon): one of Herdr's six avatar colors, or any
  color. It is
  saved in Herdr's own `space.colors`, the same as the menu's **Color**, so
  the dot or letter and the space picker show it too.

The last swatch, with the rainbow, opens a color picker: hue, saturation and
lightness sliders and a hex field (`#rrggbb`).

Every choice shows in the sidebar at once, so you can click around and see
it. **Save** (or Enter) keeps it. **Cancel** or Escape puts back what the
space had when you opened the dialog.

The choice is kept per space (Herdr's shared state `spaces-icons.choice`), so
it survives renaming the space.

You can also set icons by hand in
`~/.config/herdr-app/mods/spaces-icons/icons.json`, with space names as keys.
A choice made in the dialog wins over this file:

```json
{
  "my-shop": "web/themes/custom/shop/logo.svg",
  "dotfiles": false
}
```

A path is relative to the project (or absolute). `false` keeps the dot or letter.
Saving the file reloads the mod.

## Where it looks

Only in these folders, not throughout the project:

| Kind | Folders |
| --- | --- |
| Any project | `.`, `public`, `static`, `assets`, `assets/icons`, `assets/images`, `assets/img`, `images`, `img`, `html`, `src/assets`, `src/public`, `resources/public` |
| Drupal | `web`, `docroot`, `wwwroot`, and `themes/custom/*` under them (with `favicon/` and `images/`) |
| WordPress | `wp-content/themes/*` (with `assets/images/` and `images/`), Bedrock's `web/app/themes/*` |
| Next.js | `app`, `src/app` (`icon.svg`, `favicon.ico`, `apple-icon.png`) |
| Laravel, Symfony, Rails, Vite | `public` |

It never searches the home folder itself. A non-git folder is searched in the
same places.

**WordPress note:** many sites set their icon as a *Site Icon* in wp-admin.
That image lives in `wp-content/uploads/` under a generated name and is
referenced from the database, so no file search finds it. Point to it in
`icons.json`.

## What it runs and writes

Herdr mods are trusted code, so here is everything this one does beyond
Herdr's own sidebar:

- **Runs** `sh` with a fixed script that calls `git rev-parse`, `stat` and a
  folder listing, plus `test`, `mkdir`, `cp`, `mv` and `rm`. It also uses
  `base64` for spaces on other machines and `sips` (macOS) to convert `.ico`
  files and read image sizes, and `osascript` for the file dialog (macOS).
- **Reads** files only in the folders listed above, and its own `icons.json`.
- **Writes** copies of the icons to `~/.config/herdr-app/data/spaces-icons/`,
  because Herdr draws images only from its own folder.
- **Keeps** choices from the icon dialog as `spaces-icons.choice` (space id to
  a file path, or `false` for the letter) and `spaces-icons.tile` (space id to
  a tile color). A letter color goes to Herdr's `space.colors`.
- **Shares** the result as `space.icons` (space id to image path) in Herdr's
  shared state, so other mods can draw the same icons.
- **No network access.**

## Requirements and limits

- Herdr desktop app, macOS or Linux.
- `.ico` files need `sips`, so they are converted on macOS only. On Linux,
  `.ico` files are skipped and the next candidate is used.
- **Choose file…** uses the macOS file dialog. Elsewhere, and for spaces on
  other machines, pick from the found icons or use `icons.json`.
- Icons over 512 KB are skipped.
- The space picker (`picker`) still shows letters. It can read `space.icons`
  if you clone it too.
- This is a copy of the Spaces part of Herdr's `sheet-side` mod (Herdr
  0.1.20) with icons added. Herdr's updates to that mod won't reach it;
  `RECIPE.md` describes how to build it again on a newer version. Herdr 0.1.19
  and older used a separate `spaces` mod: use
  [v1.0.0](https://github.com/sockiplastsmurfen/herdr-space-icons/releases/tag/v1.0.0)
  there.

## License

Apache License 2.0. Based on the `sheet-side` mod from
[Herdr](https://github.com/herdrdev/herdr-app), also Apache-2.0; see
[NOTICE](NOTICE).
