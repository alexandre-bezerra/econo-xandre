$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$py = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
    Write-Error "Ambiente virtual .venv não encontrado em $py."
}
Write-Host "Iniciando eco_workbench · Terminal Macro-Quant & Trader em http://127.0.0.1:8000 ..." -ForegroundColor Cyan
& $py -m uvicorn app.main:app --host 127.0.0.1 --port 8000
