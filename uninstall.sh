#!/usr/bin/env bash
# Remove skeinlet from the default or a custom home.
# Reloads ~/.bashrc, ~/.profile, or ~/.zshrc after the PATH snippet is removed.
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

reload_shell_config() {
  local shell base rc comm current
  shell="${SHELL:-/bin/bash}"
  base="$(basename "$shell")"
  case "$base" in
    zsh) ;;
    *) base="bash" ;;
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
  if [ "$base" = "$current" ] && [ -f "$rc" ]; then
    __skeinlet_source "$rc" || true
    set -euo pipefail
  fi
  hash -r 2>/dev/null || true
  [ "$sourced" = 1 ] && return 0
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
  LOCATOR="$USER_HOME/.config/skeinlet/install.json"
  WRAPPER="$USER_HOME/.local/bin/skeinlet"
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
      -h|--help) echo "uninstall.sh [--dir PATH] [--yes] [--keep-overlay]"; return 0 ;;
      *) echo "unknown $1" >&2; return 2 ;;
    esac
  done

  json() {
    local file="$1" key="$2" val=""
    if command -v node >/dev/null 2>&1; then
      val="$(node -e "const j=require('fs').readFileSync(process.argv[1],'utf8'); const o=JSON.parse(j); process.stdout.write(String(o[process.argv[2]]??''))" "$file" "$key" 2>/dev/null || true)"
    fi
    if [ -z "$val" ]; then
      val="$(sed -n "s/^[[:space:]]*\"${key}\"[[:space:]]*:[[:space:]]*\"\\([^\"]*\\)\".*/\\1/p" "$file" | head -n 1)"
    fi
    printf '%s' "$val"
  }

  HOME_DIR=""; SOURCE=""
  if [ -f "$LOCATOR" ]; then
    HOME_DIR="$(json "$LOCATOR" home)"
    SOURCE="$(json "$LOCATOR" source)"
  fi
  if [ -n "$REQUESTED_DIR" ]; then
    REQUESTED_DIR="$(CDPATH= cd -- "$REQUESTED_DIR" 2>/dev/null && pwd || echo "$REQUESTED_DIR")"
    if [ -n "$HOME_DIR" ] && [ "$REQUESTED_DIR" != "$HOME_DIR" ] && [ "$FORCE" != true ]; then
      echo "--dir does not match locator $HOME_DIR (use --force)" >&2; return 1
    fi
    HOME_DIR="${HOME_DIR:-$REQUESTED_DIR}"
  fi
  HOME_DIR="${HOME_DIR:-$USER_HOME/.skeinlet}"

  too_broad() { case "$1" in /|/root|/home|"$USER_HOME"|/mnt/d|/mnt/c) return 0 ;; *) return 1 ;; esac; }
  too_broad "$HOME_DIR" && { echo "refusing $HOME_DIR" >&2; return 1; }

  echo "Will remove home=$HOME_DIR wrapper=$WRAPPER locator=$LOCATOR"
  if [ "$YES" != true ]; then
    [ -t 0 ] || { echo "need --yes" >&2; return 1; }
    printf "Type uninstall to confirm: "; read -r c; [ "$c" = uninstall ] || return 1
  fi

  pidfile="$HOME_DIR/supervisor/server.pid"
  if [ -f "$pidfile" ]; then
    pid="$(tr -d '[:space:]' < "$pidfile" || true)"
    if [ -n "$pid" ]; then kill -TERM "$pid" 2>/dev/null || true; sleep 0.2; kill -KILL "$pid" 2>/dev/null || true; fi
    rm -f "$pidfile"
  fi
  rm -f "$WRAPPER"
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
  echo "skeinlet uninstalled"
  reload_shell_config
}

if [ "$sourced" = 1 ]; then
  main "$@"
else
  main "$@" || exit $?
fi
