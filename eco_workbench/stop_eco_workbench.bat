@echo off
cd /d "%~dp0"
if exist "data\server.pid" (
    set /p ECO_PID=<data\server.pid
    taskkill /PID %ECO_PID% /F >nul 2>&1
    del /q "data\server.pid" >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
echo Servidor eco_workbench encerrado.
