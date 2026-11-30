/* Arma prototipo/importador.js a partir del lector de planillas de docs/js (loader.js, rules.js, pesos.js).
   Esos archivos son módulos ES y el navegador no los carga desde un archivo local, así que se juntan en un
   solo script común. El Excel sirve solo para importar el histórico (decisión vigente en AGENTS.md).
   Uso:  node prototipo/generar-importador.cjs */
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "docs", "js");
const limpio = (f) => fs.readFileSync(path.join(dir, f), "utf8")
  .replace(/^import[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
  .replace(/^export\s+/gm, "");
const out = `/* Generado por generar-importador.cjs desde docs/js (pesos, rules, loader). No editar a mano. */
window.Importador = (function () {
${["pesos.js", "rules.js", "loader.js"].map(limpio).join("\n")}
return { leerExcel, detectarServicio };
})();
`;
fs.writeFileSync(path.join(__dirname, "importador.js"), out);
console.log("importador.js escrito (" + out.length + " bytes)");
