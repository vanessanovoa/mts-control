# Visita de Campo MANT - formulario web propio

## Instalación (Windows)
1. Copiá esta carpeta a `C:\Users\usuario\Desktop\Vanessa\prueba visita campo`.
2. Necesitás Python 3.10 o superior instalado (tildar "Add Python to PATH").
3. Editá `iniciar.bat` y cambiá `ADMIN_PASSWORD` y `SECRET_KEY`.
4. Doble clic en `iniciar.bat` (la primera vez instala las librerías).

## Uso
- Formulario: http://localhost:5000/
- Administración (lista, detalle con fotos, descarga de Excel): http://localhost:5000/admin
- Desde otro dispositivo de la misma red: http://IP-DE-TU-PC:5000/ (IP con `ipconfig`).
  Si Windows pregunta por el Firewall, permitir acceso en redes privadas.

## Dónde queda todo
- `visitas.db`  -> base de datos SQLite con las respuestas.
- `fotos\<n°>\` -> fotos de cada visita (se reducen a 1600 px para ahorrar espacio).
- Resguardá esas dos cosas para tener copia de seguridad.

## Excel exportado
`/admin/exportar.xlsx` genera una hoja con las MISMAS columnas (A a SP) que la hoja
"Respuestas de formulario 4" de Google, más una columna final "ID" (VCM-GV-001...).
Así podés pegar los datos en tu libro y tus fórmulas siguen funcionando.
La columna "Fotos de Tarea" trae las rutas de las fotos en tu PC, no links de Drive.

## Para modificar el formulario
Listas desplegables, ítems de cada método, EPP, herramientas y vehículo están en
`config.json` (texto plano). Los textos de las empresas deben coincidir con los de
la hoja `datos` de tu Excel si usás BUSCARV.

## Importante
Si lo vas a publicar en internet (no solo en tu red), hay que ponerlo detrás de HTTPS
y usar un servidor de producción (waitress/gunicorn) en lugar de `python app.py`.
