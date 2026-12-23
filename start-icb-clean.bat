@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required for ICB Clean.
  pause
  exit /b 1
)
rem --- ICB runs its own database on this PC (no install, no cloud) ---------------
if not exist "cloud-server\node_modules\@electric-sql\pglite" (
  echo First start: installing ICB database packages, one moment...
  pushd cloud-server
  call npm ci --omit=dev
  popd
)
if not exist "data\icb-db\PG_VERSION" (
  echo First start: creating your ICB sign-in.
  call "%~dp0reset-icb-signin.bat"
  if not exist "data\icb-db\PG_VERSION" exit /b 1
)
powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8795/healthz -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0} } catch {} ; exit 1" >nul 2>nul
if not errorlevel 1 goto backend_ready
start "ICB Backend" /min cmd /c "set ICB_LOCAL_DB=pglite&& set ICB_LOCAL_DB_DIR=%~dp0data\icb-db&& set PORT=8795&& node cloud-server\src\activity\bootstrap.js"
for /l %%N in (1,1,40) do (
  powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8795/healthz -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0} } catch {} ; exit 1" >nul 2>nul
  if not errorlevel 1 goto backend_ready
  timeout /t 1 /nobreak >nul
)
echo The ICB database did not start. Close all ICB windows and try again.
pause
exit /b 1
:backend_ready
start "ICB Clean Server" /min cmd /c "node local-server\src\index.js"
for /l %%N in (1,1,20) do (
  powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8790/api/health -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0} } catch {} ; exit 1" >nul 2>nul
  if not errorlevel 1 goto ready
  timeout /t 1 /nobreak >nul
)
echo ICB Clean did not become ready on port 8790.
pause
exit /b 1
:ready
set "CHROME_EXE="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"
rem --- open Cloud sign-in + authorized pages ticked "Open when ICB starts" -----------
rem (ICB Home, 2026-09-29: the list comes from hub.html's checkboxes)
set "START_URLS=http://127.0.0.1:8790/cloud.html?startup=1"
for /f "usebackq delims=" %%U in (`powershell -NoProfile -Command "try { ((Invoke-RestMethod -UseBasicParsing -TimeoutSec 15 http://127.0.0.1:8790/api/hub/startup-urls).urls) -join ' ' } catch { 'http://127.0.0.1:8790/cloud.html?startup=1' }"`) do set "START_URLS=%%U"
if defined CHROME_EXE start "ICB Home" "%CHROME_EXE%" !START_URLS!
if not defined CHROME_EXE for %%U in (!START_URLS!) do start "" "%%U"
endlocal
