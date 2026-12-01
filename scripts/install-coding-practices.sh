#!/bin/sh
# 下载覆盖当前目录的 CODING_PRACTICES.md，并在 AGENTS.md / CLAUDE.md 首行引入 @CODING_PRACTICES.md。
set -eu

URL="${CODING_PRACTICES_URL:-https://raw.githubusercontent.com/qiaozhu/skills/main/CODING_PRACTICES.md}"
REF_LINE='@CODING_PRACTICES.md'
TMP_FILES=''

cleanup() {
  for tmp in $TMP_FILES; do
    rm -f "$tmp"
  done
}
trap cleanup EXIT HUP INT TERM

# 先下载到临时文件再原子替换，避免网络失败时破坏现有 CODING_PRACTICES.md。
tmp_doc=$(mktemp ./CODING_PRACTICES.md.XXXXXX)
TMP_FILES="$TMP_FILES $tmp_doc"
curl -fsSL -o "$tmp_doc" "$URL"
mv "$tmp_doc" CODING_PRACTICES.md

for file in AGENTS.md CLAUDE.md; do
  if [ ! -f "$file" ]; then
    printf '%s\n' "$REF_LINE" > "$file"
    continue
  fi

  first_line=$(head -n 1 "$file" | tr -d '\r')
  if [ "$first_line" != "$REF_LINE" ]; then
    tmp_file=$(mktemp "./${file}.XXXXXX")
    TMP_FILES="$TMP_FILES $tmp_file"
    {
      printf '%s\n' "$REF_LINE"
      cat "$file"
    } > "$tmp_file"
    mv "$tmp_file" "$file"
  fi
done
