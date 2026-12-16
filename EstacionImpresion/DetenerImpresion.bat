@echo off
powershell.exe -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.CommandLine -like '*ImpresionSilenciosa.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"
echo Servicio de impresion silenciosa detenido.
pause
