// Listado completo de visitas (comparte filtros y búsqueda con el dashboard) + ficha lateral.
import { st } from "../estado.js";
import { estadoCumplimiento } from "../rules.js";
import { $, esc } from "../util.js";
import { montarTabla } from "./tabla.js";

const ESTADOS = [["", "Todas"], ["alto", "Excelente"], ["medio", "Regular"], ["crit", "Críticas"]];
const COLORES = { alto: "#15803D", medio: "#B45309", crit: "#DC2626" };

const hayFiltros = () => Object.entries(st.filtros).some(([k, v]) => v && k !== "estado");

export function montarVisitas(contenedor) {
  contenedor.innerHTML = `<div class="card">
    <div class="card-head wrap">
      <div><h2>Inspecciones registradas</h2><p class="muted" id="vis-info"></p></div>
      <div class="chips" id="vis-chips"></div>
    </div>
    <div id="vis-aviso"></div>
    <div id="vis-tabla"></div></div>`;
  const tabla = montarTabla($("vis-tabla"));

  function refrescar() {
    const lista = st.visitasFiltradas();
    $("vis-info").textContent = `${lista.length} de ${st.visitas.length} visitas`;
    $("vis-aviso").innerHTML = hayFiltros()
      ? `<div class="banner"><span class="grow">Hay filtros activos (los mismos del Dashboard).</span><button class="btn sm" id="vis-limpiar">Limpiar filtros</button></div>` : "";
    $("vis-limpiar")?.addEventListener("click", () => { st.resetFiltros(); $("buscar").value = ""; refrescar(); });

    const base = st.filtros; st.filtros = { ...base, estado: "" };
    const todas = st.visitasFiltradas(); st.filtros = base;
    $("vis-chips").innerHTML = ESTADOS.map(([k, t]) => {
      const n = k ? todas.filter((v) => estadoCumplimiento(v.puntajes.total.porc).estado === k).length : todas.length;
      return `<button class="chip" data-e="${k}" aria-pressed="${st.filtros.estado === k}">${k ? `<i style="background:${COLORES[k]}"></i>` : ""}${esc(t)} (${n})</button>`;
    }).join("");
    $("vis-chips").querySelectorAll(".chip").forEach((b) => b.onclick = () => { st.filtros.estado = b.dataset.e; st.pagina = 1; refrescar(); });
    tabla.refrescar();
  }
  refrescar();
  return { refrescar };
}
