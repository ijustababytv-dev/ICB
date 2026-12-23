@echo off
setlocal
title ICB - set up or reset your sign-in
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required.
  pause
  exit /b 1
)
call "%~dp0stop-icb-clean.bat" --no-pause
if not exist "cloud-server\node_modules\@electric-sql\pglite" (
  echo Installing ICB database packages, one moment...
  pushd cloud-server
  call npm ci --omit=dev
  popd
)
echo.
echo Choose your ICB sign-in. You will SEE what you type - that is fine, it stays on this PC.
echo.
set "ICB_ACCOUNT_USERNAME="
set "ICB_ACCOUNT_PASSWORD="
set /p ICB_ACCOUNT_USERNAME=Sign-in name (press Enter for ijustababytv): 
if not defined ICB_ACCOUNT_USERNAME set "ICB_ACCOUNT_USERNAME=ijustababytv"
set /p ICB_ACCOUNT_PASSWORD=Password (at least 8 characters, then press Enter): 
echo.
node cloud-server\tools\local-setup.js --rotate
set "SETUP_RESULT=%ERRORLEVEL%"
set "ICB_ACCOUNT_PASSWORD="
echo.
if "%SETUP_RESULT%"=="0" echo Done. Now start ICB with start-icb-clean.bat.
pause
exit /b %SETUP_RESULT%
