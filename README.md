# Window Echo

**Open a new window. Keep your layout.**

A native GNOME Shell extension that inherits the geometry of an existing window instead of making you drag, resize and reposition each new window.

[![CI](https://github.com/omidkh68/gnome-window-echo/actions/workflows/ci.yml/badge.svg)](https://github.com/omidkh68/gnome-window-echo/actions/workflows/ci.yml)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)](LICENSE)
[![GNOME Shell 50](https://img.shields.io/badge/GNOME%20Shell-50-4a86cf)](#compatibility-and-status)

**Development preview 0.2.0** · Wayland-first · [Releases](https://github.com/omidkh68/gnome-window-echo/releases) · [Report an issue](https://github.com/omidkh68/gnome-window-echo/issues)

> Two ways to keep your desktop organized: inherit an existing window's geometry, or automatically arrange multiple windows of a selected app.

## Why Window Echo?

When working across multiple monitors and several isolated VS Code projects, the next window often opens centered, offset, or on the wrong display. Even a few seconds of rearranging each time interrupts concentration. Window Echo is built to make the desktop follow your existing layout: new windows inherit the dimensions and location you already chose.

Unlike a layout restoration utility, this extension uses **currently open windows** as its reference. No saved reference layouts, foreground daemon, or per-login script required.

## Window inheritance

Open a new window on the same monitor, with the same position and dimensions as your chosen reference. Useful when opening separate VS Code projects across two displays.

![Diagram: a new VS Code window opens at the same size and position on monitor 2](docs/images/window-inheritance.svg)

### Matching modes

| Mode | Behavior |
| --- | --- |
| Last active | Use the most recently focused eligible window. |
| Same application | Use the most recent window with the same desktop ID or WM class. |
| Hybrid (default) | Prefer the same app; otherwise use the last active eligible window. |

If no eligible reference exists, the new window opens normally. Only windows on the active workspace are considered. Maximized state, monitor, size and position can be inherited independently. Attached dialogs, popups and fullscreen windows are protected. Standalone dialogs are ignored by default.

## Adaptive Auto Tiling

Enable **Auto Tiling** in Preferences, select applications using desktop IDs or WM classes (WezTerm is prefilled), then choose layouts from the visual previews. The toggle is off by default. All opted-in apps share the preset choices, but each application is tiled independently.

### Visual layout gallery

The diagrams below show all seven implemented presets. The first-created window is green and numbered **1**; other windows fill the remaining slots in order. These illustrations are generated from the same geometry policy used by Window Echo, not screenshots.

**2 windows — two layouts**

| Left / right | Top / bottom |
| :---: | :---: |
| <img src="docs/images/two-columns.svg" width="320" alt="Two side-by-side windows, first on the left"> | <img src="docs/images/two-rows.svg" width="320" alt="Two stacked windows, first on top"> |
| Equal vertical split | Equal horizontal split |

**3 windows — four layouts**

| Large top | Large bottom |
| :---: | :---: |
| <img src="docs/images/three-top.svg" width="320" alt="One wide window above two smaller side-by-side windows"> | <img src="docs/images/three-bottom.svg" width="320" alt="Two smaller side-by-side windows above one wide window"> |
| Main window above | Main window below |

| Large left | Large right |
| :---: | :---: |
| <img src="docs/images/three-left.svg" width="320" alt="One tall window on the left, two stacked on the right"> | <img src="docs/images/three-right.svg" width="320" alt="Two stacked windows on the left, one tall on the right"> |
| Main window on left | Main window on right |

**4 windows — four corners**

<img src="docs/images/four-grid.svg" width="320" alt="Four equal windows: top-left, top-right, bottom-left, bottom-right">

### How adaptive tiling works

For example, open multiple WezTerm windows and watch Window Echo switch between the selected layouts as the count changes.

![One, two, three and four windows progressively reflow into the selected layouts](docs/images/adaptive-flow.svg)

| Eligible window count | Automatic behavior |
| :--- | :--- |
| 1 | Leave the window's geometry unchanged. |
| 2 | Apply the selected two-window layout. |
| 3 | Apply the selected three-window layout. |
| 4 | Arrange windows in the four-corner grid. |
| 5 or more | Do not rearrange the group. |
| Closing back to 2–4 | Reflow to the selected layout for the new count. |

### Configure Auto Tiling

1. Open Window Echo Preferences: `gnome-extensions prefs window-echo@omidkh68`.
2. Turn on **Enable Auto Tiling** (off by default).
3. Enter the applications to tile, as comma-separated desktop IDs or WM classes. WezTerm is prefilled.
4. Select the desired preset for **2 windows**, **3 windows** and **4 windows**. Each selection has a visual preview.
5. Adjust **Window gap** (0–32 px) to control spacing between tiles and the work area edges.

Each opted-in application is arranged independently. Layout presets and gap are shared across the selected applications.

The first-created eligible window determines the monitor. Layouts use that monitor's work area; only the active workspace is considered. Settings changes also trigger reflow. Minimized windows, fullscreen windows, dialogs and excluded applications are not tiled; if any group member cannot move or resize, the group is left alone. Manual adjustments are not continuously overridden. Non-opted-in applications retain normal inheritance. Application minimum sizes may limit exact tiling.

## Installation

**Requirements:** GNOME Shell 50, the `gnome-extensions` command, Python 3, and a logged-in GNOME session. No sudo.

**Version note:** Auto Tiling is available in the development code on `main`. The published v0.1.0 release includes window inheritance only. To try Auto Tiling, use the build-from-source instructions below.

From a downloaded release, run:

```bash
bash window-echo-install.sh
```

The installer carries the extension ZIP inside itself, performs a version check, installs for your current user, and enables the extension. If GNOME has not discovered it yet, log out and back in once. The installer preserves all other enabled extensions. Preferences are managed through GSettings and remain available after restarting.

```bash
bash window-echo-install.sh --status
bash window-echo-install.sh --replace
gnome-extensions prefs window-echo@omidkh68
gnome-extensions disable window-echo@omidkh68
bash window-echo-install.sh --uninstall
```

The uninstall action removes this extension only; it deliberately preserves its preferences.

### Build from source

```bash
git clone https://github.com/omidkh68/gnome-window-echo.git
cd gnome-window-echo
bash scripts/check.sh
bash scripts/build.sh
bash dist/window-echo-install.sh
```

Build dependencies: Node.js 22+, GLib schema compiler, Python 3, zip and unzip.

## Preferences

Open Extensions → Window Echo → Preferences, or use the CLI command above. Select a matching mode, toggle properties individually, and enter excluded app IDs or WM classes (comma-separated), such as `org.gnome.Calculator.desktop, code`.

## Architecture

- `extension.js`: listens to new window and map events, snapshots eligible reference windows, and applies placement once when the target appears.
- `src/policy.js`: pure matching, exclusion and monitor-relative geometry functions.
- `src/tiling.js`: shared adaptive layouts for runtime and preferences.
- `prefs.js`: native GTK 4 / Libadwaita settings.
- `schemas/`: persisted GSettings state.
- `scripts/`: local validation, build and installation.

No network requests, telemetry, root privileges, automatic focus changes, or workspace moves.

## Compatibility and status

This is an early preview targeting GNOME 50. The pure policy is unit-tested; schemas, source syntax, and ZIP packaging are checked. Basic inheritance was reported working on a real GNOME 50 / Wayland desktop. Adaptive tiling has not yet been verified on a physical GNOME desktop. Application minimum sizes, fixed-size windows, tiling rules, scaling, hot-plug monitor changes, or other extensions may override placement. The extension applies geometry on window events or setting changes rather than continuously overriding manual placement. The diagrams show intended layouts; physical GNOME validation is still pending.

See [manual QA](docs/manual-qa.md) for the integration test matrix. Please report reproducible issues with your GNOME Shell version, session type and monitor layout.

## Contributing

Regenerate the layout diagrams from the actual tiling presets with `node scripts/generate-docs.mjs`.

Run `npm test` and `bash scripts/check.sh` before submitting changes. Open an issue for bugs and feature requests; do not include private window titles or sensitive logs. See [roadmap](docs/roadmap.md).

## Maintainer

**Omid Khosrojerdi** — [@omidkh68](https://github.com/omidkh68)

Licensed under [GPL-3.0-or-later](LICENSE).
