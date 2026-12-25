@echo off
title EconQuest Web — Faculdade Portatil de Economia
cd /d "%~dp0"
echo Iniciando EconQuest Web em http://localhost:5178 ...
call npm.cmd run dev
pause
