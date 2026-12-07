#!/usr/bin/env bash
# skeinlet installer. Default home ~/.skeinlet, default port 9999.
#   bash install.sh
#   bash install.sh --dir /opt/skeinlet --port 777
set -euo pipefail
USER_HOME="${HOME}"
DEFAULT_HOME="${USER_HOME}/.skeinlet"
REQUESTED_DIR=""
PORT="${PORT:-9999}"
HOST="${HOST:-127.0.0.1}"
NON_INTERACTIVE=false
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

while [ $# -gt 0 ]; do
  case "$1" in
    --dir) REQUESTED_DIR="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --host) HOST="$2"; shift 2 ;;
    --non-interactive|-y) NON_INTERACTIVE=true; shift ;;
    -h|--help) sed -n '2,5p' "$0"; exit 0 ;;
    *) echo "unknown $1" >&2; exit 2 ;;
  esac
done

too_broad() { case "$1" in /|/root|/home|"$USER_HOME"|/mnt/d|/mnt/c) return 0 ;; *) return 1 ;; esac; }

if [ -z "$REQUESTED_DIR" ]; then
  if [ "$NON_INTERACTIVE" = true ] || ! [ -t 0 ]; then
    REQUESTED_DIR="$DEFAULT_HOME"
  else
    printf "Install directory [%s]: " "$DEFAULT_HOME" >/dev/tty
    IFS= read -r answer </dev/tty || true
    REQUESTED_DIR="${answer:-$DEFAULT_HOME}"
  fi
fi
case "$REQUESTED_DIR" in ~) REQUESTED_DIR="$USER_HOME" ;; ~/*) REQUESTED_DIR="$USER_HOME/${REQUESTED_DIR#~/}" ;; esac
mkdir -p "$REQUESTED_DIR"
HOME_DIR="$(CDPATH= cd -- "$REQUESTED_DIR" && pwd)"
too_broad "$HOME_DIR" && { echo "refusing $HOME_DIR" >&2; exit 1; }

# copy the source tree into home/source
SOURCE="$HOME_DIR/source"
mkdir -p "$SOURCE"
cp -a "$SCRIPT_DIR/." "$SOURCE/"
mkdir -p "$HOME_DIR/overlay" "$HOME_DIR/state" "$HOME_DIR/logs" "$HOME_DIR/supervisor"
cat > "$HOME_DIR/.env" <<EOF
PORT=$PORT
HOST=$HOST
TRANSPORT=http
CATALOG_DIR=$SOURCE/catalog
OVERLAY_DIR=$HOME_DIR/overlay
STATE_DIR=$HOME_DIR/state
EOF
cp "$SCRIPT_DIR/uninstall.sh" "$HOME_DIR/uninstall.sh"
chmod +x "$HOME_DIR/uninstall.sh" "$SOURCE/cli.mjs" "$SOURCE/server.mjs"

DEST="${USER_HOME}/.local/bin/skeinlet"
mkdir -p "$(dirname "$DEST")"
cat > "$DEST" <<'WRAP'
#!/usr/bin/env bash
set -euo pipefail
# home/source default to the install; PORT/HOST are left alone so the locator
# (install.json) and `skeinlet config --set port=N` stay authoritative, while an
# explicit env var still wins.
export SKEINLET_HOME="${SKEINLET_HOME:-HOME_PLACEHOLDER}"
export SKEINLET_SOURCE="${SKEINLET_SOURCE:-SOURCE_PLACEHOLDER}"
if [ -n "${PORT:-}" ]; then export PORT; fi
if [ -n "${HOST:-}" ]; then export HOST; fi
exec node "$SKEINLET_SOURCE/cli.mjs" "$@"
WRAP
sed -i "s|HOME_PLACEHOLDER|$HOME_DIR|g; s|SOURCE_PLACEHOLDER|$SOURCE|g; s|PORT_PLACEHOLDER|$PORT|g; s|HOST_PLACEHOLDER|$HOST|g" "$DEST"
chmod +x "$DEST"
MARK="# skeinlet command"
LINE='case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) export PATH="$HOME/.local/bin:$PATH" ;; esac'
add() { local rc="$1"; mkdir -p "$(dirname "$rc")"; grep -F "$MARK" "$rc" >/dev/null 2>&1 && return; printf '\n%s\n%s\n' "$MARK" "$LINE" >> "$rc"; }
add "$USER_HOME/.bashrc"; add "$USER_HOME/.profile"

mkdir -p "$USER_HOME/.config/skeinlet"
cat > "$USER_HOME/.config/skeinlet/install.json" <<EOF
{
  "schemaVersion": 1,
  "home": "$HOME_DIR",
  "source": "$SOURCE",
  "wrapper": "$DEST",
  "port": $PORT,
  "host": "$HOST",
  "edition": "skeinlet"
}
EOF
echo "installed skeinlet -> $HOME_DIR (port $PORT)"
echo "next: skeinlet start"
echo "ui:   skeinlet desktop   # or http://$HOST:$PORT/ui"
echo "remove: bash $HOME_DIR/uninstall.sh --yes"
