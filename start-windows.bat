@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13 or newer from https://nodejs.org, then run this again.
  pause
  exit /b 1
)
netstat -ano | findstr /r /c:":3001 .*LISTENING" /c:":4000 .*LISTENING" >nul
if not errorlevel 1 (
  echo The website is already running in another window, or another program is using port 3001 or 4000.
  echo Close that window, then run this again.
  pause
  exit /b 1
)
echo Checking packages. The first time can take a few minutes.
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo The packages did not install. Check your internet connection, then run this again.
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 12 >nul & start http://localhost:3001"
call npm run dev
pause
