/* Generado por generar-importador.cjs desde docs/js (pesos, rules, loader). No editar a mano. */
window.Importador = (function () {
// Pesos de cada paso y de cada ítem fijo (configuración, no lógica).
// Origen: hoja "puntaje" de la planilla de visitas (Alto = 3, Moderado = 2, Bajo = 1).
// Los totales por método son: 28, 29, 28, 28, 26, 28, 28, 27, 27 y 26; los rubros fijos
// suman EPP oficial 39, EPP ayudante 15, herramientas 42 y vehículo 30.

/** Peso de cada uno de los 10 pasos de cada método MTS (en el orden del formulario). */
const PESOS_METODO = {
  "MTS-01": [3, 3, 3, 3, 2, 3, 3, 3, 3, 2],
  "MTS-02": [3, 3, 3, 3, 2, 3, 3, 3, 3, 3],
  "MTS-03": [3, 3, 3, 3, 2, 3, 3, 3, 2, 3],
  "MTS-04": [3, 3, 3, 3, 2, 3, 3, 3, 2, 3],
  "MTS-05": [3, 3, 3, 2, 2, 3, 2, 3, 2, 3],
  "MTS-06": [3, 3, 3, 2, 3, 3, 3, 3, 2, 3],
  "MTS-07": [3, 3, 3, 2, 3, 3, 3, 2, 3, 3],
  "MTS-08": [3, 3, 3, 3, 3, 3, 2, 2, 3, 2],
  "MTS-09": [3, 3, 3, 3, 2, 3, 3, 2, 2, 3],
  "MTS-10": [3, 2, 3, 3, 2, 3, 2, 2, 3, 3],
};

/** Ítems de los rubros fijos con su peso: [nombre del ítem, peso]. */
const PESOS_RUBRO = {
  oficial: [
    ["Casco", 3],
    ["Protección facial (mascara)", 3],
    ["Protección ocular (lentes)", 3],
    ["Camisa grafa", 2],
    ["Pantalón grafa", 2],
    ["Guantes de vaqueta", 2],
    ["Guantes dieléctricos Clase 2", 3],
    ["Botín de seguridad", 3],
    ["Arnés anticaída", 3],
    ["Cabo de vida con amortiguador", 3],
    ["Cabo de amarre (corbatín)", 3],
    ["Cabo de posicionamiento", 3],
    ["Protector de brazos (cuero)", 3],
    ["Protector de piernas (cuero)", 3],
  ],
  ayudante: [
    ["Casco", 3],
    ["Protección ocular (lentes)", 3],
    ["Camisa de grafa", 2],
    ["Pantalón de grafa", 2],
    ["Guantes de vaqueta", 2],
    ["Botín de seguridad", 3],
  ],
  herramientas: [
    ["Escalera simple", 3],
    ["Escalera doble", 2],
    ["Pinza universal", 3],
    ["Pinza alicate", 3],
    ["Destornillador Philip largo", 3],
    ["Destornillador plano largo", 3],
    ["Masa con mango de madera", 2],
    ["Llave francesa", 2],
    ["Motosierra", 3],
    ["Pértiga acoplable (aislada 100 kV).", 3],
    ["Pertiga extensible (aislada 100 kV).", 3],
    ["Detector de tesnión MT", 3],
    ["Equipos de PAT N°1", 3],
    ["Equipos de PAT N°2", 3],
    ["Estrella colocación PAT", 3],
  ],
  vehiculo: [
    ["Posee VTV al dia", 3],
    ["Posee póliza de seguro", 3],
    ["Posee cedula", 3],
    ["Las luces funcionan todas", 3],
    ["Posee matafuego vigente", 3],
    ["Posee conos para la señalización", 3],
    ["Posee sirena de retroceso", 2],
    ["Los neumaticos estan en buen estado", 2],
    ["Los limpiaparabrisas funcionan adecuadamente", 3],
    ["Posee cinturón de seguridad", 3],
    ["Está ordenado y limpio", 2],
  ],
};

// Motor de reglas de cálculo, normalización y agregación de visitas MTS Control.

/** Una visita es "crítica" cuando su cumplimiento total está por debajo de este porcentaje (PDF, sección 4.2). */
const UMBRAL_CRITICO = 80;
/** A partir de este porcentaje el resultado se considera excelente. */
const UMBRAL_EXCELENTE = 90;

/** Quita acentos, pasa a minúsculas y deja solo letras y números separados por un espacio. */
const claveTexto = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Empresas contratistas conocidas. El importador las reconoce por una pista dentro del nombre,
 * así una diferencia de mayúsculas, puntos o abreviaturas no genera una empresa duplicada.
 */
const EMPRESAS = [
  { codigo: "CYR", nombre: "CyR Servicios Eléctricos S.R.L.", pistas: ["cyr servicios", "cyr"] },
  { codigo: "CMAS", nombre: "CMAS Energía SRL", pistas: ["cmas"] },
  { codigo: "DUCA", nombre: "DUCA Obras y Servicios SRL", pistas: ["duca"] },
  { codigo: "IT", nombre: "Servicios de Ingeniería Toledo SA", pistas: ["toledo"] },
  { codigo: "ZV", nombre: "ZAYKA Vecchio Ing y Obras S.R.L.", pistas: ["zayka", "vecchio"] },
];

/** Devuelve el nombre oficial de la empresa si se la reconoce; si no, el texto original limpio. */
function normalizarEmpresa(texto) {
  const original = String(texto ?? "").trim();
  if (!original) return "Empresa Sin Asignar";
  const k = claveTexto(original);
  const hit = EMPRESAS.find((e) => e.pistas.some((p) => k === p || k.includes(p)));
  return hit ? hit.nombre : original;
}

/**
 * Normaliza una respuesta de checklist.
 * Devuelve { r: "si" | "no" | "na" | "", estado: "bien" | "mal" | "" }.
 *   - "SI", "Si"            -> si
 *   - "NO", "No"            -> no
 *   - "N/A", "No Aplica"    -> na (no suma y no cuenta en el denominador)
 *   - "SI, Bien" / "SI, Mal"-> si, con el estado guardado aparte (el "Mal" no resta puntos)
 *   - vacío                 -> "" (se trata como NO dentro de un bloque evaluado)
 */
function normalizarRespuesta(valor) {
  const t = claveTexto(valor);
  if (!t) return { r: "", estado: "" };
  if (t === "n a" || t === "na" || t === "no aplica") return { r: "na", estado: "" };
  const estado = /\bmal\b/.test(t) ? "mal" : /\bbien\b/.test(t) ? "bien" : "";
  if (t === "si" || t.startsWith("si ")) return { r: "si", estado };
  if (t === "no" || t.startsWith("no ")) return { r: "no", estado: "" };
  return { r: "", estado: "" };
}

/**
 * Puntúa una lista de ítems con la regla del plan:
 *   SI suma el peso; NO o vacío suma 0; N/A suma 0 y descuenta su peso del denominador.
 *   Cumplimiento = obtenido / (total de pesos - pesos N/A).
 * @param {{respuesta:any, peso:number, nombre?:string}[]} items
 * @returns {{obtenido:number, asignado:number, porc:number|null, texto:string, vacio:boolean, fallas:string[], mal:string[]}}
 */
function puntuarItems(items) {
  let obtenido = 0, asignado = 0;
  const fallas = [], mal = [];
  // Un bloque sin NINGUNA respuesta no fue evaluado (p. ej. el checklist de vehículo que el formulario
  // agregó después): no suma ni penaliza. Con al menos una respuesta, el vacío vale 0.
  if (!items.some(({ respuesta }) => normalizarRespuesta(respuesta).r)) {
    return { obtenido: 0, asignado: 0, porc: null, texto: "N/A", vacio: true, sinRespuestas: true, fallas, mal };
  }
  items.forEach(({ respuesta, peso, nombre = "" }) => {
    const { r, estado } = normalizarRespuesta(respuesta);
    if (r === "na") return;
    asignado += peso;
    if (r === "si") {
      obtenido += peso;
      if (estado === "mal") mal.push(nombre);
    } else {
      fallas.push(nombre);
    }
  });
  const porc = asignado > 0 ? Math.round((obtenido / asignado) * 1000) / 10 : null;
  return { obtenido, asignado, porc, texto: asignado > 0 ? `${obtenido} / ${asignado}` : "N/A", vacio: asignado === 0, fallas, mal };
}

/** Pesos de los 10 pasos de un método (MTS-01..10), o null si el código no existe. */
const pesosDeMetodo = (codigo) => PESOS_METODO[codigo] || null;

/**
 * Asigna un peso a cada ítem de un rubro fijo del formulario. Orden de resolución:
 *   1) coincidencia por nombre (con equivalencias de escritura),
 *   2) coincidencia por prefijo ("Guantes dieléctricos" ~ "Guantes dieléctricos Clase 2"),
 *   3) misma posición dentro del rubro, si formulario y tabla tienen la misma cantidad de ítems.
 * Un ítem sin peso asignable queda fuera del cálculo y se informa en `sinPeso`.
 */
function pesarRubro(rubro, nombres) {
  const tabla = PESOS_RUBRO[rubro] || [];
  const equiv = { "posee cedula verde": "posee cedula", "posee extintor vigente": "posee matafuego vigente",
    "los limpiapalabrisas funcionan adecuadamente": "los limpiaparabrisas funcionan adecuadamente" };
  const claves = tabla.map(([n]) => claveTexto(n));
  const mismaCantidad = nombres.length === tabla.length;
  const sinPeso = [];
  const buscar = (nombre) => {
    const k0 = claveTexto(nombre);
    const k = equiv[k0] || k0;
    const exacto = claves.indexOf(k);
    return exacto >= 0 ? exacto : claves.findIndex((c) => k.startsWith(c) || c.startsWith(k));
  };
  let idxs = nombres.map(buscar);
  // Formulario con los mismos ítems que la tabla pero con otros nombres (p. ej. herramientas de PNT):
  // se usa el orden, como hace la planilla original.
  if (mismaCantidad && idxs.some((i) => i < 0)) idxs = nombres.map((_, i) => i);
  const pesos = idxs.map((idx, i) => {
    if (idx < 0) { sinPeso.push(nombres[i]); return 0; }
    return tabla[idx][1];
  });
  return { pesos, sinPeso };
}

const METODOS_MTS = [
  { id: "MTS-01", codigo: "MTS-01", titulo: "Trabajo en Proximidad de Tensión", nombre: "MTS-01 Trabajo en Proximidad de Tensión" },
  { id: "MTS-02", codigo: "MTS-02", titulo: "Trabajo sin Tensión", nombre: "MTS-02 Trabajo sin Tensión" },
  { id: "MTS-03", codigo: "MTS-03", titulo: "Trabajo con Tensión", nombre: "MTS-03 Trabajo con Tensión" },
  { id: "MTS-04", codigo: "MTS-04", titulo: "Trabajos con Escalera Simple", nombre: "MTS-04 Trabajos con Escalera Simple" },
  { id: "MTS-05", codigo: "MTS-05", titulo: "Trabajos con Escalera Doble", nombre: "MTS-05 Trabajos con Escalera Doble" },
  { id: "MTS-06", codigo: "MTS-06", titulo: "Trabajos desde Barquilla", nombre: "MTS-06 Trabajos desde Barquilla" },
  { id: "MTS-07", codigo: "MTS-07", titulo: "Trabajos con Hidrogrúa", nombre: "MTS-07 Trabajos con Hidrogrúa" },
  { id: "MTS-08", codigo: "MTS-08", titulo: "Trabajos con Motosierra", nombre: "MTS-08 Trabajos con Motosierra" },
  { id: "MTS-09", codigo: "MTS-09", titulo: "Trabajos con Chipeadora", nombre: "MTS-09 Trabajos con Chipeadora" },
  { id: "MTS-10", codigo: "MTS-10", titulo: "Conducción con Vehículos", nombre: "MTS-10 Conducción con Vehículos" },
];

const SERVICIOS = [
  { id: "MANT", nombre: "Mantenimiento", color: "#1553A3" },
  { id: "PNT", nombre: "Pérdidas No Técnicas", color: "#6D28D9" },
  { id: "PODA", nombre: "Poda", color: "#15803D" },
];

/**
 * Normaliza y extrae código del método MTS.
 * Devuelve { codigo, nombre } o null si no aplica.
 */
function normalizarMetodo(texto) {
  if (!texto) return null;
  const str = String(texto).trim();
  if (!str || str.toLowerCase() === "no aplica" || str === "-") return null;
  const m = str.match(/MTS-\d{2}/i);
  if (m) {
    const cod = m[0].toUpperCase();
    const def = METODOS_MTS.find(x => x.codigo === cod);
    return {
      codigo: cod,
      nombre: def ? def.nombre : str,
      titulo: def ? def.titulo : str,
    };
  }
  return { codigo: "OTRO", nombre: str, titulo: str };
}

/**
 * Parsea celda de puntaje en formato "Obtenido / Asignado" o numérico.
 */
function parsePuntaje(valor) {
  if (valor === null || valor === undefined || valor === "") {
    return { obtenido: 0, asignado: 0, porc: null, texto: "N/A", vacio: true };
  }
  const str = String(valor).trim();
  if (str.toLowerCase() === "no aplica" || str === "-") {
    return { obtenido: 0, asignado: 0, porc: null, texto: "N/A", vacio: true };
  }

  // Patrón "19 / 28" o "19/28"
  const m = str.match(/^(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)$/);
  if (m) {
    const obtenido = parseFloat(m[1]) || 0;
    const asignado = parseFloat(m[2]) || 0;
    // Denominador 0 ("25 / 0") es una fórmula rota de la planilla: no se puede ponderar, se ignora.
    if (asignado <= 0) return { obtenido: 0, asignado: 0, porc: null, texto: "N/A", vacio: true };
    const porc = Math.min(100, Math.round((obtenido / asignado) * 1000) / 10);
    return { obtenido, asignado, porc, texto: `${obtenido} / ${asignado}`, vacio: false };
  }

  // Número solitario
  const num = parseFloat(str);
  if (!isNaN(num)) {
    return { obtenido: num, asignado: num, porc: 100, texto: String(num), vacio: false };
  }

  return { obtenido: 0, asignado: 0, porc: null, texto: str, vacio: true };
}

/**
 * Determina el estado semafórico según el porcentaje.
 */
function estadoCumplimiento(porc) {
  if (porc === null || porc === undefined) {
    return { estado: "na", label: "No Aplica", badge: "badge na", color: "#94A3B8", bg: "#F1F5F9" };
  }
  if (porc >= UMBRAL_EXCELENTE) {
    return { estado: "alto", label: "Excelente", badge: "badge alto", color: "#15803D", bg: "#DCFCE7" };
  }
  if (porc >= UMBRAL_CRITICO) {
    return { estado: "medio", label: "Regular", badge: "badge medio", color: "#B45309", bg: "#FEF3C7" };
  }
  return { estado: "crit", label: "Crítico", badge: "badge crit", color: "#DC2626", bg: "#FEE2E2" };
}

/**
 * Normaliza fecha de Excel (número serie o texto d/m/Y o YYYY-MM-DD).
 */
function normalizarFecha(valor) {
  if (!valor) return null;
  // Serial number de Excel (ej: 46051)
  const num = Number(valor);
  if (!isNaN(num) && num > 30000 && num < 60000) {
    // 25569 = 1970-01-01 en fecha Excel
    const fecha = new Date(Math.round((num - 25569) * 86400 * 1000));
    return fecha.toISOString().slice(0, 10);
  }
  const str = String(valor).trim();
  // Formato YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  // Formato DD/MM/YYYY
  const dm = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dm) {
    const d = dm[1].padStart(2, "0");
    const m = dm[2].padStart(2, "0");
    const y = dm[3];
    return `${y}-${m}-${d}`;
  }
  return null;
}

/**
 * Consolida métricas y estadísticas de un array de visitas filtradas.
 */
function calcularMetricas(visitas = []) {
  const totalVisitas = visitas.length;
  if (totalVisitas === 0) {
    return {
      totalVisitas: 0,
      cumplimientoGlobal: 0,
      puntosObtenidos: 0,
      puntosAsignados: 0,
      criticasCount: 0,
      criticasPorc: 0,
      estadosCount: { alto: 0, medio: 0, crit: 0 },
      metodosStats: METODOS_MTS.map(m => ({ ...m, visitasCount: 0, obtenido: 0, asignado: 0, porc: null })),
      fijosStats: {
        oficial: { label: "Oficial", obtenido: 0, asignado: 0, porc: null },
        ayudante: { label: "Ayudante", obtenido: 0, asignado: 0, porc: null },
        vehiculo: { label: "Vehículo", obtenido: 0, asignado: 0, porc: null },
        herramientas: { label: "Herramientas", obtenido: 0, asignado: 0, porc: null },
      },
      empresasStats: [],
      serviciosStats: [],
      evolucionStats: [],
    };
  }

  let totalObt = 0;
  let totalAsig = 0;
  let critCount = 0;
  const estados = { alto: 0, medio: 0, crit: 0 };

  // Acumuladores de métodos MTS
  const metodosMap = {};
  METODOS_MTS.forEach(m => {
    metodosMap[m.codigo] = { ...m, visitasCount: 0, obtenido: 0, asignado: 0 };
  });

  // Acumuladores fijos
  const fijos = {
    oficial: { label: "Oficial", obtenido: 0, asignado: 0 },
    ayudante: { label: "Ayudante", obtenido: 0, asignado: 0 },
    vehiculo: { label: "Vehículo", obtenido: 0, asignado: 0 },
    herramientas: { label: "Herramientas", obtenido: 0, asignado: 0 },
  };

  // Acumuladores por empresa, servicio y evolución
  const empresasMap = {};
  const serviciosMap = {};
  const mesesMap = {};

  visitas.forEach(v => {
    const tot = v.puntajes.total;
    totalObt += tot.obtenido;
    totalAsig += tot.asignado;

    const est = estadoCumplimiento(tot.porc);
    if (est.estado === "crit") critCount++;
    if (estados[est.estado] !== undefined) estados[est.estado]++;

    // Métodos MTS dinámicos evaluados (1..4)
    for (let i = 1; i <= 4; i++) {
      const met = v.metodos[i - 1];
      const p = v.puntajes[`puntaje${i}`];
      if (met && met.codigo && metodosMap[met.codigo] && !p.vacio) {
        metodosMap[met.codigo].visitasCount++;
        metodosMap[met.codigo].obtenido += p.obtenido;
        metodosMap[met.codigo].asignado += p.asignado;
      }
    }

    // Puntajes fijos
    ["oficial", "ayudante", "vehiculo", "herramientas"].forEach(k => {
      const p = v.puntajes[`puntaje${k}`];
      if (p && !p.vacio) {
        fijos[k].obtenido += p.obtenido;
        fijos[k].asignado += p.asignado;
      }
    });

    // Empresa
    const emp = v.empresa || "Sin Empresa";
    if (!empresasMap[emp]) empresasMap[emp] = { nombre: emp, visitas: 0, obtenido: 0, asignado: 0 };
    empresasMap[emp].visitas++;
    empresasMap[emp].obtenido += tot.obtenido;
    empresasMap[emp].asignado += tot.asignado;

    // Servicio
    const srv = v.servicio || "MANT";
    if (!serviciosMap[srv]) serviciosMap[srv] = { servicio: srv, visitas: 0, obtenido: 0, asignado: 0 };
    serviciosMap[srv].visitas++;
    serviciosMap[srv].obtenido += tot.obtenido;
    serviciosMap[srv].asignado += tot.asignado;

    // Evolución temporal (por mes YYYY-MM)
    if (v.fecha) {
      const mes = v.fecha.slice(0, 7);
      if (!mesesMap[mes]) mesesMap[mes] = { periodo: mes, visitas: 0, obtenido: 0, asignado: 0 };
      mesesMap[mes].visitas++;
      mesesMap[mes].obtenido += tot.obtenido;
      mesesMap[mes].asignado += tot.asignado;
    }
  });

  const cumplimientoGlobal = totalAsig > 0 ? Math.round((totalObt / totalAsig) * 1000) / 10 : 0;

  // Finalizar métodos MTS stats
  const metodosStats = Object.values(metodosMap).map(m => ({
    ...m,
    porc: m.asignado > 0 ? Math.round((m.obtenido / m.asignado) * 1000) / 10 : null,
  }));

  // Finalizar fijos stats
  const fijosStats = {};
  Object.keys(fijos).forEach(k => {
    fijosStats[k] = {
      ...fijos[k],
      porc: fijos[k].asignado > 0 ? Math.round((fijos[k].obtenido / fijos[k].asignado) * 1000) / 10 : null,
    };
  });

  // Finalizar empresas stats
  const empresasStats = Object.values(empresasMap).map(e => ({
    ...e,
    porc: e.asignado > 0 ? Math.round((e.obtenido / e.asignado) * 1000) / 10 : 0,
  })).sort((a, b) => b.visitas - a.visitas);

  // Finalizar servicios stats
  const serviciosStats = Object.values(serviciosMap).map(s => ({
    ...s,
    porc: s.asignado > 0 ? Math.round((s.obtenido / s.asignado) * 1000) / 10 : 0,
  }));

  // Finalizar evolucion stats
  const evolucionStats = Object.values(mesesMap).map(m => ({
    ...m,
    porc: m.asignado > 0 ? Math.round((m.obtenido / m.asignado) * 1000) / 10 : 0,
  })).sort((a, b) => a.periodo.localeCompare(b.periodo));

  return {
    totalVisitas,
    cumplimientoGlobal,
    puntosObtenidos: Math.round(totalObt * 10) / 10,
    puntosAsignados: Math.round(totalAsig * 10) / 10,
    criticasCount: critCount,
    criticasPorc: Math.round((critCount / totalVisitas) * 100),
    estadosCount: estados,
    metodosStats,
    fijosStats,
    empresasStats,
    serviciosStats,
    evolucionStats,
  };
}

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

/** Detecta el tipo de servicio por el nombre del archivo (PNT, PODA o MANT). */
function detectarServicio(nombre = "") {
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
function mapearColumnas(headers) {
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
function leerExcel(XLSX, buffer, nombreArchivo = "") {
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

return { leerExcel, detectarServicio };
})();
