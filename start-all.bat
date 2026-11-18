@echo off
title LocalBizConnect-II - Full Stack Launcher
echo ========================================================
echo  Launching LocalBizConnect-II Full Stack Application
echo  1. Starting Backend API Server (Port 5000)
echo  2. Starting MongoDB Community Server (Port 27017)
echo  3. Starting React Frontend Server (Port 5173)
echo  4. Opening Application in Browser
echo ========================================================

start "LocalBizConnect Backend" cmd /c "%~dp0start-backend.bat"
timeout /t 2 /nobreak >nul

start "LocalBizConnect Frontend" cmd /c "%~dp0start-frontend.bat"
timeout /t 3 /nobreak >nul

start http://localhost:5173
echo.
echo Application launched! You can close this launcher window.
timeout /t 3 >nul
exit
