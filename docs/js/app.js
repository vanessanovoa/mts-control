// MTS Control · punto de entrada: sesión, menú lateral por rol y enrutador por hash.
// Fase 1: estructura y shell. Las vistas reales se acoplan en las fases 4 a 7.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { st } from "./estado.js";
import { puede, ROLES } from "./permisos.js";
import { $, esc, ico, iniciales, toast, conBoton } from "./util.js";
import { crearBackendMemoria } from "./backend/memoria.js";
import { montarPendiente } from "./views/pendiente.js";

const MODO_DEV = new URLSearchParams(location.search).has("dev");

/** Secciones del menú. `accion` es el permiso requerido (null = todos los roles). */
const RUTAS = [
  { id: "dashboard", titulo: "Dashboard", icono: "layout-dashboard", accion: "ver", vista: "panel" },
  { id: "visitas", titulo: "Visitas", icono: "file-text", accion: "ver", fase: "Fase 5", detalle: "Listado de inspecciones con buscador, paginador y ficha lateral con los métodos aplicados." },
  { id: "importar", titulo: "Importar", icono: "upload", accion: "importar", fase: "Fase 6", detalle: "Carga masiva de planillas Excel con previsualización y validación." },
  { id: "usuarios", titulo: "Usuarios", icono: "user-cog", accion: "gestionarUsuarios", fase: "Fase 3", detalle: "Gestión de usuarios y roles mediante la Edge Function usuarios-admin." },
  { id: "cuenta", titulo: "Mi cuenta", icono: "lock", accion: null, fase: "Fase 3", detalle: "Cambio de contraseña del usuario actual." },
];

const rutasVisibles = () => RUTAS.filter((r) => !r.accion || puede(st.perfil?.rol, r.accion));

/* ---------- Sesión ---------- */

async function crearBackend() {
  if (MODO_DEV) return crearBackendMemoria();
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null; // Supabase se conecta en la Fase 3
  return null;
}

function mostrarLogin(msg = "") {
  $("shell").hidden = true;
  $("login").hidden = false;
  $("login-error").textContent = msg;
}

function mostrarApp() {
  $("login").hidden = true;
  $("shell").hidden = false;
  const p = st.perfil;
  $("avatar").textContent = iniciales(p.nombre || p.email);
  $("email").textContent = p.email;
  $("rol").textContent = ROLES[p.rol] || p.rol;
  dibujarMenu();
  enrutar();
}

async function entrar(email, clave) {
  if (!st.backend) {
    throw new Error("Supabase todavía no está configurado. Usá el modo desarrollo agregando ?dev a la dirección.");
  }
  st.perfil = await st.backend.iniciarSesion(email, clave);
  st.setVisitas(await st.backend.listarVisitas());
  mostrarApp();
}

async function salir() {
  await st.backend?.cerrarSesion();
  st.perfil = null;
  st.setVisitas([]);
  location.hash = "";
  mostrarLogin();
}

/* ---------- Menú y enrutador ---------- */

function dibujarMenu() {
  $("nav").innerHTML = rutasVisibles()
    .map((r) => `<a href="#/${r.id}" data-ruta="${r.id}">${ico(r.icono)}${esc(r.titulo)}</a>`)
    .join("");
}

function enrutar() {
  if (!st.perfil) return;
  const id = location.hash.replace(/^#\/?/, "") || "dashboard";
  const visibles = rutasVisibles();
  const ruta = visibles.find((r) => r.id === id) || visibles[0];

  document.querySelectorAll("#nav a").forEach((a) =>
    a.dataset.ruta === ruta.id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));

  $("crumb").textContent = ruta.titulo;
  $("page-title").textContent = ruta.titulo;
  $("page-sub").textContent = "";
  $("head-actions").hidden = ruta.vista !== "panel";

  const esPanel = ruta.vista === "panel";
  $("view-panel").hidden = !esPanel;
  $("view-main").hidden = esPanel;

  if (esPanel) {
    // Fase 4 dibuja KPIs y gráficos; por ahora solo se muestra el estado vacío o el contenedor.
    const hay = st.visitas.length > 0;
    $("vacio").hidden = hay;
    $("contenido").hidden = !hay;
  } else {
    montarPendiente($("view-main"), { titulo: ruta.titulo, fase: ruta.fase, detalle: ruta.detalle });
  }
  cerrarMenuMovil();
}

function cerrarMenuMovil() {
  $("side").classList.remove("open");
  $("scrim").hidden = true;
}

/* ---------- Arranque ---------- */

function enlazarEventos() {
  $("form-login").addEventListener("submit", (e) => {
    e.preventDefault();
    conBoton($("btn-login"), async () => {
      try { await entrar($("login-user").value, $("login-pass").value); }
      catch (err) { $("login-error").textContent = err.message || String(err); }
    });
  });

  $("btn-menu").onclick = () => { $("side").classList.add("open"); $("scrim").hidden = false; };
  $("scrim").onclick = cerrarMenuMovil;

  $("btn-user").onclick = (e) => { e.stopPropagation(); $("pop-user").hidden = !$("pop-user").hidden; };
  document.addEventListener("click", () => { $("pop-user").hidden = true; });
  $("salir").onclick = salir;

  $("btn-export-pdf").onclick = () => toast("La exportación a PDF se implementa en la Fase 7.");
  $("btn-export-excel").onclick = () => toast("La exportación a Excel se implementa en la Fase 7.");

  window.addEventListener("hashchange", enrutar);
}

async function iniciar() {
  enlazarEventos();
  st.backend = await crearBackend();
  if (MODO_DEV) {
    $("login-user").value = "admin@dev.local";
    $("login-pass").value = "dev";
    toast("Modo desarrollo: datos en memoria. Usá admin@, auditor@ o revisor@dev.local para probar roles.");
  }
  const previa = await st.backend?.sesionActual();
  if (previa) {
    st.perfil = previa;
    st.setVisitas(await st.backend.listarVisitas());
    mostrarApp();
  } else {
    mostrarLogin();
  }
}

iniciar();
