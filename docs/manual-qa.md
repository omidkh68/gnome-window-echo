# GNOME 50 / Wayland manual QA — pending

Use two monitors, including a secondary to the left (negative x) and mixed scaling if available.

- Install without sudo, log out and back in, check extension is active.
- Open first app: normal default position. Resize and move VS Code; open a second window; check exact outer bounds and monitor.
- Test all three modes with VS Code and Firefox; test isolated VS Code instances with differing WM classes.
- Toggle each geometry setting individually; test maximized source and target.
- Test fixed-size applications, file chooser, transient and standalone dialogs, fullscreen and excluded desktop IDs.
- Rapidly open two windows; close a source before the next window maps; disable while a new window launches.
- Unplug secondary monitor, change scaling, lock/unlock, log out/in; verify no trapped/offscreen windows.
- Uninstall; check unrelated extensions remain enabled.
- Inspect logs: journalctl --user -b -g 'Window Echo|window-echo'
Record actual GNOME version and PASS/FAIL for each. Do not claim a stable release until tested on a real desktop.

## Adaptive Auto Tiling (RFC #7)
- Default disabled: existing inheritance remains unchanged. Toggle on and opt in WezTerm.
- Open first, second, third, fourth and fifth windows. Verify a single window is untouched, 2–4 reflow, five does not rearrange, and closing back to 4/3/2 reflows.
- Verify both 2-window and all four 3-window layouts, gap 0/8/32 and the visual previews.
- Open windows quickly, close a window during reflow, and change workspace before reflow.
- Place first terminal on either display (including left/negative origin), open others; verify first monitor and work area.
- Test two opted-in applications, non-opted-in apps, exclusions, minimized/fullscreen/transient and non-resizable windows.
- Change layout while windows are open; disable before pending reflow; re-enable. Verify no unrelated windows move.
- Restart session; check settings remain and all layouts still work. Mark hardware test results individually.
