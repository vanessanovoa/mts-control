// Dashboard analítico: filtros dimensionales, KPIs y gráficos (Chart.js).
// Todo se calcula con st.metricas(), que agrega SOLO las visitas que pasan los filtros activos.
import { st } from "../estado.js";
import { estadoCumplimiento, UMBRAL_CRITICO, METODOS_MTS } from "../rules.js";
import { $, esc, ico } from "../util.js";
import { montarTabla } from "./tabla.js";

const graficos = {};
let tabla = null;
let enlazado = false;

const ESTADOS = [["", "Todos"], ["alto", "Excelente"], ["medio", "Regular"], ["crit", "Crítico"]];
const COLOR_ESTADO = { alto: "#15803D", medio: "#B45309", crit: "#DC2626" };

const pct = (obt, asig) => (asig > 0 ? Math.round((obt / asig) * 1000) / 10 : null);
const fmtPct = (p) => (p === null || p === undefined ? "—" : `${p.toFixed(1)}%`);
const colorDe = (p) => (p === null ? "#94A3B8" : estadoCumplimiento(p).color);

/** Rellena un <select> con opciones únicas conservando la selección si sigue siendo válida. */
function poblar(sel, valores, textoTodos, actual) {
  sel.innerHTML = `<option value="">${esc(textoTodos)}</option>` +
    valores.map((v) => `<option value="${esc(v.valor ?? v)}">${esc(v.texto ?? v)}</option>`).join("");
  const existe = valores.some((v) => String(v.valor ?? v) === actual);
  sel.value = existe ? actual : "";
  return sel.value;
}

function poblarFiltros() {
  const f = st.filtros;
  f.empresa = poblar($("filtro-empresa"), st.empresas(), "Todas las empresas", f.empresa);
  f.cuadrilla = poblar($("filtro-cuadrilla"), st.cuadrillas(f.empresa), "Todas las cuadrillas", f.cuadrilla);
  f.inspector = poblar($("filtro-inspector"), st.inspectores(), "Todos los inspectores", f.inspector);
  f.sucursal = poblar($("filtro-sucursal"), st.sucursales(), "Todas las sucursales", f.sucursal);
  const usados = new Set(st.visitas.flatMap((v) => v.metodos.filter(Boolean).map((m) => m.codigo)));
  f.metodo = poblar($("filtro-metodo"),
    METODOS_MTS.filter((m) => usados.has(m.codigo)).map((m) => ({ valor: m.codigo, texto: m.nombre })),
    "Todos los métodos MTS", f.metodo);
  $("filtro-servicio").value = f.servicio;
  $("filtro-desde").value = f.desde;
  $("filtro-hasta").value = f.hasta;
  $("servicio-label").textContent = f.servicio || "Todos";
}

function enlazarFiltros() {
  const mapa = { "filtro-empresa": "empresa", "filtro-cuadrilla": "cuadrilla", "filtro-inspector": "inspector",
    "filtro-sucursal": "sucursal", "filtro-metodo": "metodo", "filtro-servicio": "servicio",
    "filtro-desde": "desde", "filtro-hasta": "hasta" };
  Object.entries(mapa).forEach(([id, clave]) => {
    $(id).addEventListener("change", (e) => {
      st.filtros[clave] = e.target.value;
      if (clave === "empresa") st.filtros.cuadrilla = ""; // las cuadrillas dependen de la empresa
      st.pagina = 1;
      dibujarDashboard();
    });
  });
  $("filtro-limpiar").onclick = () => { const b = st.filtros.busqueda; st.resetFiltros(); st.filtros.busqueda = b; dibujarDashboard(); };
}

