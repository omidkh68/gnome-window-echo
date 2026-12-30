# Window Echo — design (approved 2026-12-30)

A GNOME Shell extension for people with multiple monitors who repeatedly open windows, especially isolated VS Code instances. It copies geometry from existing windows, not saved per-app layouts.

## Approaches
- External shell scripts: unsuitable for arbitrary Wayland window placement.
- Existing layout restoration extensions: useful for remembered per-app geometry, not live inheritance.
- Native GJS extension: selected; Mutter controls geometry and Shell starts the extension at login.

## Scope
GNOME Shell 50, Wayland (X11 not tested). Three matching modes: previous active window, same application, same application with active-window fallback. Copies size, position, monitor and full maximized state independently. Exclusion list and dialog protection. No workspace switching, forced focus, telemetry, root, background process or repeated launch scripts. GSettings persists preferences. When no eligible source exists, leave new window alone. Respect client geometry constraints and changing monitors. English README, GPL-3.0-or-later, author Omid Khosrojerdi, source ZIP, installer/uninstaller, CI and issue templates. Release remains preview until real Shell testing.
