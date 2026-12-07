#!/usr/bin/env bash
# Mở Xưởng phim (chạy thẳng trên máy — bản v2 không còn chạy bằng Docker):
#   bash start.sh            lần đầu tự cài phần mềm còn thiếu (bash setup.sh), rồi mở trang web
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
PORT="${PORT:-4730}"
URL="http://localhost:$PORT"
say() { printf '\n\033[1;33m▶ %s\033[0m\n' "$*"; }
has() { command -v "$1" >/dev/null 2>&1; }
open_url() { (sleep 2; if has open; then open "$URL"; elif has xdg-open; then xdg-open "$URL" >/dev/null 2>&1; elif has wslview; then wslview "$URL"; fi) & }

# Cổng đang bận: Xưởng phim đã mở sẵn (có thể đang dựng dở — không dừng nó)
if curl -fsS "$URL/api/job" >/dev/null 2>&1; then
  if curl -fsS "$URL/api/job" | grep -q '"status":"\(running\|stopping\)"'; then
    echo "Xưởng phim đang chạy một việc (dựng phim / viết kịch bản) ở $URL."
  else
    echo "Xưởng phim đang mở sẵn ở $URL."
  fi
  open_url; exit 0
fi
if ! node tools/doctor.mjs >/dev/null 2>&1; then
  say "Máy chưa cài đủ — chạy bash setup.sh (lần đầu 10–20 phút)"
  bash setup.sh
fi
say "Mở Xưởng phim: $URL  (dừng: Ctrl+C)"
open_url
exec node tools/web/server.mjs
