// MTS Control · punto de entrada: sesión, menú lateral por rol y enrutador por hash.
//
// Modos de funcionamiento:
//   ?dev            -> usuarios de prueba por rol, datos en memoria (se pierden al recargar).
//   sin Supabase    -> "modo local": entra directo como administrador y guarda en este navegador.
//   con Supabase    -> login real (se conecta en la Fase 3).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { st } from "./estado.js";
import { puede, ROLES } from "./permisos.js";
import { $, esc, ico, iniciales, toast, conBoton } from "./util.js";
import { crearBackendMemoria } from "./backend/memoria.js";
import { montarPendiente } from "./views/pendiente.js";
import { dibujarDashboard } from "./views/dashboard.js";
import { montarVisitas } from "./views/visitas.js";
import { montarImportar } from "./views/importar.js";
import { exportarExcel, exportarPDF } from "./report.js";

const MODO_DEV = new URLSearchParams(location.search).has("dev");
const HAY_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const MODO_LOCAL = !MODO_DEV && !HAY_SUPABASE;

/** Secciones del menú. `accion` es el permiso requerido (null = todos los roles). */
const RUTAS = [
  { id: "dashboard", titulo: "Dashboard", icono: "layout-dashboard", accion: "ver" },
  { id: "visitas", titulo: "Visitas", icono: "file-text", accion: "ver" },
  { id: "importar", titulo: "Importar", icono: "upload", accion: "importar" },
  { id: "usuarios", titulo: "Usuarios", icono: "user-cog", accion: "gestionarUsuarios", fase: "Fase 3", detalle: "Gestión de usuarios y roles mediante la Edge Function usuarios-admin." },
  { id: "cuenta", titulo: "Mi cuenta", icono: "lock", accion: null, fase: "Fase 3", detalle: "Cambio de contraseña del usuario actual." },
];

const rutasVisibles = () => RUTAS.filter((r) => {
  if (MODO_LOCAL && (r.id === "usuarios" || r.id === "cuenta")) return false; // requieren Supabase
  return !r.accion || puede(st.perfil?.rol, r.accion);
});

/* ---------- Sesión ---------- */

function crearBackend() {
  if (MODO_DEV) return crearBackendMemoria();
  if (MODO_LOCAL) return crearBackendMemoria({ persistir: true });
  return null; // Supabase real: Fase 3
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
  $("salir").hidden = MODO_LOCAL;
  $("banner-local").hidden = !MODO_LOCAL;
  $("btn-export-pdf").hidden = !puede(p.rol, "exportar");
  $("btn-export-excel").hidden = !puede(p.rol, "exportar");
  dibujarMenu();
  enrutar();
}

async function entrar(email, clave) {
  if (!st.backend) throw new Error("Supabase todavía no está conectado. Usá el modo desarrollo agregando ?dev a la dirección.");
  st.perfil = await st.backend.iniciarSesion(email, clave);
  st.setVisitas(await st.backend.listarVisitas());
  mostrarApp();
}

async function salir() {
  await st.backend?.cerrarSesion();
  st.perfil = null;
  st.setVisitas([]);
  st.resetFiltros();
  location.hash = "";
  mostrarLogin();
}

/* ---------- Menú y enrutador ---------- */

function dibujarMenu() {
  $("nav").innerHTML = rutasVisibles()
    .map((r) => `<a href="#/${r.id}" data-ruta="${r.id}">${ico(r.icono)}${esc(r.titulo)}</a>`)
    .join("");
}

let vistaVisitas = null;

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
  const esPanel = ruta.id === "dashboard";
  $("head-actions").hidden = !(esPanel || ruta.id === "visitas");
  $("view-panel").hidden = !esPanel;
  $("view-main").hidden = esPanel;
  vistaVisitas = null;

  if (esPanel) dibujarDashboard();
  else if (ruta.id === "visitas") vistaVisitas = montarVisitas($("view-main"));
  else if (ruta.id === "importar") {
    montarImportar($("view-main"), { alImportar: () => { /* los datos nuevos se ven al volver al dashboard */ } });
  } else montarPendiente($("view-main"), { titulo: ruta.titulo, fase: ruta.fase, detalle: ruta.detalle });
  cerrarMenuMovil();
}

function cerrarMenuMovil() {
  $("side").classList.remove("open");
  $("scrim").hidden = true;
}

/** Vuelve a dibujar la vista visible cuando cambia la búsqueda global. */
function refrescarVista() {
  const id = location.hash.replace(/^#\/?/, "") || "dashboard";
  if (id === "dashboard") dibujarDashboard();
  else if (id === "visitas") vistaVisitas?.refrescar();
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

  let espera;
  $("buscar").addEventListener("input", (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => { st.filtros.busqueda = e.target.value; st.pagina = 1; refrescarVista(); }, 200);
  });

  $("btn-export-pdf").onclick = () => exportarPDF();
  $("btn-export-excel").onclick = () => exportarExcel();
  window.addEventListener("hashchange", enrutar);
}

async function iniciar() {
  enlazarEventos();
  st.backend = crearBackend();
  if (MODO_LOCAL) {
    st.perfil = await st.backend.sesionLocal();
    st.setVisitas(await st.backend.listarVisitas());
    mostrarApp();
    return;
  }
  if (MODO_DEV) {
    $("login-user").value = "admin@dev.local";
    $("login-pass").value = "dev";
    toast("Modo desarrollo: datos en memoria. Usá admin@, auditor@ o revisor@dev.local para probar roles.");
  }
  mostrarLogin();
}

iniciar();
