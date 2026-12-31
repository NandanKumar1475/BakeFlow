@echo off
cd /d "%~dp0"
where node >nul 2>nul || goto missing
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)" || goto missing
if not exist node_modules\esbuild (
  call npm ci || goto failed
)
call npm run build || goto failed
echo Open http://127.0.0.1:4321 in your browser
echo First-run passwords are in data\access.txt
node server.mjs
:failed
pause
exit /b
:missing
echo Install Node.js 24 LTS or newer from nodejs.org, then retry.
pause