function dibujarHero(m) {
  const p = m.totalVisitas ? m.cumplimientoGlobal : null;
  const R = 48, C = 2 * Math.PI * R;
  $("hero").innerHTML = `
    <div><small>Cumplimiento global ponderado</small>
      <div class="hero-main">
        <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="${R}" fill="none" stroke="#ffffff33" stroke-width="12"/>
          <circle cx="60" cy="60" r="${R}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"
            stroke-dasharray="${((p ?? 0) / 100) * C} ${C}" transform="rotate(-90 60 60)"/>
        </svg>
        <div><div class="hero-num">${fmtPct(p)}</div><p>Σ obtenido / Σ asignado</p></div>
      </div></div>
    <div class="hero-stats">
      <div><b>${m.totalVisitas}</b><span>Inspecciones</span></div>
      <div><b>${m.puntosObtenidos}</b><span>Puntos obtenidos</span></div>
      <div><b>${m.puntosAsignados}</b><span>Puntos posibles</span></div>
    </div>`;
}

function kpi({ icono, color, fondo, titulo, valor, barra, pie }) {
  return `<div class="kpi" style="--c:${color};--bg-c:${fondo}">
    <div class="kpi-ico">${ico(icono)}</div><span>${esc(titulo)}</span><b>${valor}</b>
    ${barra === null || barra === undefined ? "" : `<div class="bar"><i style="width:${barra}%"></i></div>`}
    <small>${pie}</small></div>`;
}

function dibujarKpis(m) {
  const tec = m.metodosStats.reduce((a, x) => ({ o: a.o + x.obtenido, s: a.s + x.asignado }), { o: 0, s: 0 });
  const ope = Object.values(m.fijosStats).reduce((a, x) => ({ o: a.o + x.obtenido, s: a.s + x.asignado }), { o: 0, s: 0 });
  const pTec = pct(tec.o, tec.s), pOpe = pct(ope.o, ope.s);
  const porServicio = m.serviciosStats.map((s) => `${esc(s.servicio)} ${s.visitas}`).join(" · ") || "Sin datos";
  $("kpis").innerHTML = [
    kpi({ icono: "file-text", color: "#1553A3", fondo: "#EEF4FC", titulo: "Total de inspecciones", valor: m.totalVisitas, pie: porServicio }),
    kpi({ icono: "triangle-alert", color: "#DC2626", fondo: "#FEE2E2", titulo: "Visitas críticas", valor: `${m.criticasCount} <em style="font-size:14px;font-style:normal;font-weight:500">(${m.criticasPorc}%)</em>`,
      barra: m.criticasPorc, pie: `Cumplimiento inferior al ${UMBRAL_CRITICO}%` }),
    kpi({ icono: "shield-check", color: colorDe(pTec), fondo: "#EEF4FC", titulo: "Métodos MTS (técnico)", valor: fmtPct(pTec), barra: pTec ?? 0,
      pie: `${tec.o} / ${tec.s} puntos de los métodos aplicados` }),
    kpi({ icono: "truck", color: colorDe(pOpe), fondo: "#EEF4FC", titulo: "Rubros operativos", valor: fmtPct(pOpe), barra: pOpe ?? 0,
      pie: `${ope.o} / ${ope.s} puntos (EPP, herramientas, vehículo)` }),
  ].join("");
}

/** Crea el gráfico la primera vez y luego solo actualiza sus datos. */
function grafico(id, tipo, etiquetas, datos, colores, opts = {}) {
  const lienzo = $(id);
  if (!lienzo || !window.Chart) return;
  const horizontal = opts.horizontal;
  const escalaPct = { min: 0, max: 100, ticks: { callback: (v) => `${v}%` }, grid: { color: "#E2E8F0" } };
  const config = {
    type: tipo,
    data: { labels: etiquetas, datasets: [{ data: datos, backgroundColor: colores, borderColor: tipo === "line" ? "#1553A3" : colores,
      borderRadius: tipo === "bar" ? 6 : 0, fill: tipo === "line", tension: 0.3, pointRadius: tipo === "line" ? 4 : 0, maxBarThickness: 34 }] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 250 },
      indexAxis: horizontal ? "y" : "x",
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => opts.tooltip ? opts.tooltip(c) : ` ${c.parsed[horizontal ? "x" : "y"]}%` } } },
      scales: horizontal ? { x: escalaPct, y: { grid: { display: false } } } : { y: escalaPct, x: { grid: { display: false } } },
    },
  };
  if (tipo === "line") config.data.datasets[0].backgroundColor = "rgba(21,83,163,.12)";
  if (graficos[id]) { graficos[id].destroy(); }
  graficos[id] = new window.Chart(lienzo, config);
}

