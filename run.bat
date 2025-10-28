@echo off
chcp 65001 > nul
echo Starting Weather App...

echo [1/2] Starting Backend...
cd /d "c:\Users\aboal\Desktop\irad project\irad-project-main\backend"
start "Backend" cmd /k "echo Backend Server && node index.js"

echo [2/2] Starting Frontend...
cd /d "c:\Users\aboal\Desktop\irad project\irad-project-main\frontend"
start "Frontend" cmd /k "echo Frontend Server && npm run dev"

echo Waiting for servers to start...
timeout /t 5 > nul

echo Opening browser...
start http://localhost:5173/

echo.
echo Project started! Check the opened windows.
pause