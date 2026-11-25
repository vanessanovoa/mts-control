// Parser y normalizador de las planillas Excel de Visitas de Campo (Google Forms / AutoCrat).
//
// Lógica general:
//   1. Las columnas se detectan por el NOMBRE del encabezado, nunca por su posición
//      (la posición cambia entre MANT, PNT y PODA, y entre versiones del formulario).
//   2. Los puntajes se RECALCULAN desde las respuestas crudas (SI / NO / N/A) con los pesos de
//      `pesos.js`. Las celdas "puntaje1..total" de la planilla traen fórmulas rotas (por ejemplo
//      "25 / 0" o un total mayor al 100%), por eso solo se usan de respaldo cuando una planilla
//      no incluye las respuestas.
//   3. Cumplimiento = Σ puntos obtenidos / Σ puntos posibles, descontando los ítems "N/A".
import {
  normalizarMetodo, parsePuntaje, normalizarFecha, normalizarEmpresa,
  claveTexto, puntuarItems, pesosDeMetodo, pesarRubro,
} from "./rules.js";

/** Detecta el tipo de servicio por el nombre del archivo (PNT, PODA o MANT). */
export function detectarServicio(nombre = "") {
  const n = String(nombre).toUpperCase();
  if (/\bPNT\b|PERDIDAS|PÉRDIDAS/.test(n)) return "PNT";
  if (/PODA/.test(n)) return "PODA";
  if (/MANT/.test(n)) return "MANT";
  return null;
}

/** Si el nombre del archivo no alcanza, el tipo se deduce de columnas como "Merged Doc URL - VC PNT GV". */
function servicioDesdeEncabezados(headers) {
  const h = headers.map((x) => String(x)).find((x) => /merged doc|document merge/i.test(x));
  const m = h && h.match(/VC\s+(MANT|PNT|PODA)/i);
  return m ? m[1].toUpperCase() : null;
}

const capitalizar = (txt = "") => String(txt).trim().toLowerCase().split(/\s+/)
  .map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");

/** '3' / 3.0 -> '3'; vacío o "Sin número" -> 'S/N'. */
function normalizarCuadrilla(val) {
  if (val === null || val === undefined) return "S/N";
  const s = String(val).trim();
  if (!s || /sin (numero|número|nro)/i.test(s) || /^<<.*>>$/.test(s)) return "S/N";
  const num = Number(s);
  return Number.isFinite(num) ? String(Math.round(num)) : s;
}

