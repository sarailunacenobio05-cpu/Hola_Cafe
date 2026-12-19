@echo off
echo Deteniendo Receptor BLE Hola Cafe...
taskkill /FI "WINDOWTITLE eq Supervisor Receptor BLE Hola Cafe*" /T /F >nul 2>&1
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*receptor_mesas.py*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
echo Listo.
pause
