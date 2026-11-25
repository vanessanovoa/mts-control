// Ficha de una visita: panel lateral con datos, métodos aplicados con su % y rubros operativos.
import { abrirDrawer } from "../ui/drawer.js";
import { estadoCumplimiento } from "../rules.js";
import { esc, fmtFecha } from "../util.js";

/** Texto "19 / 28 (67.9%)" o "No Aplica" para un puntaje. */
export const textoPuntaje = (p) =>
  !p || p.vacio ? "No Aplica" : `${p.obtenido} / ${p.asignado} (${p.porc.toFixed(1)}%)`;

/** Caja con barra de progreso coloreada según el semáforo de cumplimiento. */
export function cajaPuntaje(titulo, p) {
  if (!p || p.vacio) {
    return `<div class="score-box"><div class="score-box-head"><b>${esc(titulo)}</b><span class="muted"><i>No Aplica</i></span></div></div>`;
  }
  const est = estadoCumplimiento(p.porc);
  return `<div class="score-box">
    <div class="score-box-head"><b>${esc(titulo)}</b><span style="color:${est.color}">${p.porc.toFixed(1)}%</span></div>
    <div class="score-bar-wrap"><i style="width:${p.porc}%;background:${est.color}"></i></div>
    <small class="muted">${p.obtenido} / ${p.asignado} puntos</small>
  </div>`;
}

const dato = (k, v) => `<div><small class="muted">${esc(k)}</small><div>${v ? esc(v) : "—"}</div></div>`;

export function abrirFicha(v) {
  const est = estadoCumplimiento(v.puntajes.total.porc);
  const metodos = [1, 2, 3, 4].map((i) => {
    const m = v.metodos[i - 1];
    return m ? cajaPuntaje(`Método ${i} · ${m.nombre}`, v.puntajes[`puntaje${i}`]) : cajaPuntaje(`Método ${i}`, null);
  }).join("");

  const fijos = [
    ["EPP Oficial", "puntajeoficial"], ["EPP Ayudante", "puntajeayudante"],
    ["Herramientas", "puntajeherramientas"], ["Vehículo", "puntajevehiculo"],
  ].map(([t, k]) => cajaPuntaje(t, v.puntajes[k])).join("");

  // Incumplimientos agrupados por sección.
  const grupos = {};
  (v.fallas || []).forEach((f) => (grupos[f.seccion] = grupos[f.seccion] || []).push(f.item));
  const fallas = Object.keys(grupos).length
    ? Object.entries(grupos).map(([sec, items]) =>
      `<h3>${esc(sec)}</h3><ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`).join("")
    : `<p class="muted">Sin incumplimientos registrados en los ítems evaluados.</p>`;

  const mal = (v.advertencias || []).length
    ? `<div class="banner warn"><span>Ítems marcados «SI, Mal» (se contaron como cumplidos, revisar): ${v.advertencias.map((a) => esc(a.item)).join(", ")}.</span></div>` : "";

  const planilla = v.total_planilla && v.total_planilla !== v.puntajes.total.texto
    ? `<p class="muted nota">La planilla original indicaba «${esc(v.total_planilla)}». Se recalculó desde las respuestas.</p>` : "";

  const doc = v.url_documento
    ? `<p><a href="${esc(v.url_documento)}" target="_blank" rel="noopener noreferrer">Abrir informe PDF generado</a></p>` : "";

  const html = `
    <div class="score-box" style="margin-bottom:16px">
      <div class="score-box-head"><b>Cumplimiento total de la visita</b><span style="color:${est.color}">${v.puntajes.total.porc === null ? "—" : v.puntajes.total.porc.toFixed(1) + "%"}</span></div>
      <div class="score-bar-wrap"><i style="width:${v.puntajes.total.porc ?? 0}%;background:${est.color}"></i></div>
      <small class="muted">${esc(v.puntajes.total.texto)} puntos · <span class="badge ${est.estado}">${est.label}</span></small>
    </div>
    ${planilla}${mal}
    <div class="grid-form" style="gap:12px 18px;margin-bottom:16px">
      ${dato("Servicio", v.servicio)}${dato("Fecha y hora", `${fmtFecha(v.fecha)} ${v.hora}`)}
      ${dato("Empresa", v.empresa)}${dato("Cuadrilla", v.cuadrilla)}
      ${dato("Inspector", v.inspector)}${dato("Sucursal", v.sucursal)}
      ${dato("Oficial/es", v.oficiales)}${dato("Ayudante/s", v.ayudantes)}
      ${dato("Dominio del vehículo", v.vehiculo_dominio)}${dato("Nivel de tensión", v.tension)}
      ${dato("Tarea ejecutada", v.tarea)}${dato("Dirección", [v.direccion, v.ciudad].filter(Boolean).join(", "))}
    </div>
    <h3>Métodos de trabajo evaluados</h3>
    <div class="score-metodos-grid">${metodos}</div>
    <h3>Rubros operativos</h3>
    <div class="score-fijos-grid">${fijos}</div>
    <h3>Incumplimientos detectados</h3>
    ${fallas}
    ${doc}
    <p class="muted nota" style="margin-bottom:24px">ID ${esc(v.id)} · origen ${esc(v.archivo_origen)}</p>`;

  return abrirDrawer({ titulo: `Visita ${v.id}`, subtitulo: `${esc(v.empresa)} · ${fmtFecha(v.fecha)}`, html });
}
