// Importador de planillas Excel: arrastrar varios archivos, previsualizar y confirmar.
import { st } from "../estado.js";
import { leerExcel } from "../loader.js";
import { puede } from "../permisos.js";
import { estadoCumplimiento } from "../rules.js";
import { $, esc, ico, toast, fmtFecha } from "../util.js";
import { confirmar } from "../ui/modal.js";

/** Resumen de un archivo ya leído, para la tarjeta de previsualización. */
function resumen(res) {
  const v = res.visitas;
  const fechas = v.map((x) => x.fecha).filter(Boolean).sort();
  const criticas = v.filter((x) => estadoCumplimiento(x.puntajes.total.porc).estado === "crit").length;
  const nuevas = v.filter((x) => !st.visitas.some((e) => e.id === x.id)).length;
  return {
    total: v.length,
    nuevas,
    repetidas: v.length - nuevas,
    empresas: new Set(v.map((x) => x.empresa)).size,
    rango: fechas.length ? `${fmtFecha(fechas[0])} → ${fmtFecha(fechas.at(-1))}` : "—",
    criticas,
  };
}

export function montarImportar(contenedor, { alImportar }) {
  const puedeImportar = puede(st.perfil?.rol, "importar");
  const pendientes = []; // { res, estado: "listo" | "hecho" | "error", error }

  contenedor.innerHTML = `
    <div class="card">
      <div class="card-head"><div><h2>Importar planillas de visitas</h2>
        <p class="muted">Arrastrá uno o varios archivos .xlsx exportados de Google Forms (MANT, PNT o PODA). El tipo se detecta por el nombre del archivo.</p></div></div>
      ${puedeImportar ? `<label class="drop" id="imp-drop" tabindex="0">
        ${ico("upload", "xl")}<b>Soltá los archivos acá</b><span>o hacé clic para elegirlos</span>
        <input id="imp-input" type="file" accept=".xlsx,.xlsm" multiple hidden></label>` : `<div class="banner warn">Tu rol no permite importar archivos.</div>`}
      <div id="imp-lista" class="imp-lista"></div>
    </div>
    ${puede(st.perfil?.rol, "eliminarVisita") ? `<div class="card"><div class="card-head"><div><h2>Datos cargados</h2>
      <p class="muted" id="imp-estado"></p></div><button class="btn danger" id="imp-borrar">Borrar todas las visitas</button></div></div>` : ""}`;

  const lista = $("imp-lista");

  function dibujar() {
    lista.innerHTML = pendientes.map((p, i) => {
      if (p.estado === "error") {
        return `<div class="imp-card"><div class="imp-top"><span class="dot bad"></span><div class="info"><b>${esc(p.nombre)}</b><span class="err">${esc(p.error)}</span></div></div></div>`;
      }
      const r = p.resumen;
      const avisos = p.res.avisos.length
        ? `<details class="imp-avisos"><summary>${p.res.avisos.length} aviso(s) del análisis</summary>${p.res.avisos.map((a) => `<p class="aviso">${esc(a)}</p>`).join("")}</details>` : "";
      return `<div class="imp-card ${p.estado === "hecho" ? "hecho" : ""}">
        <div class="imp-top"><span class="dot ${p.estado === "hecho" ? "" : "load"}"></span>
          <div class="info"><b>${esc(p.nombre)}</b><span class="muted">Tipo ${esc(p.res.servicio)} · hoja «${esc(p.res.hoja)}»</span></div>
          <span class="mts-tag">${esc(p.res.servicio)}</span></div>
        <div class="imp-stats">
          <div><b>${r.total}</b><span>Visitas leídas</span></div>
          <div><b>${r.nuevas}</b><span>Nuevas</span></div>
          <div class="${r.repetidas ? "warn" : ""}"><b>${r.repetidas}</b><span>Ya cargadas (se actualizan)</span></div>
          <div><b>${r.empresas}</b><span>Empresas</span></div>
          <div class="${r.criticas ? "warn" : ""}"><b>${r.criticas}</b><span>Críticas</span></div>
        </div>
        <p class="muted nota">Fechas: ${esc(r.rango)}</p>${avisos}
        <div class="imp-acc">${p.estado === "hecho"
          ? `<span class="muted">${ico("circle-check")} Importado</span>`
          : `<button class="btn primary" data-importar="${i}" ${r.total ? "" : "disabled"}>Importar ${r.total} visitas</button>`}</div></div>`;
    }).join("");
    lista.querySelectorAll("[data-importar]").forEach((b) => b.onclick = () => importar(Number(b.dataset.importar)));
    const faltan = pendientes.filter((p) => p.estado === "listo").length;
    if (faltan > 1) lista.insertAdjacentHTML("afterbegin", `<div class="imp-acc"><button class="btn primary" id="imp-todo">Importar los ${faltan} archivos</button></div>`);
    $("imp-todo")?.addEventListener("click", async () => { for (let i = 0; i < pendientes.length; i++) if (pendientes[i].estado === "listo") await importar(i, true); aviso(); });
  }

  const aviso = () => { const n = st.visitas.length; toast(`Listo: ${n} visitas en total.`); alImportar?.(); };

  async function importar(i, silencioso = false) {
    const p = pendientes[i];
    st.agregarVisitas(p.res.visitas);
    await st.backend.guardarVisitas(p.res.visitas);
    p.estado = "hecho";
    dibujar();
    estadoDatos();
    if (!silencioso) aviso();
  }

  async function leer(archivos) {
    if (!window.XLSX) { toast("No se cargó la librería de Excel (SheetJS).", "error"); return; }
    for (const f of archivos) {
      if (!/\.xlsx?m?$/i.test(f.name)) { pendientes.push({ nombre: f.name, estado: "error", error: "Formato no soportado: usá archivos .xlsx" }); continue; }
      try {
        const res = leerExcel(window.XLSX, await f.arrayBuffer(), f.name);
        pendientes.push({ nombre: f.name, res, resumen: resumen(res), estado: "listo" });
      } catch (e) {
        pendientes.push({ nombre: f.name, estado: "error", error: e.message || String(e) });
      }
      dibujar();
    }
  }

  function estadoDatos() {
    const el = $("imp-estado");
    if (el) el.textContent = `${st.visitas.length} visitas cargadas.`;
  }

  const drop = $("imp-drop");
  if (drop) {
    const input = $("imp-input");
    drop.addEventListener("click", (e) => { if (e.target !== input) input.click(); });
    drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    input.addEventListener("change", () => { leer([...input.files]); input.value = ""; });
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", (e) => leer([...e.dataTransfer.files]));
  }

  $("imp-borrar")?.addEventListener("click", async () => {
    if (!(await confirmar("Borrar todas las visitas", "Se eliminarán las visitas cargadas en este navegador. No se puede deshacer.", "Borrar todo", true))) return;
    await st.backend.borrarTodo();
    st.setVisitas([]);
    estadoDatos();
    toast("Se borraron todas las visitas.");
    alImportar?.();
  });
  estadoDatos();
}
