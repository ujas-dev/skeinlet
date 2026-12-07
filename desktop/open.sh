#!/usr/bin/env bash
# Open the skeinlet control surface. Prefer Chromium --app for a windowed shell.
set -euo pipefail
URL="${1:-http://127.0.0.1:9999/ui}"
try() { command -v "$1" >/dev/null 2>&1; }
if try google-chrome; then exec google-chrome --app="$URL"
elif try chromium; then exec chromium --app="$URL"
elif try chromium-browser; then exec chromium-browser --app="$URL"
elif try microsoft-edge; then exec microsoft-edge --app="$URL"
elif [ "$(uname -s)" = Darwin ]; then exec open "$URL"
elif try xdg-open; then exec xdg-open "$URL"
else echo "$URL"; fi
