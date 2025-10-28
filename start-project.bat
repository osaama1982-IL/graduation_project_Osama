@echo off
chcp 65001 >nul
title Weather App - Full Setup

echo ========================================
echo          Weather App Setup
echo ========================================
echo.

echo [1/3] Starting Backend Server...
cd /d "c:\Users\aboal\Desktop\irad project\irad-project-main\backend"
start "Backend Server" cmd /k "echo Backend Server Starting... && node index.js"
timeout /t 3 >nul

echo [2/3] Starting Frontend Server...
cd /d "c:\Users\aboal\Desktop\irad project\irad-project-main\frontend"
start "Frontend Server" cmd /k "echo Frontend Server Starting... && npm run dev"
timeout /t 5 >nul

echo [3/3] Opening Browser...
timeout /t 3 >nul
start http://localhost:5173/

echo.
echo ========================================
echo        Project Started Successfully!
echo ========================================
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:5173
echo ========================================
echo.
echo Press any key to exit...
pause >nul