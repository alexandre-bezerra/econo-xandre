@echo off
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\eco_workbench Server.lnk"
if exist "%STARTUP%" (
    del /q "%STARTUP%"
    echo Inicializacao automatica com o Windows removida. Os atalhos da Area de Trabalho e Menu Iniciar foram mantidos.
) else (
    echo Inicializacao automatica ja nao estava ativa.
)
