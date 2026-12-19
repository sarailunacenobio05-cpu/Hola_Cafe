@echo off
title Supervisor Receptor BLE Hola Cafe
cd /d "%~dp0"

:ciclo
echo [%date% %time%] Iniciando receptor_mesas.py...
python receptor_mesas.py
echo [%date% %time%] El script se detuvo. Reiniciando en 5 segundos...
timeout /t 5 /nobreak >nul
goto ciclo
