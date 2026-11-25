// Motor de reglas de cálculo, normalización y agregación de visitas MTS Control.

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
    let porc = null;
    if (asignado > 0) {
      porc = Math.min(100, Math.round((obtenido / asignado) * 1000) / 10);
    } else if (obtenido > 0) {
      // Si asignado es 0 pero obtenido tiene puntos
      porc = 100;
    }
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
  if (porc >= 85) {
    return { estado: "alto", label: "Excelente", badge: "badge alto", color: "#15803D", bg: "#DCFCE7" };
  }
  if (porc >= 70) {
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
