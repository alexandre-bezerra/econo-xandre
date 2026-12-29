@echo off
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$root = '%~dp0'.TrimEnd('\');" ^
  "$vbs = Join-Path $root 'start_eco_workbench.vbs';" ^
  "$stop = Join-Path $root 'stop_eco_workbench.bat';" ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$desktop = [Environment]::GetFolderPath('Desktop');" ^
  "$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs';" ^
  "$startup = Join-Path $startMenu 'Startup';" ^
  "$s1 = $ws.CreateShortcut((Join-Path $desktop 'eco_workbench Terminal.lnk')); $s1.TargetPath = 'wscript.exe'; $s1.Arguments = '//nologo \"' + $vbs + '\"'; $s1.WorkingDirectory = $root; $s1.IconLocation = 'shell32.dll,21'; $s1.Description = 'Abrir eco_workbench Macro-Quant & Trader'; $s1.Save();" ^
  "$s2 = $ws.CreateShortcut((Join-Path $startMenu 'eco_workbench Terminal.lnk')); $s2.TargetPath = 'wscript.exe'; $s2.Arguments = '//nologo \"' + $vbs + '\"'; $s2.WorkingDirectory = $root; $s2.IconLocation = 'shell32.dll,21'; $s2.Description = 'Abrir eco_workbench Macro-Quant & Trader'; $s2.Save();" ^
  "$s3 = $ws.CreateShortcut((Join-Path $startup 'eco_workbench Server.lnk')); $s3.TargetPath = 'wscript.exe'; $s3.Arguments = '//nologo \"' + $vbs + '\" --no-browser'; $s3.WorkingDirectory = $root; $s3.IconLocation = 'shell32.dll,21'; $s3.Description = 'Inicia servidor eco_workbench automaticamente com o Windows'; $s3.Save();" ^
  "$s4 = $ws.CreateShortcut((Join-Path $startMenu 'Encerrar eco_workbench.lnk')); $s4.TargetPath = $stop; $s4.WorkingDirectory = $root; $s4.IconLocation = 'shell32.dll,27'; $s4.Save();" ^
  "$hb = Join-Path (Split-Path $root -Parent) 'eco_workbench_handbook\index.html';" ^
  "if (Test-Path $hb) { $s5 = $ws.CreateShortcut((Join-Path $desktop 'eco_workbench Handbook.lnk')); $s5.TargetPath = $hb; $s5.IconLocation = 'shell32.dll,23'; $s5.Description = 'Handbook de Trading & Curso Completo eco_workbench'; $s5.Save(); $s6 = $ws.CreateShortcut((Join-Path $startMenu 'eco_workbench Handbook.lnk')); $s6.TargetPath = $hb; $s6.IconLocation = 'shell32.dll,23'; $s6.Description = 'Handbook de Trading & Curso Completo eco_workbench'; $s6.Save(); }" ^
  "Write-Host 'Atalhos criados com sucesso: Area de Trabalho, Menu Iniciar, Handbook e Inicializacao Automatica do Windows!' -ForegroundColor Green"
