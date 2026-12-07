#!/bin/bash
# Đăng nhập Claude Code một lần (nút AI của Xưởng phim v2): gõ /login trong cửa sổ này, xong gõ /exit.
D=/Users/Shared/XuongPhimV2
export PATH="$D/runtime/claude/bin:$D/runtime/node/bin:$D/bin:$PATH"
cd "$D" || exit 1
echo "Gõ /login rồi làm theo hướng dẫn trên trình duyệt. Xong gõ /exit để đóng."
claude
