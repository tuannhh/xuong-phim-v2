#!/bin/bash
# Ứng dụng "Xưởng phim v2" (/Applications): bật máy chủ nếu chưa chạy rồi mở trang http://localhost:4730
D=/Users/Shared/XuongPhimV2
N="$D/runtime/node/bin/node"
URL=http://localhost:4730
if ! curl -fsS "$URL/api/job" >/dev/null 2>&1; then
  mkdir -p "$HOME/Library/Logs"
  cd "$D" || exit 1
  nohup "$N" "$D/tools/web/server.mjs" >> "$HOME/Library/Logs/xuong-phim-v2.log" 2>&1 &
  disown
  for _ in $(seq 1 60); do curl -fsS "$URL/api/job" >/dev/null 2>&1 && break; sleep 0.5; done
fi
open "$URL"
