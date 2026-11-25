@echo off
REM Doble clic para arrancar el formulario. Cambiá la clave del admin acá:
set ADMIN_PASSWORD=cambiar123
set SECRET_KEY=poner-un-texto-largo-y-secreto
cd /d "%~dp0"
if not exist venv (
  python -m venv venv
  venv\Scripts\pip install -r requirements.txt
)
echo.
echo Formulario:  http://localhost:5000/
echo Admin:       http://localhost:5000/admin
echo Desde el celular (misma Wi-Fi): http://IP-DE-TU-PC:5000/   (ver IP con: ipconfig)
echo.
venv\Scripts\python app.py
pause
