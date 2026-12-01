#!/bin/sh
# 一站式安装入口：本地执行时直接调用同目录 install.mjs，管道（curl | sh）执行时下载到临时目录并接回终端 TTY。
set -eu

URL="${INSTALL_MJS_URL:-https://raw.githubusercontent.com/qiaozhu/skills/main/scripts/install.mjs}"
local_script="$(dirname "$0")/install.mjs"

if [ -z "${INSTALL_MJS_URL:-}" ] && [ -f "$local_script" ]; then
  target="$local_script"
else
  tmp_dir=$(mktemp -d "${TMPDIR:-/tmp}/qiaozhu-skills.XXXXXX")
  trap 'rm -rf "$tmp_dir"' EXIT HUP INT TERM
  target="$tmp_dir/install.mjs"
  curl -fsSL -o "$target" "$URL"
fi

if [ ! -t 0 ] && [ -r /dev/tty ] && [ -z "${INSTALL_NO_TTY:-}" ]; then
  node "$target" "$@" </dev/tty
else
  node "$target" "$@"
fi
