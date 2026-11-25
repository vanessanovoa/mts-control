// Backend local sin servidor. Dos usos:
//   - Modo desarrollo (?dev): usuarios de prueba por rol, datos solo en memoria.
//   - Modo local (MVP en GitHub Pages, sin Supabase): un único usuario administrador y las visitas
//     guardadas en localStorage, de modo que sobreviven a recargar la página pero NO salen del navegador.

const USUARIOS_DEV = {
  "admin@dev.local": { rol: "admin", nombre: "Admin Dev" },
  "auditor@dev.local": { rol: "auditor", nombre: "Auditor Dev" },
  "revisor@dev.local": { rol: "revisor", nombre: "Revisor Dev" },
};

const CLAVE = "mts-control:visitas:v1";

const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "[]"); } catch { return []; } };
const escribir = (v) => {
  try { localStorage.setItem(CLAVE, JSON.stringify(v)); return true; } catch { return false; }
};

/**
 * @param {{persistir?: boolean}} opciones persistir=true guarda las visitas en localStorage.
 */
export function crearBackendMemoria({ persistir = false } = {}) {
  let visitas = persistir ? leer() : [];
  let perfil = null;
  const guardar = () => { if (persistir && !escribir(visitas)) throw new Error("No hay espacio en el navegador para guardar más visitas."); };

  return {
    nombre: persistir ? "local" : "memoria",
    persistente: persistir,

    /** En dev se acepta cualquier contraseña; el correo define el rol (por defecto admin). */
    async iniciarSesion(email) {
      const u = USUARIOS_DEV[String(email).trim().toLowerCase()] || { rol: "admin", nombre: "Usuario Dev" };
      perfil = { email, rol: u.rol, nombre: u.nombre };
      return perfil;
    },
    /** Modo local: entra directo como administrador, sin pantalla de login. */
    async sesionLocal() {
      perfil = { email: "Modo local", rol: "admin", nombre: "Modo local" };
      return perfil;
    },
    async cerrarSesion() { perfil = null; },
    async sesionActual() { return perfil; },

    async listarVisitas() { return visitas.slice(); },
    async guardarVisitas(lote) {
      const mapa = new Map(visitas.map((v) => [v.id, v]));
      (lote || []).forEach((v) => mapa.set(v.id, v));
      visitas = Array.from(mapa.values());
      guardar();
      return visitas.length;
    },
    async eliminarVisita(id) { visitas = visitas.filter((v) => v.id !== id); guardar(); },
    async borrarTodo() { visitas = []; guardar(); },
  };
}
