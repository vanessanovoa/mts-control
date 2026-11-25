// Backend en memoria para el modo desarrollo (?dev).
// Permite probar toda la interfaz sin internet ni credenciales de Supabase.
// Los datos viven solo mientras la pestaña está abierta.

const USUARIOS_DEV = {
  "admin@dev.local":   { rol: "admin",   nombre: "Admin Dev" },
  "auditor@dev.local": { rol: "auditor", nombre: "Auditor Dev" },
  "revisor@dev.local": { rol: "revisor", nombre: "Revisor Dev" },
};

export function crearBackendMemoria() {
  let visitas = [];
  let perfil = null;

  return {
    nombre: "memoria",

    /** En dev se acepta cualquier contraseña; el correo define el rol (por defecto admin). */
    async iniciarSesion(email) {
      const u = USUARIOS_DEV[String(email).trim().toLowerCase()] || { rol: "admin", nombre: "Usuario Dev" };
      perfil = { email, rol: u.rol, nombre: u.nombre };
      return perfil;
    },
    async cerrarSesion() { perfil = null; },
    async sesionActual() { return perfil; },

    async listarVisitas() { return visitas.slice(); },
    async guardarVisitas(lote) {
      const mapa = new Map(visitas.map((v) => [v.id, v]));
      (lote || []).forEach((v) => mapa.set(v.id, v));
      visitas = Array.from(mapa.values());
      return visitas.length;
    },
    async eliminarVisita(id) { visitas = visitas.filter((v) => v.id !== id); },
  };
}
