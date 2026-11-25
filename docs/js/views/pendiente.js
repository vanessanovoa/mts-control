// Vista provisoria para las secciones que se construyen en fases posteriores.
import { esc, ico } from "../util.js";

/** Dibuja un aviso "en construcción" indicando la fase del plan en la que se implementa. */
export function montarPendiente(contenedor, { titulo, fase, detalle }) {
  contenedor.innerHTML = `<div class="card vacio">
    <div class="vacio-ico">${ico("hourglass", "xl")}</div>
    <h2>${esc(titulo)}</h2>
    <p>${esc(detalle)}</p>
    <p class="muted">Se implementa en la <b>${esc(fase)}</b> del plan.</p>
  </div>`;
}
