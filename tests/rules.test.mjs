// Pruebas del motor de reglas (no necesitan archivos externos).
import test from "node:test";
import assert from "node:assert/strict";
import { PESOS_METODO, PESOS_RUBRO } from "../docs/js/pesos.js";
import {
  normalizarRespuesta, normalizarEmpresa, puntuarItems, parsePuntaje, pesarRubro, estadoCumplimiento,
} from "../docs/js/rules.js";

const suma = (a) => a.reduce((x, y) => x + y, 0);

test("los pesos suman los totales definidos en el plan", () => {
  const totales = [28, 29, 28, 28, 26, 28, 28, 27, 27, 26];
  Object.values(PESOS_METODO).forEach((p, i) => assert.equal(suma(p), totales[i], `MTS-${i + 1}`));
  assert.equal(suma(PESOS_RUBRO.oficial.map((x) => x[1])), 39);
  assert.equal(suma(PESOS_RUBRO.ayudante.map((x) => x[1])), 15);
  assert.equal(suma(PESOS_RUBRO.herramientas.map((x) => x[1])), 42);
  assert.equal(suma(PESOS_RUBRO.vehiculo.map((x) => x[1])), 30);
});

test("normalizarRespuesta unifica las variantes de escritura", () => {
  for (const v of ["SI", "Si", "si"]) assert.equal(normalizarRespuesta(v).r, "si");
  for (const v of ["NO", "No"]) assert.equal(normalizarRespuesta(v).r, "no");
  for (const v of ["N/A", "No Aplica", "n/a"]) assert.equal(normalizarRespuesta(v).r, "na");
  assert.deepEqual(normalizarRespuesta("SI, Mal"), { r: "si", estado: "mal" });
  assert.deepEqual(normalizarRespuesta("SI, BIen"), { r: "si", estado: "bien" });
  assert.equal(normalizarRespuesta("").r, "");
});

test("puntuarItems: SI suma, NO y vacío valen 0, N/A sale del denominador", () => {
  const items = [
    { respuesta: "SI", peso: 3 }, { respuesta: "NO", peso: 3 },
    { respuesta: "", peso: 2 }, { respuesta: "N/A", peso: 3 },
  ];
  const p = puntuarItems(items);
  assert.equal(p.obtenido, 3);
  assert.equal(p.asignado, 8); // 3 + 3 + 2, el N/A de 3 no cuenta
  assert.equal(p.porc, 37.5);
});

test("ejemplo del plan: MTS-01 vale 28 y un N/A de 3 puntos lo baja a 25", () => {
  const items = PESOS_METODO["MTS-01"].map((peso, i) => ({ respuesta: i === 0 ? "N/A" : "SI", peso }));
  const p = puntuarItems(items);
  assert.equal(p.asignado, 25);
  assert.equal(p.obtenido, 25);
  assert.equal(p.porc, 100);
});

test("un bloque sin ninguna respuesta no fue evaluado y no penaliza", () => {
  const p = puntuarItems([{ respuesta: "", peso: 3 }, { respuesta: "", peso: 2 }]);
  assert.equal(p.vacio, true);
  assert.equal(p.asignado, 0);
  assert.equal(p.porc, null);
});

test("'SI, Mal' cuenta como cumplido pero queda registrado aparte", () => {
  const p = puntuarItems([{ respuesta: "SI, Mal", peso: 3, nombre: "Casco" }, { respuesta: "SI", peso: 3 }]);
  assert.equal(p.porc, 100);
  assert.deepEqual(p.mal, ["Casco"]);
});

test("normalizarEmpresa evita duplicados por escritura distinta", () => {
  assert.equal(normalizarEmpresa("Servicios de Ing Toledo S.A."), "Servicios de Ingeniería Toledo SA");
  assert.equal(normalizarEmpresa("servicios de ingenieria toledo sa"), "Servicios de Ingeniería Toledo SA");
  assert.equal(normalizarEmpresa("CyR Servicios Eléctricos S.R.L."), "CyR Servicios Eléctricos S.R.L.");
  assert.equal(normalizarEmpresa("ZAYKA Vecchio Ing y Obras S.R.L."), "ZAYKA Vecchio Ing y Obras S.R.L.");
  assert.equal(normalizarEmpresa(""), "Empresa Sin Asignar");
  assert.equal(normalizarEmpresa("Otra Empresa SA"), "Otra Empresa SA");
});

test("parsePuntaje ignora denominador 0 (fórmula rota de la planilla)", () => {
  assert.equal(parsePuntaje("25 / 0").vacio, true);
  assert.equal(parsePuntaje("No Aplica").vacio, true);
  assert.equal(parsePuntaje("").vacio, true);
  const p = parsePuntaje("19 / 28");
  assert.equal(p.obtenido, 19);
  assert.equal(p.porc, 67.9);
});

test("pesarRubro resuelve nombres distintos del formulario", () => {
  const { pesos } = pesarRubro("vehiculo", ["Posee cedula Verde", "Posee extintor vigente", "Los limpiapalabrisas funcionan adecuadamente"]);
  assert.deepEqual(pesos, [3, 3, 3]);
  const g = pesarRubro("oficial", ["Guantes dieléctricos"]);
  assert.equal(g.pesos[0], 3);
  assert.deepEqual(g.sinPeso, []);
});

test("semáforo: crítico por debajo del 80%", () => {
  assert.equal(estadoCumplimiento(79.9).estado, "crit");
  assert.equal(estadoCumplimiento(80).estado, "medio");
  assert.equal(estadoCumplimiento(90).estado, "alto");
  assert.equal(estadoCumplimiento(null).estado, "na");
});
