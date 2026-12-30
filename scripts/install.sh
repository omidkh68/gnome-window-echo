#!/usr/bin/env bash
set -euo pipefail
uuid=window-echo@omidkh68
usage(){ echo "Usage: $0 [--replace|--uninstall|--status] [extension.zip]"; }
mode=install
case "${1:-}" in
 --replace) mode=replace; shift;;
 --uninstall) mode=uninstall; shift;;
 --status) mode=status; shift;;
 --help|-h) usage; exit 0;;
esac
if [[ $EUID -eq 0 ]]; then echo "Run without sudo, from your GNOME session." >&2; exit 1; fi
command -v gnome-extensions >/dev/null || { echo "GNOME Extensions CLI required." >&2; exit 1; }
if [[ $mode == status ]]; then gnome-extensions info "$uuid"; exit; fi
if [[ $mode == uninstall ]]; then
 gnome-extensions disable "$uuid" || true
 gnome-extensions uninstall "$uuid"
 echo "Uninstalled. Preferences are retained for future reinstall."
 exit
fi
case "$(gnome-shell --version)" in
 'GNOME Shell 50'|'GNOME Shell 50.'*) ;;
 *) echo "Window Echo currently targets GNOME Shell 50 only." >&2; exit 1;;
esac
if [[ $mode != replace && -e "${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$uuid" ]]; then
 echo "Already installed. Use --replace to update." >&2; exit 1
fi
tmp=''
trap '[[ -z "$tmp" ]] || rm -f -- "$tmp"' EXIT
if [[ $# -eq 1 ]]; then
 archive=$1
elif [[ $# -eq 0 && -n "${WINDOW_ECHO_EMBEDDED:-}" ]]; then
 tmp=$(mktemp --suffix=.zip)
 printf '%s' "$WINDOW_ECHO_EMBEDDED" | base64 --decode > "$tmp"
 archive=$tmp
elif [[ $# -eq 0 ]]; then
 archive="$(dirname "$0")/../dist/$uuid.zip"
else usage; exit 2
fi
[[ -f "$archive" ]] || { echo "Extension archive missing: $archive" >&2; exit 1; }
args=(); [[ $mode != replace ]] || args+=(--force)
gnome-extensions install "${args[@]}" "$archive"
if ! gnome-extensions enable "$uuid"; then
 # Newly installed extensions may not be discovered until next login.
 # Add only this UUID, preserving every existing enabled extension.
 python3 - "$uuid" <<'PY'
import ast, subprocess, sys
schema = 'org.gnome.shell'
key = 'enabled-extensions'
raw = subprocess.check_output(['gsettings','get',schema,key], text=True).strip()
values = ast.literal_eval(raw.removeprefix('@as '))
if not isinstance(values, list) or not all(isinstance(x, str) for x in values):
    raise SystemExit('Unexpected enabled-extensions value; enable Window Echo manually after logging in.')
if sys.argv[1] not in values:
    values.append(sys.argv[1])
    subprocess.run(['gsettings','set',schema,key,repr(values)],check=True)
PY
 echo "Installed and queued for next login. Log out and back in once."
else
 echo "Installed and enabled. Settings: gnome-extensions prefs $uuid"
fi
if [[ "$(gsettings get org.gnome.shell disable-user-extensions)" == true ]]; then
 echo "GNOME user extensions are globally disabled. Enable them in Extensions to activate Window Echo."
fi