function dibujarGraficos(m) {
  const mt = m.metodosStats;
  grafico("ch-metodos", "bar", mt.map((x) => `${x.codigo} ${x.titulo}`), mt.map((x) => x.porc ?? 0), mt.map((x) => colorDe(x.porc)), {
    horizontal: true,
    tooltip: (c) => { const x = mt[c.dataIndex]; return x.porc === null ? " Sin visitas con este método" : ` ${x.porc}% · ${x.visitasCount} visitas · ${x.obtenido}/${x.asignado} pts`; },
  });
  const em = m.empresasStats;
  grafico("ch-empresas", "bar", em.map((x) => (x.nombre.length > 26 ? x.nombre.slice(0, 25) + "…" : x.nombre)), em.map((x) => x.porc), em.map((x) => colorDe(x.porc)), {
    horizontal: true, tooltip: (c) => ` ${em[c.dataIndex].porc}% · ${em[c.dataIndex].visitas} visitas`,
  });
  const fj = Object.values(m.fijosStats);
  grafico("ch-fijos", "bar", fj.map((x) => x.label), fj.map((x) => x.porc ?? 0), fj.map((x) => colorDe(x.porc)), {
    tooltip: (c) => { const x = fj[c.dataIndex]; return x.porc === null ? " Sin datos" : ` ${x.porc}% · ${x.obtenido}/${x.asignado} pts`; },
  });
  const ev = m.evolucionStats;
  grafico("ch-evolucion", "line", ev.map((x) => x.periodo), ev.map((x) => x.porc), "#1553A3", {
    tooltip: (c) => ` ${ev[c.dataIndex].porc}% · ${ev[c.dataIndex].visitas} visitas`,
  });
}

function dibujarChipsEstado() {
  const f = st.filtros;
  const base = { ...f, estado: "" };
  const ant = st.filtros; st.filtros = base; const lista = st.visitasFiltradas(); st.filtros = ant;
  const cuenta = (e) => (e ? lista.filter((v) => estadoCumplimiento(v.puntajes.total.porc).estado === e).length : lista.length);
  $("f-estado").innerHTML = ESTADOS.map(([k, t]) =>
    `<button class="chip" data-estado="${k}" aria-pressed="${f.estado === k}">${k ? `<i style="background:${COLOR_ESTADO[k]}"></i>` : ""}${t} (${cuenta(k)})</button>`).join("");
  $("f-estado").querySelectorAll(".chip").forEach((b) => b.onclick = () => { st.filtros.estado = b.dataset.estado; st.pagina = 1; dibujarDashboard(); });
}

/** Punto de entrada: se llama al mostrar el panel y cada vez que cambia un filtro o la búsqueda. */
export function dibujarDashboard() {
  const hay = st.visitas.length > 0;
  $("vacio").hidden = hay;
  $("contenido").hidden = !hay;
  $("page-sub").textContent = hay ? `${st.visitasFiltradas().length} de ${st.visitas.length} visitas con los filtros actuales` : "";
  if (!hay) return;

  if (!enlazado) { enlazarFiltros(); tabla = montarTabla($("tabla-dash")); enlazado = true; }
  poblarFiltros();
  $("buscar").value = st.filtros.busqueda;

  const m = st.metricas();
  dibujarHero(m);
  dibujarKpis(m);
  dibujarGraficos(m);
  dibujarChipsEstado();
  $("tabla-info").textContent = `${st.visitasFiltradas().length} inspecciones coinciden con los filtros`;
  tabla.refrescar();
}
