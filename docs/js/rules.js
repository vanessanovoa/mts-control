// Motor de reglas de cálculo, normalización y agregación de visitas MTS Control.
import { PESOS_METODO, PESOS_RUBRO } from "./pesos.js";

/** Una visita es "crítica" cuando su cumplimiento total está por debajo de este porcentaje (PDF, sección 4.2). */
export const UMBRAL_CRITICO = 80;
/** A partir de este porcentaje el resultado se considera excelente. */
export const UMBRAL_EXCELENTE = 90;

/** Quita acentos, pasa a minúsculas y deja solo letras y números separados por un espacio. */
export const claveTexto = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Empresas contratistas conocidas. El importador las reconoce por una pista dentro del nombre,
 * así una diferencia de mayúsculas, puntos o abreviaturas no genera una empresa duplicada.
 */
export const EMPRESAS = [
  { codigo: "CYR", nombre: "CyR Servicios Eléctricos S.R.L.", pistas: ["cyr servicios", "cyr"] },
  { codigo: "CMAS", nombre: "CMAS Energía SRL", pistas: ["cmas"] },
  { codigo: "DUCA", nombre: "DUCA Obras y Servicios SRL", pistas: ["duca"] },
  { codigo: "IT", nombre: "Servicios de Ingeniería Toledo SA", pistas: ["toledo"] },
  { codigo: "ZV", nombre: "ZAYKA Vecchio Ing y Obras S.R.L.", pistas: ["zayka", "vecchio"] },
];

/** Devuelve el nombre oficial de la empresa si se la reconoce; si no, el texto original limpio. */
export function normalizarEmpresa(texto) {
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
export function normalizarRespuesta(valor) {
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
export function puntuarItems(items) {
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
export const pesosDeMetodo = (codigo) => PESOS_METODO[codigo] || null;

/**
 * Asigna un peso a cada ítem de un rubro fijo del formulario. Orden de resolución:
 *   1) coincidencia por nombre (con equivalencias de escritura),
 *   2) coincidencia por prefijo ("Guantes dieléctricos" ~ "Guantes dieléctricos Clase 2"),
 *   3) misma posición dentro del rubro, si formulario y tabla tienen la misma cantidad de ítems.
 * Un ítem sin peso asignable queda fuera del cálculo y se informa en `sinPeso`.
 */
export function pesarRubro(rubro, nombres) {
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

export const METODOS_MTS = [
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

export const SERVICIOS = [
  { id: "MANT", nombre: "Mantenimiento", color: "#1553A3" },
  { id: "PNT", nombre: "Pérdidas No Técnicas", color: "#6D28D9" },
  { id: "PODA", nombre: "Poda", color: "#15803D" },
];

/**
 * Normaliza y extrae código del método MTS.
 * Devuelve { codigo, nombre } o null si no aplica.
 */
export function normalizarMetodo(texto) {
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
export function parsePuntaje(valor) {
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
export function estadoCumplimiento(porc) {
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
export function normalizarFecha(valor) {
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
export function calcularMetricas(visitas = []) {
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
