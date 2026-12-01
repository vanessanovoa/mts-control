/* Genera la muestra del informe PDF de la visita de campo (datos INVENTADOS).
   Uso:  node prototipo/informe/generar.cjs [--corregido]
   Usa el mismo módulo que la maqueta (informe-lib.js) y los pesos de pesos.js (que sale de
   "Relevamiento formulario.md" con generar-pesos.cjs). Escribe informe.html y lo convierte a PDF con Edge/Chrome. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const dir = __dirname;
/* informe-lib.js es un módulo universal (navegador y Node); como la raíz del repo es ESM, se carga así. */
const Informe = (() => { const m = { exports: {} }; new Function("module", "exports", fs.readFileSync(path.join(dir, "informe-lib.js"), "utf8"))(m, m.exports); return m.exports; })();
global.window = {}; require("../pesos.js"); const P = window.PESOS;
const sector = "MANT";
const aplica = i => /Todos/.test(i.s) || i.s.includes(sector);
const eppOf = P.epp_oficial.filter(aplica), eppAy = P.epp_ayudante.filter(aplica), herr = P.herramientas.filter(aplica), veh = P.vehiculo.filter(aplica);
const metodos = P.metodos;

/* ---------- 2. Datos de ejemplo (todo inventado) ---------- */
/* Con --corregido se genera la muestra de una visita corregida (versión 2). */
const CORR = process.argv.includes("--corregido");
const V = {
  id: "VCMANT-DNOR-002", empresa: "Empresa Demo Norte S.R.L.", cuit: "30-00000001-1", logoEmpresa: "DN",
  servicio: "Mantenimiento", cuadrilla: "C-12", inspector: "Inspector Demo Uno",
  fecha: "27/11/2026", hora: "14:30", direccion: "Calle Ficticia 1234", ciudad: "Villa Alta",
  sucursal: "Sucursal Centro", ra9: "RA9-000123", tension: ["BT", "MT"], /* BT, MT o las dos: se muestra separado por un guion */
  destinatarios: ["seguridad@empresa-demo-norte.example", "inspector.demo1@consultora.example", "control@consultora.example"],
  obsGeneral: "Cuadrilla organizada y con buena comunicación. Se recomienda reponer los conos de señalización de la camioneta y regularizar la documentación del ayudante nuevo antes de la próxima visita.",
};
V.corr = CORR ? { v: 2, fecha: "29/11/2026", hora: "09:15", quien: "Administrador Demo (consultora)", motivo: "Se corrigió el estado de los guantes de vaqueta de Marcos Díaz y se agregó una observación." } : null;
const codigoVer = V.id + (CORR ? " · v2" : "");
const personas = [
  { n: "Juan Pérez", dni: "10000001", rol: "Oficial", lista: "of", estado: "validado" },
  { n: "Marcos Díaz", dni: "10000005", rol: "Chofer (evaluado como oficial)", lista: "of", estado: "validado" },
  { n: "Luis Fernández", dni: "10000003", rol: "Ayudante", lista: "ay", estado: "validado" },
  { n: "Mario Gómez", dni: "10000099", rol: "Ayudante", lista: "ay", estado: "pendiente" },
];
const vehiculos = [
  { dom: "AC333CC", tipo: "Hidroelevador", marca: "Marca Z", modelo: "Modelo 3", estado: "validado" },
  { dom: "AD999DD", tipo: "Camioneta", marca: "Marca Y", modelo: "Modelo 4", estado: "bloqueado" },
];
/* Respuestas: "S"=Sí, "N"=No, "X"=N/A.  Para EPP y herramientas "SB"=Sí/Bien, "SR"=Sí/Regular, "SM"=Sí/Mal. */
const rep = (n, ex = {}) => Array.from({ length: n }, (_, i) => ex[i] || "S");
const evalMetodos = [
  { id: "MTS-06", r: rep(10, { 6: "X", 8: "N" }), obs: "El operario no usó la soga de servicio para alcanzar herramientas a la barquilla. Se lo corrigió en el momento." },
  { id: "MTS-02", r: rep(10, { 4: "N", 8: "X" }), obs: "Falta verificar el ambiente de trabajo antes de iniciar. Las puestas a tierra no se colocaron en la zona prevista." },
  { id: "MTS-10", r: rep(10, { 6: "N" }), obs: "" },
];
const eppR = {
  "Juan Pérez": rep(14, { 1: "N", 3: "SR", 12: "X", 13: "X", 8: "SB" }).map(x => x === "S" ? "SB" : x),
  "Marcos Díaz": rep(14, { 2: "SR", 6: "SM", 11: "N" }).map(x => x === "S" ? "SB" : x),
  "Luis Fernández": rep(6, { 3: "SR" }).map(x => x === "S" ? "SB" : x),
  "Mario Gómez": rep(6, { 0: "N", 1: "N", 5: "SR" }).map(x => x === "S" ? "SB" : x),
};
const obsEpp = {
  "Juan Pérez": "No se coloca la máscara facial en las tareas de maniobra.",
  "Marcos Díaz": "Guantes de vaqueta en mal estado; recomienda recambio.",
  "Luis Fernández": "", "Mario Gómez": "Sin casco ni lentes al llegar; se le entregaron en obra.",
};
const herrR = {
  AC333CC: rep(15, { 1: "X", 8: "SR", 11: "SB" }).map(x => x === "S" ? "SB" : x),
  AD999DD: rep(15, { 0: "N", 7: "SM", 9: "N", 13: "SR" }).map(x => x === "S" ? "SB" : x),
};
const vehR = { AC333CC: rep(11), AD999DD: rep(11, { 5: "N", 6: "X" }) };
const obsVeh = { AC333CC: "", AD999DD: "Faltan conos de señalización. Extintor próximo a vencer." };
const obsHerr = { AC333CC: "Pértiga acoplable con rayaduras superficiales.", AD999DD: "Escalera simple no disponible en la camioneta." };
const V2 = Object.assign({}, V, {
  sector, logo: "data:image/svg+xml;base64," + fs.readFileSync(path.join(dir, "logo-inspectia.svg")).toString("base64"),
  distribuidora: "EDEN", sucursalDesa: "Sucursal Centro", zona: "Zona A",
  pdfLink: CORR ? "informe-muestra-corregido.pdf" : "informe-muestra.pdf", nota: "Los datos de este informe son de ejemplo.",
  metodos: evalMetodos.map(m => ({ id: m.id, r: m.r, obs: m.obs })),
  personas: personas.map(p => ({ n: p.n, dni: p.dni, rol: p.rol, lista: p.lista, estado: p.estado, r: eppR[p.n], obs: obsEpp[p.n] })),
  vehiculos: vehiculos.map(v => ({ dom: v.dom, tipo: v.tipo, marca: v.marca, modelo: v.modelo, estado: v.estado, hr: herrR[v.dom], vr: vehR[v.dom], obsV: obsVeh[v.dom], obsH: obsHerr[v.dom] })),
  alertas: ["Hay personal y un vehículo sin validar en la nómina de la empresa. El vehículo AD999DD figura bloqueado: ya había sido cargado en una visita anterior y sigue pendiente. La empresa debe validarlos."],
  fotos: [1, 2, 3, 4].map(i => ({ src: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 320 210" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="210" fill="#dfe4ea"/><rect y="140" width="320" height="70" fill="#b9c2cc"/><rect x="150" y="30" width="9" height="130" fill="#6b6d70"/><rect x="118" y="46" width="73" height="6" fill="#6b6d70"/><path d="M60 150h60l8-26h38l8 26h60v14H60z" fill="#ea6a0a"/><circle cx="92" cy="168" r="11" fill="#333"/><circle cx="228" cy="168" r="11" fill="#333"/><text x="160" y="198" font-size="11" text-anchor="middle" fill="#555" font-family="Segoe UI,Arial">Foto de ejemplo ${i}</text></svg>`), txt: ["Zona de trabajo señalizada", "Hidroelevador en posición", "Operario en barquilla", "EPP del personal"][i - 1] })),
  firma: "data:image/svg+xml;utf8," + encodeURIComponent('<svg viewBox="0 0 230 62" xmlns="http://www.w3.org/2000/svg"><path d="M8 44c14-30 22-36 24-26s-14 30-6 30 18-26 28-26-4 22 4 22 14-18 22-18 0 14 8 14 16-10 26-14c-8 4-12 12-4 12s24-10 38-14" fill="none" stroke="#1d3b72" stroke-width="2" stroke-linecap="round"/></svg>'),
});
const r = Informe.render(V2, P);
const htmlF = path.join(dir, CORR ? "informe-corregido.html" : "informe.html");
fs.writeFileSync(htmlF, r.html);

/* ---------- PDF con Edge o Chrome ---------- */
const nav = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(fs.existsSync);
if (!nav) { console.log("No se encontró Edge ni Chrome; abrí informe.html y exportá a PDF."); process.exit(0); }
const pdf = path.join(dir, CORR ? "informe-muestra-corregido.pdf" : "informe-muestra.pdf");
execFileSync(nav, ["--headless", "--disable-gpu", "--no-pdf-header-footer", "--print-to-pdf=" + pdf, "file:///" + htmlF.split("\\").join("/")], { stdio: "ignore" });
console.log("Total", String(r.total.toFixed(1)).replace(".", ",") + " %", "->", pdf);
