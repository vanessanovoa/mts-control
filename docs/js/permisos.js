// Matriz de permisos por rol para MTS Control.
export const ROLES = { 
  admin: "Administrador", 
  auditor: "Auditor / Inspector", 
  revisor: "Revisor / Visualizador" 
};

const MATRIZ = {
  ver:               ["admin", "auditor", "revisor"],
  exportar:          ["admin", "auditor", "revisor"],
  importar:          ["admin", "auditor"],
  editarVisita:      ["admin", "auditor"],
  eliminarVisita:    ["admin"],
  gestionarUsuarios: ["admin"],
  gestionarAjustes:  ["admin"],
};

export const puede = (rol, accion) => !!MATRIZ[accion]?.includes(rol);
export const ACCIONES = Object.keys(MATRIZ);
