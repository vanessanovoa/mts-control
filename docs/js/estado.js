// Estado global reactivo para MTS Control.
import { calcularMetricas, METODOS_MTS } from "./rules.js";

export const st = {
  backend: null,
  perfil: null,
  visitas: [],
  filtros: {
    empresa: "",
    cuadrilla: "",
    inspector: "",
    sucursal: "",
    metodo: "",
    servicio: "",
    desde: "",
    hasta: "",
    busqueda: "",
    estado: "",
  },
  orden: { col: "fecha", desc: true },
  pagina: 1,
  porPagina: 15,

  // Cache
  _cacheVersion: 0,
  _cacheFiltrosKey: "",
  _cacheFiltradas: null,
  _cacheMetricas: null,

  resetFiltros() {
    this.filtros = {
      empresa: "",
      cuadrilla: "",
      inspector: "",
      sucursal: "",
      metodo: "",
      servicio: "",
      desde: "",
      hasta: "",
      busqueda: "",
      estado: "",
    };
    this.pagina = 1;
    this.invalidarCache();
  },

  invalidarCache() {
    this._cacheVersion++;
    this._cacheFiltradas = null;
    this._cacheMetricas = null;
  },

  setVisitas(nuevas) {
    this.visitas = nuevas || [];
    this.invalidarCache();
  },

  agregarVisitas(lote) {
    if (!lote || !lote.length) return;
    const mapa = new Map(this.visitas.map(v => [v.id, v]));
    lote.forEach(v => mapa.set(v.id, v));
    this.visitas = Array.from(mapa.values());
    this.invalidarCache();
  },

  visitasFiltradas() {
    const f = this.filtros;
    const key = `${this._cacheVersion}|${f.empresa}|${f.cuadrilla}|${f.inspector}|${f.sucursal}|${f.metodo}|${f.servicio}|${f.desde}|${f.hasta}|${f.busqueda}|${f.estado}`;
    if (this._cacheFiltradas && this._cacheFiltrosKey === key) {
      return this._cacheFiltradas;
    }

    const q = f.busqueda.trim().toLowerCase();

    let res = this.visitas.filter(v => {
      if (f.empresa && v.empresa !== f.empresa) return false;
      if (f.cuadrilla && v.cuadrilla !== f.cuadrilla) return false;
      if (f.inspector && v.inspector !== f.inspector) return false;
      if (f.sucursal && v.sucursal !== f.sucursal) return false;
      if (f.servicio && v.servicio !== f.servicio) return false;

      // Filtro por método MTS (si v tiene ese método en slots 1..4)
      if (f.metodo) {
        const tieneMetodo = v.metodos.some(m => m && m.codigo === f.metodo);
        if (!tieneMetodo) return false;
      }

      // Filtro por fecha
      if (f.desde && v.fecha < f.desde) return false;
      if (f.hasta && v.fecha > f.hasta) return false;

      // Filtro por estado semafórico del total
      if (f.estado) {
        const p = v.puntajes.total.porc;
        if (f.estado === "alto" && (p === null || p < 85)) return false;
        if (f.estado === "medio" && (p === null || p < 70 || p >= 85)) return false;
        if (f.estado === "crit" && (p === null || p >= 70)) return false;
      }

      // Búsqueda global de texto
      if (q) {
        const metodosTexto = v.metodos.filter(Boolean).map(m => m.nombre).join(" ");
        const corpus = `${v.empresa} ${v.cuadrilla} ${v.inspector} ${v.sucursal} ${v.tarea} ${v.vehiculo_dominio} ${v.oficiales} ${v.ayudantes} ${metodosTexto}`.toLowerCase();
        if (!corpus.includes(q)) return false;
      }

      return true;
    });

    // Ordenamiento
    const { col, desc } = this.orden;
    res.sort((a, b) => {
      let va = a[col];
      let vb = b[col];
      if (col === "total") {
        va = a.puntajes.total.porc ?? -1;
        vb = b.puntajes.total.porc ?? -1;
      }
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === "string") {
        const cmp = va.localeCompare(vb, "es-AR", { sensitivity: "base" });
        return desc ? -cmp : cmp;
      }
      return desc ? vb - va : va - vb;
    });

    this._cacheFiltrosKey = key;
    this._cacheFiltradas = res;
    return res;
  },

  metricas() {
    if (this._cacheMetricas && this._cacheFiltradas) {
      return this._cacheMetricas;
    }
    const filtradas = this.visitasFiltradas();
    this._cacheMetricas = calcularMetricas(filtradas);
    return this._cacheMetricas;
  },

  // Listas únicas para alimentar los selectores de filtros
  empresas() {
    return Array.from(new Set(this.visitas.map(v => v.empresa).filter(Boolean))).sort();
  },
  cuadrillas(empresaSeleccionada = "") {
    const fuente = empresaSeleccionada ? this.visitas.filter(v => v.empresa === empresaSeleccionada) : this.visitas;
    return Array.from(new Set(fuente.map(v => v.cuadrilla).filter(Boolean))).sort((a, b) => {
      const na = parseFloat(a), nb = parseFloat(b);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  },
  inspectores() {
    return Array.from(new Set(this.visitas.map(v => v.inspector).filter(Boolean))).sort();
  },
  sucursales() {
    return Array.from(new Set(this.visitas.map(v => v.sucursal).filter(Boolean))).sort();
  },
  metodosCatalogo() {
    return METODOS_MTS;
  },
};
