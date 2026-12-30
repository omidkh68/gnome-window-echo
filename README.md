# Window Echo

**Open a new window. Keep your layout.**

A native GNOME Shell extension that inherits the geometry of an existing window instead of making you drag, resize and reposition each new window.

**Preview 0.2.0 (development) · GNOME Shell 50 · Wayland-first · GPL-3.0-or-later**

## Why Window Echo?

When working across multiple monitors and several isolated VS Code projects, the next window often opens centered, offset, or on the wrong display. Even a few seconds of rearranging each time interrupts concentration. Window Echo is built to make the desktop follow your existing layout: new windows inherit the dimensions and location you already chose.

Unlike a layout restoration utility, this extension uses **currently open windows** as its reference. No layout presets, foreground daemon, or per-login script required.

## Matching modes

| Mode | Behavior |
| --- | --- |
| Last active | Use the most recently focused eligible window. |
| Same application | Use the most recent window with the same desktop ID or WM class. |
| Hybrid (default) | Prefer the same app; otherwise use the last active eligible window. |

If no eligible reference exists, the new window opens normally. Only windows on the active workspace are considered. Maximized state, monitor, size and position can be inherited independently. Attached dialogs, popups and fullscreen windows are protected. Standalone dialogs are ignored by default.

## Adaptive Auto Tiling

Enable **Auto Tiling** in Preferences, select applications using desktop IDs or WM classes (WezTerm is prefilled), then choose layouts from the visual previews. The toggle is off by default. All opted-in apps share the preset choices, but each application is tiled independently.

| Count | Available layouts |
| --- | --- |
| 2 | Left/right or top/bottom |
| 3 | Large top, bottom, left or right, plus two smaller tiles |
| 4 | Four corners (2×2) |

The first-created eligible window determines the monitor; windows fill the large slot first, then remaining slots in reading order. Layouts use the monitor's work area and configurable gap. The group reflows when eligible windows open or close or settings change. One window opens normally; when there are more than four, no new arrangement is applied. Closing back to 2–4 reflows. Only the active workspace is considered; minimized, fullscreen, dialogs and excluded applications are not tiled. If any group member cannot move/resize, the group is left alone. Manual adjustments are not continuously overridden. Applications not opted in retain normal inheritance. Minimum window sizes may limit exact tiling.

## Installation

**Requirements:** GNOME Shell 50, the `gnome-extensions` command, Python 3, and a logged-in GNOME session. No sudo.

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

This is an early preview targeting GNOME 50. The pure policy is unit-tested; schemas, source syntax, and ZIP packaging are checked. Basic inheritance was reported working on a real GNOME 50 / Wayland desktop. Adaptive tiling has not yet been verified on a physical GNOME desktop. Application minimum sizes, fixed-size windows, tiling rules, scaling, hot-plug monitor changes, or other extensions may override placement. The extension attempts one placement rather than fighting the user or another window manager.

See [manual QA](docs/manual-qa.md) for the integration test matrix. Please report reproducible issues with your GNOME Shell version, session type and monitor layout.

## Contributing

Run `npm test` and `bash scripts/check.sh` before submitting changes. Open an issue for bugs and feature requests; do not include private window titles or sensitive logs. See [roadmap](docs/roadmap.md).

## Maintainer

**Omid Khosrojerdi** — [@omidkh68](https://github.com/omidkh68)

Licensed under [GPL-3.0-or-later](LICENSE).
