@echo off
setlocal
title ICB Clean - Stop
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-server\tools\stop-icb.ps1"
set "STOP_RESULT=%ERRORLEVEL%"
rem Ask the ICB database to close cleanly, then wait for it (max 15 seconds).
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -Method Post -Headers @{'X-ICB-Local'='1'} http://127.0.0.1:8795/local/shutdown -TimeoutSec 5 | Out-Null } catch {}; for($i=0;$i -lt 15;$i++){ try { $c=New-Object Net.Sockets.TcpClient('127.0.0.1',8795); $c.Close(); Start-Sleep 1 } catch { break } }" >nul 2>nul
if not "%~1"=="--no-pause" pause
exit /b %STOP_RESULT%
