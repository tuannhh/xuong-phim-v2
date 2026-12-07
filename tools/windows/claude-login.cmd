@echo off
rem Dang nhap Claude Code mot lan (nut AI cua Xuong phim v2): go /login trong cua so nay, xong go /exit
set "R=%~dp0..\.."
set "PATH=%R%\runtime\claude;%R%\runtime\node;%R%\runtime\git\cmd;%R%\bin;%PATH%"
cd /d "%R%"
echo Go /login roi lam theo huong dan tren trinh duyet. Xong go /exit de dong.
claude
