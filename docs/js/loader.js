// Parser y normalizador de archivos Excel de Visitas de Campo MTS Control.
import { normalizarMetodo, parsePuntaje, normalizarFecha, METODOS_MTS } from "./rules.js";

/**
 * Detecta el tipo de servicio a partir del nombre del archivo o contenido.
 */
export function detectarServicio(nombre = "") {
  const n = String(nombre).toUpperCase();
  if (n.includes("PNT") || n.includes("PERDIDAS")) return "PNT";
  if (n.includes("PODA")) return "PODA";
  if (n.includes("MANT") || n.includes("MANTENIMIENTO")) return "MANT";
  return "MANT";
}

/**
 * Normaliza nombres de personas e inspectores a formato Título.
 */
function capitalizar(txt = "") {
  return String(txt).trim().toLowerCase().split(/\s+/)
    .map(p => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

/**
 * Normaliza identificación de cuadrilla (ej: '3.0' -> '3', 'Sin Numero' -> 'S/N').
 */
function normalizarCuadrilla(val) {
  if (val === null || val === undefined) return "S/N";
  let s = String(val).trim();
  if (!s || s.toLowerCase().includes("sin numero") || s.toLowerCase().includes("sin nro")) return "S/N";
  const num = parseFloat(s);
  if (!isNaN(num) && String(num) === s.replace(/\.0$/, "")) {
    return String(Math.round(num));
  }
  return s.replace(/^<<|>>$/g, "").trim() || "S/N";
}

/**
 * Lee y normaliza un archivo Excel de visitas de campo.
 * @param {object} XLSX - Instancia de SheetJS (window.XLSX)
 * @param {ArrayBuffer|Uint8Array} buffer - Contenido binario del archivo
 * @param {string} nombreArchivo - Nombre original del archivo .xlsx
 */
export function leerExcel(XLSX, buffer, nombreArchivo = "") {
  const avisos = [];
  const servicio = detectarServicio(nombreArchivo);

  let wb;
  try {
    wb = XLSX.read(buffer, { type: "array", cellDates: false });
  } catch (err) {
    throw new Error(`Error al leer el archivo Excel: ${err.message || err}`);
  }

  // Buscar hoja principal de respuestas de formulario
  let hojaNombre = wb.SheetNames.find(n => /respuesta|response|formulario/i.test(n)) || wb.SheetNames[0];
  const ws = wb.Sheets[hojaNombre];
  if (!ws) throw new Error("No se encontró ninguna hoja con respuestas en el libro.");

  const matriz = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
  if (matriz.length < 2) {
    return { visitas: [], totalFilas: 0, archivo: nombreArchivo, servicio, avisos: ["La planilla no contiene filas de datos."] };
  }

  const headers = matriz[0].map(h => String(h || "").trim());

  // Mapeo inteligente de columnas
  const mapa = {
    empresa: -1,
    cuadrilla: -1,
    sucursal: -1,
    inspector: -1,
    fecha: -1,
    hora: -1,
    tarea: -1,
    tension: -1,
    oficiales: -1,
    ayudantes: -1,
    vehiculo: -1,
    url_doc: -1,
    id_doc: -1,
    metodo1: -1,
    metodo2: -1,
    metodo3: -1,
    metodo4: -1,
    puntaje1: -1,
    puntaje2: -1,
    puntaje3: -1,
    puntaje4: -1,
    puntajeoficial: -1,
    puntajeayudante: -1,
    puntajevehiculo: -1,
    puntajeherramientas: -1,
    total: -1,
  };

  headers.forEach((h, idx) => {
    const hl = h.toLowerCase();
    if (!hl) return;

    if (hl.includes("empresa") && mapa.empresa === -1) mapa.empresa = idx;
    else if (hl.includes("cuadrilla")) mapa.cuadrilla = idx;
    else if (hl.includes("sucursal") && mapa.sucursal === -1) mapa.sucursal = idx;
    else if (hl.includes("inspector") && !hl.includes("firma") && mapa.inspector === -1) mapa.inspector = idx;
    else if (hl.includes("fecha de visita") || (hl.includes("marca temporal") && mapa.fecha === -1)) mapa.fecha = idx;
    else if (hl.includes("hora de visita") && mapa.hora === -1) mapa.hora = idx;
    else if (hl.includes("tarea ejecutada") || hl.includes("tipo de tareas") && mapa.tarea === -1) mapa.tarea = idx;
    else if (hl.includes("tensión") || hl.includes("tension") && mapa.tension === -1) mapa.tension = idx;
    else if (hl.includes("oficiales") && mapa.oficiales === -1) mapa.oficiales = idx;
    else if (hl.includes("ayudantes") && mapa.ayudantes === -1) mapa.ayudantes = idx;
    else if ((hl.includes("dominio del vehículo") || hl.includes("dominio")) && mapa.vehiculo === -1) mapa.vehiculo = idx;
    else if ((hl.includes("merged doc url") || hl.includes("link to merged doc")) && mapa.url_doc === -1) mapa.url_doc = idx;
    else if ((hl.includes("merged doc id") || hl.includes("ra-9")) && mapa.id_doc === -1) mapa.id_doc = idx;

    // Métodos dinámicos (selectores 1..4, sin corchetes de preguntas)
    else if (!hl.includes("[") && (hl.includes("método de trabajo aplicado") || hl.includes("metodo de trabajo aplicado")) && mapa.metodo1 === -1) mapa.metodo1 = idx;
    else if (!hl.includes("[") && hl.includes("seleccione") && (hl.includes("2°") || hl.includes("2")) && mapa.metodo2 === -1) mapa.metodo2 = idx;
    else if (!hl.includes("[") && hl.includes("seleccione") && (hl.includes("3°") || hl.includes("3")) && mapa.metodo3 === -1) mapa.metodo3 = idx;
    else if (!hl.includes("[") && hl.includes("seleccione") && (hl.includes("4°") || hl.includes("4")) && mapa.metodo4 === -1) mapa.metodo4 = idx;

    // Puntajes
    else if (hl.includes("puntaje1")) mapa.puntaje1 = idx;
    else if (hl.includes("puntaje2")) mapa.puntaje2 = idx;
    else if (hl.includes("puntaje3")) mapa.puntaje3 = idx;
    else if (hl.includes("puntaje4")) mapa.puntaje4 = idx;
    else if (hl.includes("puntajeoficial")) mapa.puntajeoficial = idx;
    else if (hl.includes("puntajeayudante")) mapa.puntajeayudante = idx;
    else if (hl.includes("puntajevehiculo")) mapa.puntajevehiculo = idx;
    else if (hl.includes("puntajeherramientas")) mapa.puntajeherramientas = idx;
    else if (hl === "total" || hl.includes("puntaje total")) mapa.total = idx;
  });

  if (mapa.empresa === -1) avisos.push("No se encontró columna explícita de 'Empresa'.");
  if (mapa.total === -1) avisos.push("No se encontró columna 'total'. Se calculará a partir de las secciones.");

  const visitas = [];

  for (let r = 1; r < matriz.length; r++) {
    const fila = matriz[r];
    if (!fila || fila.every(c => c === "" || c === null || c === undefined)) continue;

    const empresa = String(fila[mapa.empresa] || "").trim() || "Empresa Sin Asignar";
    const cuadrilla = normalizarCuadrilla(fila[mapa.cuadrilla]);
    const sucursal = String(fila[mapa.sucursal] || "").trim() || "Sin Sucursal";
    const inspector = capitalizar(fila[mapa.inspector] || "Sin Inspector");
    const fecha = normalizarFecha(fila[mapa.fecha]) || new Date().toISOString().slice(0, 10);
    const hora = String(fila[mapa.hora] || "").trim();

    // Métodos seleccionados (1..4)
    const m1 = normalizarMetodo(fila[mapa.metodo1]);
    const m2 = normalizarMetodo(fila[mapa.metodo2]);
    const m3 = normalizarMetodo(fila[mapa.metodo3]);
    const m4 = normalizarMetodo(fila[mapa.metodo4]);
    const metodos = [m1, m2, m3, m4];

    // Puntajes
    const p1 = parsePuntaje(fila[mapa.puntaje1]);
    const p2 = parsePuntaje(fila[mapa.puntaje2]);
    const p3 = parsePuntaje(fila[mapa.puntaje3]);
    const p4 = parsePuntaje(fila[mapa.puntaje4]);
    const poficial = parsePuntaje(fila[mapa.puntajeoficial]);
    const payudante = parsePuntaje(fila[mapa.puntajeayudante]);
    const pvehiculo = parsePuntaje(fila[mapa.puntajevehiculo]);
    const pherramientas = parsePuntaje(fila[mapa.puntajeherramientas]);
    let ptotal = parsePuntaje(fila[mapa.total]);

    // Si el total de la celda es vacío, sumar todos los sectores con puntos
    if (ptotal.vacio) {
      let sumaObt = p1.obtenido + p2.obtenido + p3.obtenido + p4.obtenido + 
                    poficial.obtenido + payudante.obtenido + pvehiculo.obtenido + pherramientas.obtenido;
      let sumaAsig = p1.asignado + p2.asignado + p3.asignado + p4.asignado + 
                     poficial.asignado + payudante.asignado + pvehiculo.asignado + pherramientas.asignado;
      let porc = sumaAsig > 0 ? Math.round((sumaObt / sumaAsig) * 1000) / 10 : 0;
      ptotal = { obtenido: sumaObt, asignado: sumaAsig, porc, texto: `${sumaObt} / ${sumaAsig}`, vacio: false };
    }

    // Datos operativos complementarios
    const tarea = String(fila[mapa.tarea] || "").trim();
    const tension = String(fila[mapa.tension] || "").trim();
    const oficiales = String(fila[mapa.oficiales] || "").trim();
    const ayudantes = String(fila[mapa.ayudantes] || "").trim();
    const vehiculo = String(fila[mapa.vehiculo] || "").trim();
    const url_documento = String(fila[mapa.url_doc] || "").trim();
    const id_documento = String(fila[mapa.id_doc] || "").trim();

    // Generar ID único reproducible
    const hashId = `${servicio}-${fecha}-${empresa}-${cuadrilla}-${r}`.replace(/[\s\/\\]+/g, "_");

    visitas.push({
      id: hashId,
      archivo_origen: nombreArchivo,
      servicio,
      fecha,
      hora,
      empresa,
      cuadrilla,
      sucursal,
      inspector,
      tarea,
      tension,
      oficiales,
      ayudantes,
      vehiculo_dominio: vehiculo,
      url_documento,
      id_documento,
      metodos,
      puntajes: {
        puntaje1: p1,
        puntaje2: p2,
        puntaje3: p3,
        puntaje4: p4,
        puntajeoficial: poficial,
        puntajeayudante: payudante,
        puntajevehiculo: pvehiculo,
        puntajeherramientas: pherramientas,
        total: ptotal,
      },
    });
  }

  return {
    visitas,
    totalFilas: visitas.length,
    archivo: nombreArchivo,
    servicio,
    avisos,
  };
}
