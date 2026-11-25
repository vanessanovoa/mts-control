"""
Visita de Campo MANT - formulario web con Flask + SQLite.
Reemplaza el Google Form y guarda las respuestas (y fotos) en tu propia PC.

Ejecutar:  python app.py
Formulario: http://localhost:5000/
Admin:      http://localhost:5000/admin   (clave en la variable ADMIN_PASSWORD)
"""
import io
import json
import os
import sqlite3
from datetime import datetime
from functools import wraps
from pathlib import Path

from flask import (Flask, abort, flash, redirect, render_template, request,
                   send_file, send_from_directory, session, url_for)
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from werkzeug.utils import secure_filename

try:
    from PIL import Image, ImageOps
except ImportError:  # las fotos se guardan tal cual si no está Pillow
    Image = None

BASE = Path(__file__).resolve().parent
DB_PATH = BASE / "visitas.db"
FOTOS_DIR = BASE / "fotos"
CFG = json.load(open(BASE / "config.json", encoding="utf-8"))

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "cambiar-esta-clave-larga-y-secreta")
app.config["MAX_CONTENT_LENGTH"] = 200 * 1024 * 1024  # 200 MB por envío
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "cambiar123")

# En el Excel de Google, cada "método" ocupa 11 columnas (10 ítems + observación).
# Posición de la columna del desplegable de cada método (1°..4°) y de su bloque.
SLOT_SELECT_COL = {1: 15, 2: 126, 3: 237, 4: 348}
OPCIONES_EPP = ["SI, Bien", "SI, Regular", "SI, Mal", "NO", "N/A"]
OPCIONES_SNA = ["SI", "NO", "N/A"]
EXT_OK = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".gif"}


# ---------------------------------------------------------------- base de datos
def db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con


def init_db():
    with db() as con:
        con.execute(
            """CREATE TABLE IF NOT EXISTS visitas (
                   id INTEGER PRIMARY KEY AUTOINCREMENT,
                   creado TEXT NOT NULL,
                   empresa TEXT, fecha TEXT, inspector TEXT, sucursal TEXT,
                   datos TEXT NOT NULL,   -- todas las respuestas en JSON
                   fotos TEXT NOT NULL    -- lista JSON de archivos
               )"""
        )


def codigo(vid):
    return f"VCM-GV-{vid:03d}"


# ---------------------------------------------------------------- formulario
@app.get("/")
def formulario():
    return render_template("form.html", cfg=CFG, hoy=datetime.now().date().isoformat(),
                           opciones_epp=OPCIONES_EPP, opciones_sna=OPCIONES_SNA)


def guardar_foto(archivo, carpeta, n):
    ext = Path(secure_filename(archivo.filename or "")).suffix.lower()
    if ext not in EXT_OK:
        return None
    destino = carpeta / f"foto{n}.jpg"
    if Image is not None:
        try:
            img = Image.open(archivo.stream)
            img = ImageOps.exif_transpose(img).convert("RGB")
            img.thumbnail((1600, 1600))
            img.save(destino, "JPEG", quality=85)
            return destino.name
        except Exception:
            archivo.stream.seek(0)
    destino = carpeta / f"foto{n}{ext}"
    archivo.save(destino)
    return destino.name


@app.post("/enviar")
def enviar():
    f = request.form
    errores = []
    for campo, nombre in [("empresa", "Empresa"), ("fecha", "Fecha de visita"),
                          ("inspector", "Inspector"), ("metodo_1", "Método de trabajo aplicado - 1")]:
        if not f.get(campo):
            errores.append(nombre)
    fotos_subidas = [x for x in request.files.getlist("fotos") if x and x.filename]
    if not fotos_subidas:
        errores.append("Fotos de tarea")
    if errores:
        flash("Faltan campos obligatorios: " + ", ".join(errores))
        return render_template("form.html", cfg=CFG, hoy=f.get("fecha", ""), opciones_epp=OPCIONES_EPP,
                               opciones_sna=OPCIONES_SNA, prev=f), 400

    datos = {k: f.get(k, "").strip() for k in [
        "empresa", "cuadrilla", "oficiales", "ayudantes", "dominio", "fecha", "hora",
        "sucursal", "inspector", "ciudad", "direccion", "ra9", "tipo_tarea"]}
    datos["tension"] = f.getlist("tension")
    datos["metodos"] = {}
    for slot in (1, 2, 3, 4):
        m = f.get(f"metodo_{slot}", "")
        if not m or m == "No Aplica":
            continue
        idx = CFG["metodos"].index(m)
        datos["metodos"][str(slot)] = {
            "metodo": m,
            "items": [f.get(f"r_{slot}_{idx}_{i}", "") for i in range(10)],
            "obs": f.get(f"obs_{slot}_{idx}", "").strip(),
        }
    for clave, lista in [("epp_of", "epp_oficial"), ("epp_ay", "epp_ayudante"),
                         ("herr", "herramientas"), ("veh", "vehiculo")]:
        datos[clave] = [f.get(f"{clave}_{i}", "") for i in range(len(CFG[lista]))]
        datos[f"obs_{clave}"] = f.get(f"obs_{clave}", "").strip()

    with db() as con:
        cur = con.execute(
            "INSERT INTO visitas (creado, empresa, fecha, inspector, sucursal, datos, fotos) VALUES (?,?,?,?,?,?,?)",
            (datetime.now().isoformat(timespec="seconds"), datos["empresa"], datos["fecha"],
             datos["inspector"], datos["sucursal"], json.dumps(datos, ensure_ascii=False), "[]"))
        vid = cur.lastrowid
        carpeta = FOTOS_DIR / str(vid)
        carpeta.mkdir(parents=True, exist_ok=True)
        nombres = [n for n in (guardar_foto(a, carpeta, i) for i, a in enumerate(fotos_subidas, 1)) if n]
        con.execute("UPDATE visitas SET fotos=? WHERE id=?", (json.dumps(nombres), vid))
    return redirect(url_for("gracias", vid=vid))


