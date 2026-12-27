#!/usr/bin/env bash
# Claude 編輯檔案後，自動排版（Oxfmt）並修正 lint 問題（Oxlint）。
# Oxlint 預設多為警告，因此警告也視為問題；無法自動修正的以 exit 2 回饋給 Claude 處理。

file=$(jq -r '.tool_input.file_path // empty')
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
vp="$root/node_modules/.bin/vp"

# 只處理專案內、工具支援的檔案；尚未安裝依賴時略過
[[ "$file" == "$root"/* && -f "$file" && -x "$vp" ]] || exit 0
case "$file" in
  *.js | *.jsx | *.mjs | *.cjs | *.ts | *.tsx | *.json | *.jsonc | *.css | *.md | *.yml | *.yaml) ;;
  *) exit 0 ;;
esac

cd "$root" || exit 0
if ! output=$("$vp" check --fix --deny-warnings --no-error-on-unmatched-pattern "${file#"$root"/}" 2>&1); then
  echo "$output" >&2
  exit 2
fi
