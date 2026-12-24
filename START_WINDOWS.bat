@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js from https://nodejs.org first.
 pause
 exit /b
)
echo Holly and Home starts at http://localhost:3000
echo Leave this window open. Use different browser profiles to test Alex and Lilian.
start "" http://localhost:3000
node dev-server.js
pause