@app.get("/gracias/<int:vid>")
def gracias(vid):
    return render_template("gracias.html", cod=codigo(vid))


# ---------------------------------------------------------------- admin
def login_requerido(fn):
    @wraps(fn)
    def inner(*a, **kw):
        if not session.get("admin"):
            return redirect(url_for("login", next=request.path))
        return fn(*a, **kw)
    return inner


@app.route("/admin/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        if request.form.get("clave") == ADMIN_PASSWORD:
            session["admin"] = True
            return redirect(request.args.get("next") or url_for("admin"))
        flash("Clave incorrecta")
    return render_template("login.html")


@app.get("/admin/salir")
def salir():
    session.clear()
    return redirect(url_for("formulario"))


@app.get("/admin")
@login_requerido
def admin():
    with db() as con:
        filas = con.execute("SELECT * FROM visitas ORDER BY id DESC").fetchall()
    return render_template("admin.html", filas=filas, codigo=codigo)


@app.get("/admin/visita/<int:vid>")
@login_requerido
def detalle(vid):
    with db() as con:
        fila = con.execute("SELECT * FROM visitas WHERE id=?", (vid,)).fetchone()
    if not fila:
        abort(404)
    return render_template("detalle.html", v=fila, d=json.loads(fila["datos"]),
                           fotos=json.loads(fila["fotos"]), cod=codigo(vid), cfg=CFG)


@app.get("/admin/fotos/<int:vid>/<nombre>")
@login_requerido
def foto(vid, nombre):
    return send_from_directory(FOTOS_DIR / str(vid), nombre)


# ---------------------------------------------------------------- exportar a Excel
def fila_excel(fila):
    """Arma la fila con las MISMAS columnas que la hoja de respuestas de Google (A..SP)."""
    d = json.loads(fila["datos"])
    row = [""] * 510
    row[0] = datetime.fromisoformat(fila["creado"])
    row[1], row[2], row[3], row[4], row[5] = d["empresa"], d["cuadrilla"], d["oficiales"], d["ayudantes"], d["dominio"]
    try:
        row[6] = datetime.fromisoformat(d["fecha"])
    except ValueError:
        row[6] = d["fecha"]
    row[7] = d["hora"]
    row[8], row[9], row[10], row[11] = d["sucursal"], d["inspector"], d["ciudad"], d["direccion"]
    row[12] = d["ra9"]
    row[13] = d["tipo_tarea"]
    row[14] = ", ".join(d["tension"])
    for slot, col in SLOT_SELECT_COL.items():
        info = d["metodos"].get(str(slot))
        row[col] = info["metodo"] if info else ("" if slot == 1 else "No Aplica")
        if info:
            idx = CFG["metodos"].index(info["metodo"])
            base = col + 1 + idx * 11
            for i, valor in enumerate(info["items"]):
                row[base + i] = valor
            row[base + 10] = info["obs"]
    pos = 459
    for clave, n in [("epp_of", 14), ("epp_ay", 6), ("herr", 15), ("veh", 11)]:
        for i in range(n):
            row[pos + i] = d[clave][i]
        row[pos + n] = d[f"obs_{clave}"]
        pos += n + 1
    fotos = json.loads(fila["fotos"])
    row[509] = ", ".join(str(FOTOS_DIR / str(fila["id"]) / n) for n in fotos)
    return row + [codigo(fila["id"])]


@app.get("/admin/exportar.xlsx")
@login_requerido
def exportar():
    with db() as con:
        filas = con.execute("SELECT * FROM visitas ORDER BY id").fetchall()
    wb = Workbook()
    ws = wb.active
    ws.title = "Respuestas de formulario 4"
    ws.append(CFG["encabezados"] + ["ID"])
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="305496")
        c.alignment = Alignment(wrap_text=True, vertical="top")
    for fila in filas:
        ws.append(fila_excel(fila))
    for r in ws.iter_rows(min_row=2, min_col=1, max_col=1):
        r[0].number_format = "dd/mm/yyyy hh:mm"
    for r in ws.iter_rows(min_row=2, min_col=7, max_col=7):
        r[0].number_format = "dd/mm/yyyy"
    ws.freeze_panes = "B2"
    for i in range(1, 16):
        ws.column_dimensions[get_column_letter(i)].width = 22
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return send_file(buf, as_attachment=True, download_name="Visita_de_Campo_MANT_respuestas.xlsx",
                     mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


init_db()
FOTOS_DIR.mkdir(exist_ok=True)

if __name__ == "__main__":
    # host 0.0.0.0 permite entrar desde el celular en la misma red Wi-Fi
    app.run(host="0.0.0.0", port=5000, debug=False)
