@echo off
rem Cai lai / sua thanh phan cua Xuong phim v2 (ban cai bang bo cai .exe)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-installed.ps1" %*
pause
