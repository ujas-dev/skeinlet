#!/usr/bin/env bash
# skeinlet installer. Default home ~/.skeinlet, default port 9999.
# Requires Node.js >= 20. Reloads ~/.bashrc, ~/.profile, or ~/.zshrc afterward.
#   bash install.sh
#   bash install.sh --dir /opt/skeinlet --port 777
set -euo pipefail

sourced=0
if [ -n "${BASH_SOURCE[0]:-}" ] && [ "${BASH_SOURCE[0]}" != "$0" ]; then
  sourced=1
fi

__skeinlet_source() {
  set +eu
  set +o pipefail
  # shellcheck disable=SC1090
  . "$1"
  set -euo pipefail
}

# A child script cannot edit its parent's environment. Sourcing applies the rc
# file in this process (and in the caller, when this script itself is sourced).
# An interactive launch is replaced by a new interactive shell that reads the rc file.
reload_shell_config() {
  local shell base rc comm current
  shell="${SHELL:-/bin/bash}"
  base="$(basename "$shell")"
  case "$base" in
    zsh) ;;
    *) base="bash" ;;
  esac
  case ":$PATH:" in
    *":$USER_HOME/.local/bin:"*) ;;
    *) export PATH="$USER_HOME/.local/bin:$PATH" ;;
  esac
  current="bash"
  [ -n "${ZSH_VERSION:-}" ] && current="zsh"
  if [ "$base" = zsh ]; then
    rc="$USER_HOME/.zshrc"
    [ -f "$rc" ] || rc="$USER_HOME/.zprofile"
  else
    rc="$USER_HOME/.bashrc"
    [ -f "$rc" ] || rc="$USER_HOME/.profile"
  fi
  # Only source a file this shell can parse. A different login shell is re-exec'd below.
  if [ "$base" = "$current" ] && [ -f "$rc" ]; then
    __skeinlet_source "$rc" || true
    set -euo pipefail
  fi
  hash -r 2>/dev/null || true
  [ "$sourced" = 1 ] && return 0
  [ "${NON_INTERACTIVE:-false}" = true ] && return 0
  [ -t 0 ] && [ -t 1 ] || return 0
  [ "${SKEINLET_NO_REEXEC:-}" = 1 ] && return 0
  comm="$(ps -o comm= -p "$PPID" 2>/dev/null | awk '{$1=$1; print}')"
  case "$comm" in
    node|nodejs|skeinlet) return 0 ;;
  esac
  echo "reloading $base configuration"
  exec "$shell" -i
}

main() {
  USER_HOME="${HOME}"
  DEFAULT_HOME="${USER_HOME}/.skeinlet"
  REQUESTED_DIR=""
  PORT="${PORT:-9999}"
  HOST="${HOST:-127.0.0.1}"
  NON_INTERACTIVE=false
  SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

  while [ $# -gt 0 ]; do
    case "$1" in
      --dir) REQUESTED_DIR="$2"; shift 2 ;;
      --port) PORT="$2"; shift 2 ;;
      --host) HOST="$2"; shift 2 ;;
      --non-interactive|-y) NON_INTERACTIVE=true; shift ;;
      -h|--help) sed -n '2,5p' "${BASH_SOURCE[0]}"; return 0 ;;
      *) echo "unknown $1" >&2; return 2 ;;
    esac
  done

  if ! command -v node >/dev/null 2>&1; then
    echo "warning: Node.js is not installed or not on PATH." >&2
    echo "warning: skeinlet needs Node.js >= 20. Install it, then rerun this installer. Nothing was installed." >&2
    return 1
  fi
  local major
  major="$(node -p "Number(process.versions.node.split('.')[0])" 2>/dev/null || true)"
  case "$major" in
    ''|*[!0-9]*)
      echo "warning: node is on PATH but its version could not be read." >&2
      echo "warning: skeinlet needs Node.js >= 20. Nothing was installed." >&2
      return 1
      ;;
  esac
  if [ "$major" -lt 20 ]; then
    echo "warning: Node.js $(node -v 2>/dev/null || echo "$major") is older than 20." >&2
    echo "warning: skeinlet needs Node.js >= 20. Upgrade Node.js, then rerun this installer. Nothing was installed." >&2
    return 1
  fi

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
  too_broad "$HOME_DIR" && { echo "refusing $HOME_DIR" >&2; return 1; }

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
  add "$USER_HOME/.bashrc"
  add "$USER_HOME/.profile"
  add "$USER_HOME/.zshrc"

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
  reload_shell_config
}

if [ "$sourced" = 1 ]; then
  main "$@"
else
  main "$@" || exit $?
fi
