// Prueba del parser contra los Excel reales de muestra. `source/` no se versiona (puede tener datos
// de personas), así que si no está en el equipo la prueba se omite.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { leerExcel } from "../docs/js/loader.js";

const require = createRequire(import.meta.url);
// SheetJS es un script UMD: con "type": "module" Node no lo trata como CommonJS, así que se evalúa a mano.
const XLSX = (() => {
  const m = { exports: {} };
  const codigo = fs.readFileSync(fileURLToPath(new URL("../docs/vendor/xlsx.full.min.js", import.meta.url)), "utf8");
  new Function("module", "exports", "require", codigo)(m, m.exports, require);
  return m.exports;
})();
const src = (n) => fileURLToPath(new URL(`../source/Visita de Campo ${n} GV.xlsx`, import.meta.url));
const hay = ["PNT", "MANT", "PODA"].every((n) => fs.existsSync(src(n)));
const opciones = { skip: hay ? false : "falta la carpeta source/ con los Excel de muestra" };

const cargar = (n) => leerExcel(XLSX, fs.readFileSync(src(n)), `Visita de Campo ${n} GV.xlsx`);

test("detecta el tipo de servicio y la cantidad de visitas", opciones, () => {
  assert.deepEqual(["PNT", "MANT", "PODA"].map((n) => [cargar(n).servicio, cargar(n).totalFilas]),
    [["PNT", 42], ["MANT", 5], ["PODA", 3]]);
});

test("MANT: los puntajes recalculados coinciden con los de la planilla", opciones, () => {
  const v = cargar("MANT").visitas[0];
  assert.deepEqual(v.metodos.map((m) => m?.codigo ?? null), ["MTS-03", "MTS-04", "MTS-07", null]);
  assert.equal(v.puntajes.puntaje1.texto, "19 / 28");
  assert.equal(v.puntajes.puntaje2.texto, "16 / 28");
  assert.equal(v.puntajes.puntaje3.texto, "12 / 28");
  assert.equal(v.puntajes.puntajeoficial.texto, "33 / 33");
  assert.equal(v.puntajes.puntajeherramientas.texto, "37 / 39");
});

test("PNT: se corrigen las fórmulas rotas (denominador 0 y total mayor al 100%)", opciones, () => {
  const v = cargar("PNT").visitas[0];
  assert.equal(v.total_planilla, "134 / 126"); // lo que decía la planilla
  assert.equal(v.puntajes.puntaje1.texto, "25 / 28"); // la planilla decía "25 / 0"
  assert.equal(v.puntajes.puntajeherramientas.texto, "34 / 42");
  assert.equal(v.puntajes.puntajevehiculo.vacio, true); // el checklist de vehículo no se completó
  assert.equal(v.cuadrilla, "3");
  assert.equal(v.id, "VCPNT-GV-001");
  assert.equal(v.fecha, "2026-01-21");
});

test("ninguna visita supera el 100% y las empresas quedan normalizadas", opciones, () => {
  const todas = ["PNT", "MANT", "PODA"].flatMap((n) => cargar(n).visitas);
  todas.forEach((v) => assert.ok(v.puntajes.total.porc <= 100, `${v.id}: ${v.puntajes.total.porc}`));
  const empresas = new Set(todas.map((v) => v.empresa));
  assert.ok(![...empresas].some((e) => /Ing Toledo S\.A\./.test(e)), "Toledo debe unificarse");
  assert.equal(new Set(todas.map((v) => v.id)).size, todas.length, "los ID deben ser únicos");
});
