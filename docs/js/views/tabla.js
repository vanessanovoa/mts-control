// Tabla de visitas con orden por columna, paginación y apertura de la ficha lateral.
import { st } from "../estado.js";
import { estadoCumplimiento } from "../rules.js";
import { esc, fmtFecha } from "../util.js";
import { abrirFicha } from "./ficha.js";

const COLUMNAS = [
  { col: "fecha", titulo: "Fecha" },
  { col: "servicio", titulo: "Servicio" },
  { col: "empresa", titulo: "Empresa" },
  { col: "cuadrilla", titulo: "Cuadrilla" },
  { col: "inspector", titulo: "Inspector" },
  { col: "sucursal", titulo: "Sucursal" },
  { col: null, titulo: "Métodos MTS" },
  { col: "total", titulo: "Cumplimiento" },
];

/**
 * Dibuja la tabla dentro de `host` y devuelve { refrescar }.
 * Lee siempre st.visitasFiltradas(), así que basta con llamar a refrescar() cuando cambian los filtros.
 */
export function montarTabla(host) {
  host.innerHTML = `<div class="tabla-wrap"><table><thead></thead><tbody></tbody></table></div>
    <div class="paginacion"><span class="muted" data-info></span>
      <div><button class="btn sm" data-prev>Anterior</button><button class="btn sm" data-next>Siguiente</button></div></div>`;
  const thead = host.querySelector("thead");
  const tbody = host.querySelector("tbody");
  const info = host.querySelector("[data-info]");
  const prev = host.querySelector("[data-prev]");
  const next = host.querySelector("[data-next]");

  function refrescar() {
    const filas = st.visitasFiltradas();
    const paginas = Math.max(1, Math.ceil(filas.length / st.porPagina));
    st.pagina = Math.min(Math.max(1, st.pagina), paginas);
    const desde = (st.pagina - 1) * st.porPagina;
    const visibles = filas.slice(desde, desde + st.porPagina);

    thead.innerHTML = `<tr>${COLUMNAS.map((c) => {
      const orden = c.col && st.orden.col === c.col ? ` aria-sort="${st.orden.desc ? "descending" : "ascending"}"` : "";
      return `<th data-col="${c.col || ""}"${orden}${c.col ? "" : ' style="cursor:default"'}>${c.titulo}</th>`;
    }).join("")}</tr>`;

    tbody.innerHTML = visibles.length ? visibles.map((v) => {
      const p = v.puntajes.total;
      const est = estadoCumplimiento(p.porc);
      const tags = v.metodos.map((m, i) => m ? `<span class="mts-tag${i ? " secundario" : ""}" title="${esc(m.nombre)}">${esc(m.codigo)}</span>` : "").join(" ");
      return `<tr class="fila-click" data-id="${esc(v.id)}">
        <td>${fmtFecha(v.fecha)}</td><td>${esc(v.servicio)}</td><td>${esc(v.empresa)}</td><td>${esc(v.cuadrilla)}</td>
        <td>${esc(v.inspector)}</td><td>${esc(v.sucursal)}</td><td>${tags || "—"}</td>
        <td><div class="score-cell"><span class="val">${p.porc === null ? "—" : p.porc.toFixed(1) + "%"} <span class="${est.badge}">${est.label}</span></span>
          <div class="prog" style="width:90px"><i style="width:${p.porc ?? 0}%;background:${est.color}"></i></div></div></td></tr>`;
    }).join("") : `<tr><td colspan="${COLUMNAS.length}" class="muted" style="text-align:center;padding:28px">No hay visitas que coincidan con los filtros.</td></tr>`;

    info.textContent = filas.length ? `${desde + 1}–${desde + visibles.length} de ${filas.length} visitas · página ${st.pagina}/${paginas}` : "0 visitas";
    prev.disabled = st.pagina <= 1;
    next.disabled = st.pagina >= paginas;
  }

  thead.addEventListener("click", (e) => {
    const th = e.target.closest("th");
    if (!th || !th.dataset.col) return;
    st.orden = { col: th.dataset.col, desc: st.orden.col === th.dataset.col ? !st.orden.desc : true };
    st.pagina = 1;
    refrescar();
  });
  tbody.addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    const v = tr && st.visitas.find((x) => x.id === tr.dataset.id);
    if (v) abrirFicha(v);
  });
  prev.onclick = () => { st.pagina--; refrescar(); };
  next.onclick = () => { st.pagina++; refrescar(); };

  return { refrescar };
}
