@echo off
title LocalBizConnect - Backend API Server
echo ========================================================
echo  Starting LocalBizConnect-II Backend API Server
echo  Port: 5000
echo ========================================================
cd /d "%~dp0backend"
npm run dev
pause
