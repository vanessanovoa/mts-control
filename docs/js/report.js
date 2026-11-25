// Exportación de reportes (Excel y PDF) con los filtros activos del dashboard.
import { st } from "./estado.js";
import { estadoCumplimiento } from "./rules.js";
import { fmtFecha, toast } from "./util.js";

/** Describe en una línea los filtros activos, para el encabezado del reporte. */
function textoFiltros() {
  const f = st.filtros;
  const partes = [["Empresa", f.empresa], ["Cuadrilla", f.cuadrilla], ["Inspector", f.inspector], ["Sucursal", f.sucursal],
    ["Método", f.metodo], ["Servicio", f.servicio], ["Desde", f.desde], ["Hasta", f.hasta], ["Búsqueda", f.busqueda]]
    .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  return partes.length ? partes.join(" · ") : "Sin filtros (todas las visitas)";
}

const pc = (p) => (p.vacio || p.porc === null ? "N/A" : p.porc);
const fechaArchivo = () => new Date().toISOString().slice(0, 10);

export function exportarExcel() {
  const XLSX = window.XLSX;
  const visitas = st.visitasFiltradas();
  if (!XLSX) return toast("No se cargó la librería de Excel.", "error");
  if (!visitas.length) return toast("No hay visitas para exportar con los filtros actuales.", "error");

  const filas = visitas.map((v) => ({
    ID: v.id, Servicio: v.servicio, Fecha: v.fecha, Hora: v.hora, Empresa: v.empresa, Cuadrilla: v.cuadrilla,
    Inspector: v.inspector, Sucursal: v.sucursal, Dominio: v.vehiculo_dominio,
    "Método 1": v.metodos[0]?.nombre || "", "% Método 1": pc(v.puntajes.puntaje1),
    "Método 2": v.metodos[1]?.nombre || "", "% Método 2": pc(v.puntajes.puntaje2),
    "Método 3": v.metodos[2]?.nombre || "", "% Método 3": pc(v.puntajes.puntaje3),
    "Método 4": v.metodos[3]?.nombre || "", "% Método 4": pc(v.puntajes.puntaje4),
    "% EPP Oficial": pc(v.puntajes.puntajeoficial), "% EPP Ayudante": pc(v.puntajes.puntajeayudante),
    "% Herramientas": pc(v.puntajes.puntajeherramientas), "% Vehículo": pc(v.puntajes.puntajevehiculo),
    "Puntos obtenidos": v.puntajes.total.obtenido, "Puntos posibles": v.puntajes.total.asignado,
    "% Total": pc(v.puntajes.total), Estado: estadoCumplimiento(v.puntajes.total.porc).label,
    Incumplimientos: (v.fallas || []).map((f) => `${f.seccion}: ${f.item}`).join(" | "),
  }));

  const m = st.metricas();
  const metodos = m.metodosStats.map((x) => ({ Método: x.nombre, Visitas: x.visitasCount, Obtenido: x.obtenido, Asignado: x.asignado, "% Cumplimiento": x.porc ?? "N/A" }));
  const resumen = [
    ["Reporte MTS Control", ""], ["Filtros", textoFiltros()], ["Generado", fechaArchivo()], ["", ""],
    ["Visitas", m.totalVisitas], ["Cumplimiento global (%)", m.cumplimientoGlobal],
    ["Visitas críticas", `${m.criticasCount} (${m.criticasPorc}%)`],
    ...Object.values(m.fijosStats).map((x) => [`Rubro ${x.label} (%)`, x.porc ?? "N/A"]),
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumen), "Resumen");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(metodos), "Por método MTS");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas), "Visitas");
  XLSX.writeFile(wb, `MTS-Control_${fechaArchivo()}.xlsx`);
  toast(`Excel generado con ${visitas.length} visitas.`);
}

export function exportarPDF() {
  const lib = window.jspdf;
  const visitas = st.visitasFiltradas();
  if (!lib) return toast("No se cargó la librería de PDF.", "error");
  if (!visitas.length) return toast("No hay visitas para exportar con los filtros actuales.", "error");

  const m = st.metricas();
  const doc = new lib.jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const ancho = doc.internal.pageSize.getWidth();

  doc.setFontSize(18); doc.setTextColor(8, 37, 73);
  doc.text("MTS Control · Reporte de Visitas de Campo", 14, 16);
  doc.setFontSize(9); doc.setTextColor(100, 116, 139);
  doc.text(doc.splitTextToSize(`Filtros: ${textoFiltros()}`, ancho - 28), 14, 23);
  doc.text(`Generado el ${fmtFecha(fechaArchivo())}`, 14, 29);

  doc.setFontSize(11); doc.setTextColor(15, 23, 42);
  doc.text(`Visitas: ${m.totalVisitas}    Cumplimiento global: ${m.cumplimientoGlobal}%    Críticas: ${m.criticasCount} (${m.criticasPorc}%)`, 14, 38);

  doc.autoTable({
    startY: 43, theme: "grid", styles: { fontSize: 8 }, headStyles: { fillColor: [21, 83, 163] },
    head: [["Método MTS", "Visitas", "Puntos obtenidos", "Puntos posibles", "% Cumplimiento"]],
    body: m.metodosStats.map((x) => [x.nombre, x.visitasCount, x.obtenido, x.asignado, x.porc === null ? "N/A" : `${x.porc}%`]),
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6, theme: "grid", styles: { fontSize: 8 }, headStyles: { fillColor: [21, 83, 163] },
    head: [["Rubro operativo", "Puntos obtenidos", "Puntos posibles", "% Cumplimiento"]],
    body: Object.values(m.fijosStats).map((x) => [x.label, x.obtenido, x.asignado, x.porc === null ? "N/A" : `${x.porc}%`]),
  });
  doc.addPage();
  doc.setFontSize(12); doc.text("Detalle de visitas", 14, 14);
  doc.autoTable({
    startY: 18, theme: "striped", styles: { fontSize: 7.5, cellPadding: 1.6 }, headStyles: { fillColor: [21, 83, 163] },
    head: [["Fecha", "Serv.", "Empresa", "Cuadr.", "Inspector", "Sucursal", "Métodos", "Total", "Estado"]],
    body: visitas.map((v) => [fmtFecha(v.fecha), v.servicio, v.empresa, v.cuadrilla, v.inspector, v.sucursal,
      v.metodos.filter(Boolean).map((x) => x.codigo).join(", "), v.puntajes.total.porc === null ? "—" : `${v.puntajes.total.porc}%`,
      estadoCumplimiento(v.puntajes.total.porc).label]),
  });
  doc.save(`MTS-Control_${fechaArchivo()}.pdf`);
  toast(`PDF generado con ${visitas.length} visitas.`);
}
