@echo off
cd /d "%~dp0"
echo Iniciando eco_workbench em segundo plano e abrindo http://127.0.0.1:8000 ...
wscript //nologo "%~dp0start_eco_workbench.vbs"