/** Hora de Excel (fracción del día, 0.5347) -> "12:50". */
function normalizarHora(v) {
  if (v === "" || v === null || v === undefined) return "";
  const n = Number(v);
  if (Number.isFinite(n) && n >= 0 && n < 1) {
    const min = Math.round(n * 24 * 60);
    return `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  }
  return String(v).trim();
}

const texto = (v) => String(v ?? "").trim();

/**
 * Analiza los encabezados y devuelve dónde está cada dato.
 * @returns {{cols:object, pasos:object, fijos:object}}
 */
export function mapearColumnas(headers) {
  const claves = headers.map(claveTexto);
  const buscar = (fn, desde = 0) => { for (let i = desde; i < claves.length; i++) if (fn(claves[i], headers[i], i)) return i; return -1; };

  const cols = {
    empresa: buscar((k) => k === "empresa"),
    cuadrilla: buscar((k) => /^n( de)? cuadrilla$/.test(k)),
    sucursal: buscar((k) => k === "sucursal"),
    inspector: buscar((k) => k === "inspector"),
    fecha: buscar((k) => k === "fecha de visita"),
    marca: buscar((k) => k === "marca temporal"),
    hora: buscar((k) => k === "hora de visita"),
    ciudad: buscar((k) => k.startsWith("ciudad")),
    direccion: buscar((k) => k.startsWith("direccion donde")),
    tarea: buscar((k) => k.startsWith("tipo de tarea")),
    tension: buscar((k) => k === "nivel de tension"),
    oficiales: buscar((k) => k.startsWith("nombre") && k.includes("oficial")),
    ayudantes: buscar((k) => k.startsWith("nombre") && k.includes("ayudante")),
    vehiculo: buscar((k) => k.startsWith("dominio")),
    visitaId: buscar((k) => k === "id"),
    urlDoc: buscar((k) => k.startsWith("merged doc url")),
    idDoc: buscar((k) => k.startsWith("merged doc id")),
    metodo: [
      buscar((k) => k.startsWith("metodo de trabajo aplicado")),
      buscar((k) => /^seleccione 2 metodo/.test(k)),
      buscar((k) => /^seleccione 3 metodo/.test(k)),
      buscar((k) => /^seleccione 4 metodo/.test(k)),
    ],
    celda: {
      puntaje1: buscar((k) => k === "puntaje1"), puntaje2: buscar((k) => k === "puntaje2"),
      puntaje3: buscar((k) => k === "puntaje3"), puntaje4: buscar((k) => k === "puntaje4"),
      puntajeoficial: buscar((k) => k === "puntajeoficial"), puntajeayudante: buscar((k) => k === "puntajeayudante"),
      puntajeherramientas: buscar((k) => k === "puntajeherramientas"), puntajevehiculo: buscar((k) => k === "puntajevehiculo"),
      total: buscar((k) => k === "total"),
    },
  };

  // Pasos de método: "Aplicación de Método de Trabajo Seguro [3.4 Texto del paso]".
  // El slot (1..4) lo da el selector de método inmediatamente anterior; el método lo da el 2° número.
  const pasos = { 1: {}, 2: {}, 3: {}, 4: {} };
  headers.forEach((h, i) => {
    if (!/^aplicaci[oó]n de m[eé]todo/i.test(String(h).trim())) return;
    const m = String(h).match(/\[(\d+)\.(\d+)\.(\d+)\s*([^\]]*)\]/);
    if (!m) return;
    let slot = 1;
    cols.metodo.forEach((c, idx) => { if (c >= 0 && c < i) slot = idx + 1; });
    const k = Number(m[2]);
    const n = Number(m[3]);
    (pasos[slot][k] = pasos[slot][k] || []).push({ col: i, n, nombre: `${m[2]}.${n} ${m[4]}`.trim() });
  });

  // Rubros fijos: ítems "Uso de elementos de protección personal ... del oficial [Casco]", etc.
  const fijos = { oficial: [], ayudante: [], herramientas: [], vehiculo: [] };
  headers.forEach((h, i) => {
    const s = String(h).trim();
    const b = s.match(/\[([^\]]+)\]\s*$/);
    if (!b) return;
    const item = { col: i, nombre: b[1].trim() };
    if (/^row \d+$/i.test(item.nombre)) return; // columna fantasma de Google Forms
    if (/^uso de elementos de protecci[oó]n personal.*del oficial/i.test(s)) fijos.oficial.push(item);
    else if (/^uso de elementos de protecci[oó]n personal.*del ayudante/i.test(s)) fijos.ayudante.push(item);
    else if (/^herramientas\s*\[/i.test(s)) fijos.herramientas.push(item);
    else if (/^veh[ií]culo\s*\[/i.test(s)) fijos.vehiculo.push(item);
  });

  return { cols, pasos, fijos };
}

/**
 * Lee y normaliza un archivo Excel de visitas de campo.
 * @param {object} XLSX - SheetJS (window.XLSX)
 * @param {ArrayBuffer|Uint8Array} buffer - contenido binario del .xlsx
 * @param {string} nombreArchivo - nombre original, usado para deducir el tipo de servicio
 */
export function leerExcel(XLSX, buffer, nombreArchivo = "") {
  const avisos = [];
  let wb;
  try {
    wb = XLSX.read(buffer, { type: "array", cellDates: false });
  } catch (err) {
    throw new Error(`No se pudo leer "${nombreArchivo}": ${err.message || err}`);
  }

  const hojaNombre = wb.SheetNames.find((n) => /respuesta|response|formulario/i.test(n)) || wb.SheetNames[0];
  const ws = wb.Sheets[hojaNombre];
  if (!ws) throw new Error("No se encontró ninguna hoja con respuestas en el libro.");

  const matriz = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
  const headers = (matriz[0] || []).map((h) => String(h ?? "").trim());
  const servicio = detectarServicio(nombreArchivo) || servicioDesdeEncabezados(headers) || "MANT";
  if (!detectarServicio(nombreArchivo)) avisos.push(`No se pudo deducir el tipo por el nombre del archivo; se asumió ${servicio}.`);

  if (matriz.length < 2) {
    return { visitas: [], totalFilas: 0, archivo: nombreArchivo, servicio, hoja: hojaNombre, avisos: [...avisos, "La planilla no contiene filas de datos."] };
  }

  const { cols, pasos, fijos } = mapearColumnas(headers);
  if (cols.empresa < 0) avisos.push("No se encontró la columna 'Empresa'.");
  if (cols.fecha < 0 && cols.marca < 0) avisos.push("No se encontró la columna 'Fecha de Visita'.");
  if (cols.metodo[0] < 0) avisos.push("No se encontró el selector 'Método de Trabajo Aplicado - 1'.");

  const hayPasos = Object.values(pasos).some((s) => Object.keys(s).length);
  const hayFijos = Object.values(fijos).some((a) => a.length);
  if (!hayPasos) avisos.push("La planilla no trae las respuestas de los pasos; se usan los puntajes de las celdas (pueden estar mal calculados).");

  // Pesos de cada rubro fijo, resueltos una sola vez por archivo.
  const rubros = {};
  Object.entries(fijos).forEach(([rubro, items]) => {
    if (!items.length) return;
    const { pesos, sinPeso } = pesarRubro(rubro, items.map((i) => i.nombre));
    rubros[rubro] = items.map((it, idx) => ({ ...it, peso: pesos[idx] })).filter((it) => it.peso > 0);
    if (sinPeso.length) avisos.push(`Sin peso asignado en ${rubro}: ${sinPeso.join(", ")} (no suman ni restan).`);
  });

  const get = (fila, c) => (c >= 0 ? fila[c] : "");
  const sinRespuestas = {}; // sección -> cantidad de visitas donde no se completó
  const marcarSinResp = (seccion) => { sinRespuestas[seccion] = (sinRespuestas[seccion] || 0) + 1; };
  const visitas = [];
  const idsVistos = new Set();

  for (let r = 1; r < matriz.length; r++) {
    const fila = matriz[r];
    if (!fila || fila.every((c) => c === "" || c === null || c === undefined)) continue;

    const empresa = normalizarEmpresa(get(fila, cols.empresa));
    const cuadrilla = normalizarCuadrilla(get(fila, cols.cuadrilla));
    const sucursal = texto(get(fila, cols.sucursal)) || "Sin Sucursal";
    const inspector = texto(get(fila, cols.inspector)) ? capitalizar(get(fila, cols.inspector)) : "Sin Inspector";
    const fecha = normalizarFecha(get(fila, cols.fecha)) || normalizarFecha(get(fila, cols.marca)) || "";
    if (!fecha) avisos.push(`Fila ${r + 1}: sin fecha de visita válida.`);
    const hora = normalizarHora(get(fila, cols.hora));

    const fallas = [];
    const advertencias = [];

    // --- Métodos 1..4 (cada slot evalúa el método elegido en su selector) ---
    const metodos = [];
    const pm = [];
    for (let slot = 1; slot <= 4; slot++) {
      const met = normalizarMetodo(get(fila, cols.metodo[slot - 1]));
      metodos.push(met);
      let p;
      if (met && met.codigo !== "OTRO" && hayPasos) {
        const k = Number(met.codigo.slice(4));
        const pesos = pesosDeMetodo(met.codigo);
        const lista = (pasos[slot][k] || []).slice().sort((a, b) => a.n - b.n);
        p = puntuarItems(lista.map((it) => ({ respuesta: fila[it.col], peso: pesos[it.n - 1] ?? 0, nombre: it.nombre })));
        p.fallas.forEach((f) => fallas.push({ seccion: met.nombre, item: f }));
        if (p.sinRespuestas) marcarSinResp(`Método ${slot} (${met.codigo})`);
      } else if (met) {
        p = parsePuntaje(get(fila, cols.celda[`puntaje${slot}`]));
      } else {
        p = parsePuntaje("");
      }
      pm.push(p);
    }

    // --- Rubros fijos ---
    const fijo = (rubro, celda, etiqueta) => {
      let p;
      if (rubros[rubro]?.length) {
        p = puntuarItems(rubros[rubro].map((it) => ({ respuesta: fila[it.col], peso: it.peso, nombre: it.nombre })));
        p.fallas.forEach((f) => fallas.push({ seccion: etiqueta, item: f }));
        p.mal.forEach((f) => advertencias.push({ seccion: etiqueta, item: f }));
        if (p.sinRespuestas) marcarSinResp(etiqueta);
      } else {
        p = parsePuntaje(get(fila, cols.celda[celda]));
      }
      return p;
    };
    const poficial = fijo("oficial", "puntajeoficial", "EPP Oficial");
    const payudante = fijo("ayudante", "puntajeayudante", "EPP Ayudante");
    const pherramientas = fijo("herramientas", "puntajeherramientas", "Herramientas");
    const pvehiculo = fijo("vehiculo", "puntajevehiculo", "Vehículo");

    // --- Total consolidado: suma de todo lo realmente controlado (nunca supera el 100%) ---
    const partes = [...pm, poficial, payudante, pherramientas, pvehiculo];
    const obt = partes.reduce((a, p) => a + (p.vacio ? 0 : p.obtenido), 0);
    const asig = partes.reduce((a, p) => a + (p.vacio ? 0 : p.asignado), 0);
    const total = asig > 0
      ? { obtenido: obt, asignado: asig, porc: Math.round((obt / asig) * 1000) / 10, texto: `${obt} / ${asig}`, vacio: false }
      : parsePuntaje("");

    const dominio = texto(get(fila, cols.vehiculo));
    const idPlanilla = texto(get(fila, cols.visitaId));
    let id = /^VC/i.test(idPlanilla) ? idPlanilla.toUpperCase()
      : `${servicio}-${fecha}-${hora}-${empresa}-${cuadrilla}-${dominio}`.replace(/[\s/\\]+/g, "_");
    if (idsVistos.has(id)) id = `${id}-f${r + 1}`;
    idsVistos.add(id);

    visitas.push({
      id,
      archivo_origen: nombreArchivo,
      servicio, fecha, hora, empresa, cuadrilla, sucursal, inspector,
      ciudad: texto(get(fila, cols.ciudad)),
      direccion: texto(get(fila, cols.direccion)),
      tarea: texto(get(fila, cols.tarea)),
      tension: texto(get(fila, cols.tension)),
      oficiales: texto(get(fila, cols.oficiales)),
      ayudantes: texto(get(fila, cols.ayudantes)),
      vehiculo_dominio: dominio,
      url_documento: texto(get(fila, cols.urlDoc)),
      id_documento: texto(get(fila, cols.idDoc)),
      metodos,
      puntajes: {
        puntaje1: pm[0], puntaje2: pm[1], puntaje3: pm[2], puntaje4: pm[3],
        puntajeoficial: poficial, puntajeayudante: payudante,
        puntajeherramientas: pherramientas, puntajevehiculo: pvehiculo,
        total,
      },
      fallas,
      advertencias,
      // Lo que decía la planilla, solo para auditoría (se muestra en la ficha).
      total_planilla: texto(get(fila, cols.celda.total)),
    });
  }

  Object.entries(sinRespuestas).forEach(([sec, n]) =>
    avisos.push(`${sec}: sin respuestas en ${n} de ${visitas.length} visitas (no se evaluó, no suma ni penaliza).`));

  return { visitas, totalFilas: visitas.length, archivo: nombreArchivo, servicio, hoja: hojaNombre, avisos };
}
