/* Genera ejemplo-historico-MANT.xlsx: una planilla INVENTADA con el formato de las de Google Forms, para probar «Importar histórico».
   Uso:  node prototipo/generar-ejemplo-historico.cjs */
const path = require("path"), fs = require("fs");
/* la raíz del repo es ESM: se carga el script UMD a mano */
const XLSX = (() => { const m = { exports: {} }; new Function("module", "exports", "require", fs.readFileSync(path.join(__dirname, "vendor", "xlsx.full.min.js"), "utf8"))(m, m.exports, require); return m.exports; })();
const enc = ["Marca temporal", "ID", "Empresa", "N° de Cuadrilla", "Sucursal", "Inspector", "Fecha de Visita", "Método de Trabajo Aplicado - 1", "puntaje1", "puntajeoficial", "puntajeayudante", "puntajeherramientas", "puntajevehiculo", "total"];
const filas = [
  ["2026-09-02", "VCM-DEMO-001", "Empresa Demo Histórica S.A.", "C-01", "Sucursal Uno", "Inspector Demo", "2026-09-02", "MTS-02 Trabajo sin Tensión", "20 / 26", "30 / 39", "24 / 30", "36 / 42", "27 / 30", ""],
  ["2026-09-09", "VCM-DEMO-002", "Empresa Demo Histórica S.A.", "C-02", "Sucursal Uno", "Inspector Demo", "2026-09-09", "MTS-06 Trabajos desde Barquilla", "18 / 26", "28 / 39", "22 / 30", "30 / 42", "24 / 30", ""],
  ["2026-09-16", "VCM-DEMO-003", "Empresa Demo Histórica S.A.", "C-01", "Sucursal Dos", "Inspector Demo", "2026-09-16", "MTS-02 Trabajo sin Tensión", "24 / 26", "36 / 39", "28 / 30", "40 / 42", "30 / 30", ""],
  ["2026-09-23", "VCM-DEMO-004", "Empresa Demo Histórica S.A.", "C-03", "Sucursal Dos", "Inspector Demo", "2026-09-23", "MTS-10 Conducción con Vehículos", "13 / 26", "20 / 39", "15 / 30", "22 / 42", "18 / 30", ""],
];
const ws = XLSX.utils.aoa_to_sheet([enc, ...filas]); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Respuestas de formulario 1");
fs.writeFileSync(path.join(__dirname, "ejemplo-historico-MANT.xlsx"), XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
console.log("ejemplo-historico-MANT.xlsx escrito");
