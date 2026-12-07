#!/usr/bin/env bash
# Remove tiny edition from default or custom home.
set -euo pipefail
USER_HOME="${HOME}"
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
LOCATOR="$USER_HOME/.config/skeinlet/install.json"
WRAPPER="$USER_HOME/.local/bin/skeinlet"
WRAPPER2="$USER_HOME/.local/bin/skeinlet"
MARK="# skeinlet command"
YES=false
REQUESTED_DIR=""
FORCE=false
KEEP_OVERLAY=false

while [ $# -gt 0 ]; do
  case "$1" in
    --dir) REQUESTED_DIR="$2"; shift 2 ;;
    --yes|-y) YES=true; shift ;;
    --force) FORCE=true; shift ;;
    --keep-overlay) KEEP_OVERLAY=true; shift ;;
    -h|--help) echo "uninstall.sh [--dir PATH] [--yes] [--keep-overlay]"; exit 0 ;;
    *) echo "unknown $1" >&2; exit 2 ;;
  esac
done

json() { node -e "const j=require('fs').readFileSync(process.argv[1],'utf8'); const o=JSON.parse(j); process.stdout.write(String(o[process.argv[2]]||''))" "$1" "$2" 2>/dev/null || true; }

HOME_DIR=""; SOURCE=""
if [ -f "$LOCATOR" ]; then
  HOME_DIR="$(json "$LOCATOR" home)"
  SOURCE="$(json "$LOCATOR" source)"
fi
if [ -n "$REQUESTED_DIR" ]; then
  REQUESTED_DIR="$(CDPATH= cd -- "$REQUESTED_DIR" 2>/dev/null && pwd || echo "$REQUESTED_DIR")"
  if [ -n "$HOME_DIR" ] && [ "$REQUESTED_DIR" != "$HOME_DIR" ] && [ "$FORCE" != true ]; then
    echo "--dir does not match locator $HOME_DIR (use --force)" >&2; exit 1
  fi
  HOME_DIR="${HOME_DIR:-$REQUESTED_DIR}"
fi
HOME_DIR="${HOME_DIR:-$USER_HOME/.skeinlet}"

too_broad() { case "$1" in /|/root|/home|"$USER_HOME"|/mnt/d|/mnt/c) return 0 ;; *) return 1 ;; esac; }
too_broad "$HOME_DIR" && { echo "refusing $HOME_DIR" >&2; exit 1; }

echo "Will remove home=$HOME_DIR wrapper=$WRAPPER locator=$LOCATOR"
if [ "$YES" != true ]; then
  [ -t 0 ] || { echo "need --yes" >&2; exit 1; }
  printf "Type uninstall to confirm: "; read -r c; [ "$c" = uninstall ] || exit 1
fi

pidfile="$HOME_DIR/supervisor/server.pid"
if [ -f "$pidfile" ]; then
  pid="$(tr -d '[:space:]' < "$pidfile" || true)"
  if [ -n "$pid" ]; then kill -TERM "$pid" 2>/dev/null || true; sleep 0.2; kill -KILL "$pid" 2>/dev/null || true; fi
  rm -f "$pidfile"
fi
rm -f "$WRAPPER" "$WRAPPER2"
for rc in "$USER_HOME/.bashrc" "$USER_HOME/.profile" "$USER_HOME/.zshrc"; do
  [ -f "$rc" ] || continue
  tmp="$(mktemp)"
  awk -v mark="$MARK" '$0==mark{skip=1;next} skip==1{skip=0;next} {print}' "$rc" > "$tmp" && mv "$tmp" "$rc"
done
if [ "$KEEP_OVERLAY" = true ] && [ -d "$HOME_DIR/overlay" ]; then
  mv "$HOME_DIR/overlay" "$USER_HOME/skeinlet-overlay-keep-$$"
fi
rm -rf "$HOME_DIR"
rm -f "$LOCATOR"
rmdir "$USER_HOME/.config/skeinlet" 2>/dev/null || true
echo "tiny uninstalled"
