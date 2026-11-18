@echo off
title LocalBizConnect - MongoDB Community Server
echo ========================================================
echo  Starting MongoDB Community Server (v7.0.14)
echo  Port: 27017
echo  Data Directory: C:\mongodb\data\db
echo ========================================================

if not exist "C:\mongodb\data\db" (
    echo Creating data directory C:\mongodb\data\db...
    mkdir "C:\mongodb\data\db"
)

"C:\mongodb\MongoDB\Server\7.0\bin\mongod.exe" --dbpath "C:\mongodb\data\db"
pause
