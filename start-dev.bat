@echo off
echo Starting SureManager Development Environment...
echo.
echo 1. Installing dependencies (if needed)...
call npm install
echo.
echo 2. Starting development server...
echo    - Frontend: http://localhost:3000
echo    - Electron: Will open automatically
echo.
echo Press Ctrl+C to stop the server
echo.
call npm run dev
pause