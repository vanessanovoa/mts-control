/* Lee los pesos del anexo de "Relevamiento formulario.md" y escribe prototipo/pesos.js,
   que usan la maqueta (sistema.html) y el generador del informe para calcular puntajes.
   Uso:  node prototipo/generar-pesos.cjs
   Los ítems se identifican por su texto, igual que en el formulario (catalogo.js). */
const fs = require("fs"), path = require("path");
const md = fs.readFileSync(path.join(__dirname, "..", "Relevamiento formulario.md"), "utf8");
const metodos = {};
for (const bloque of md.split(/\n(?=\*\*MTS-)/).slice(1)) {
  const cab = bloque.match(/^\*\*(MTS-\d+) (.+?)\*\*/);
  metodos[cab[1]] = { id: cab[1], nombre: cab[2], pasos: [...bloque.matchAll(/^\d+\. (.+?) · peso (\d)/gm)].map(m => ({ t: m[1], w: +m[2] })) };
}
function tabla(titulo) {
  const ini = md.indexOf("### " + titulo);
  const fin = md.indexOf("\n### ", ini + 5) > 0 ? md.indexOf("\n### ", ini + 5) : md.length;
  return md.slice(ini, fin).split("\n").filter(l => /^\| \d+ \|/.test(l)).map(l => {
    const c = l.split("|").map(s => s.trim());
    return { t: c[2], w: parseInt(c[3]), s: c[4] };
  });
}
const P = { metodos, epp_oficial: tabla("EPP del oficial"), epp_ayudante: tabla("EPP del ayudante"), herramientas: tabla("Herramientas"), vehiculo: tabla("Vehículo") };
fs.writeFileSync(path.join(__dirname, "pesos.js"), "/* Generado por generar-pesos.cjs a partir de Relevamiento formulario.md. No editar a mano. */\nwindow.PESOS = " + JSON.stringify(P, null, 1) + ";\n");
/* Control: todo ítem del catálogo del formulario debe tener peso. */
global.window = {}; require("./catalogo.js"); const C = window.CATALOGO; let falta = 0;
for (const m of C.metodos) m.items.forEach((t, i) => { if (!metodos[m.id] || !metodos[m.id].pasos[i] || metodos[m.id].pasos[i].t !== t) { falta++; console.log("Método sin coincidencia:", m.id, i + 1, t); } });
for (const k of ["epp_oficial", "epp_ayudante", "herramientas", "vehiculo"]) C[k].forEach(it => { if (!P[k].some(x => x.t === it.t)) { falta++; console.log("Sin peso:", k, it.t); } });
console.log("pesos.js escrito;", falta ? falta + " ítems sin coincidencia" : "todos los ítems del formulario tienen peso");
