const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  AlignmentType, WidthType, BorderStyle, ShadingType, Header, Footer, PageNumber,
  LevelFormat, HeadingLevel, TabStopType, VerticalAlign, PageBreak,
  HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
} = require('docx');

// Paleta (SICOP + logo GV)
const B900 = '082549', B800 = '0B3263', B700 = '0F4183', B600 = '1553A3', B50 = 'EEF4FC', B100 = 'D9E6F7';
const ORANGE = 'F65F1D', S900 = '0F172A', S500 = '64748B', S200 = 'E2E8F0', S100 = 'F1F5F9';
const FONT = 'Arial';

const PAGE_W = 11906, PAGE_H = 16838, MARGIN = 1247; // A4, 2,2 cm
const CONTENT_W = PAGE_W - 2 * MARGIN; // 9412

const logo = fs.readFileSync('logo.png');
const coverBg = fs.readFileSync('cover_bg.png');

// ---------- helpers ----------
const t = (text, o = {}) => new TextRun({ text, font: FONT, ...o });
const p = (children, o = {}) => new Paragraph({ children: Array.isArray(children) ? children : [t(children)], ...o });
const body = (text, o = {}) => p([t(text, { size: 21, color: S900 })], { spacing: { after: 140, line: 300 }, ...o });
const bullet = (bold, text) => new Paragraph({
  numbering: { reference: 'bullets', level: 0 },
  spacing: { after: 90, line: 290 },
  children: bold ? [t(bold, { bold: true, size: 21, color: B900 }), t(text, { size: 21, color: S900 })]
                 : [t(text, { size: 21, color: S900 })],
});
const h1 = (num, text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  children: [t(num + '  ', { color: ORANGE }), t(text)],
});
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(text)] });

const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const line = (c = S200) => ({ style: BorderStyle.SINGLE, size: 4, color: c });

function cell(children, width, o = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    verticalAlign: VerticalAlign.CENTER,
    children: Array.isArray(children) ? children : [children],
    ...o,
  });
}
const cp = (text, o = {}, po = {}) => p([t(text, { size: 20, color: S900, ...o })], { spacing: { after: 0 }, ...po });

// Tabla genérica: header azul, filas con borde inferior suave
function table(widths, header, rows, opts = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const hdr = new TableRow({
    tableHeader: true,
    children: header.map((h, i) => cell(
      cp(h, { bold: true, color: 'FFFFFF', size: 18 }, { alignment: i === 0 ? AlignmentType.LEFT : (opts.align0 || AlignmentType.CENTER) }),
      widths[i], { shading: { type: ShadingType.CLEAR, color: 'auto', fill: B700 } })),
  });
  const body = rows.map((r, ri) => new TableRow({
    children: r.map((c, i) => {
      const isObj = typeof c === 'object' && !(c instanceof Paragraph);
      const text = isObj ? c.text : c;
      const ro = isObj ? c.run || {} : {};
      const fill = isObj && c.fill ? c.fill : (ri % 2 === 1 ? 'F8FAFD' : 'FFFFFF');
      return cell(
        cp(text, { bold: i === 0, color: i === 0 ? B900 : S900, ...ro },
          { alignment: i === 0 ? AlignmentType.LEFT : (opts.align || AlignmentType.CENTER) }),
        widths[i], { shading: { type: ShadingType.CLEAR, color: 'auto', fill } });
    }),
  }));
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    borders: { top: line(B700), bottom: line(B700), left: none, right: none, insideHorizontal: line(), insideVertical: none },
    rows: [hdr, ...body],
  });
}
const spacer = (after = 120) => p([t('')], { spacing: { after } });

// Recuadro destacado (callout) con barra lateral naranja
function callout(children) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    borders: { top: none, bottom: none, right: none, insideHorizontal: none, insideVertical: none,
      left: { style: BorderStyle.SINGLE, size: 24, color: ORANGE } },
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: B50 },
      margins: { top: 160, bottom: 160, left: 240, right: 240 },
      children,
    })] })],
  });
}

// ---------- CARÁTULA ----------
// Campos editables: el texto entre corchetes se marca luego como región editable.
const coverField = (label, value, w) => cell([
  p([t(label.toUpperCase(), { size: 15, bold: true, color: S500, characterSpacing: 20 })], { spacing: { after: 60 } }),
  p([t(value, { size: 22, color: B900, bold: true })], { spacing: { after: 0 } }),
], w, { borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 12, color: ORANGE } },
  margins: { top: 40, bottom: 40, left: 180, right: 120 } });

const half = Math.floor(CONTENT_W / 2);
const coverChildren = [
  new Paragraph({
    spacing: { after: 0 },
    children: [
      new ImageRun({
        type: 'png', data: coverBg,
        transformation: { width: 794, height: 1123 },
        floating: {
          horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
          verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
          wrap: { type: TextWrappingType.NONE }, behindDocument: true, allowOverlap: true,
        },
      }),
      new ImageRun({ type: 'png', data: logo, transformation: { width: 200, height: 76 } }),
    ],
  }),
  p([t('PROPUESTA COMERCIAL', { size: 22, bold: true, color: 'FFB48F', characterSpacing: 60 })], { spacing: { before: 1500, after: 200 } }),
  p([t('MTS Control', { size: 80, bold: true, color: 'FFFFFF' })], { spacing: { after: 120 } }),
  p([t('Plataforma de gestión de visitas de campo', { size: 32, color: 'FFFFFF' })], { spacing: { after: 40 } }),
  p([t('y Métodos de Trabajo Seguro', { size: 32, color: 'FFFFFF' })], { spacing: { after: 360 } }),
  p([t('Licencia anual  ·  Planes  ·  Servicio de consultoría', { size: 22, color: 'B3CDEF' })], { spacing: { after: 0 } }),

  p([t('PREPARADA PARA', { size: 17, bold: true, color: ORANGE, characterSpacing: 40 })], { spacing: { before: 3800, after: 80 } }),
  p([t('[Nombre de la empresa]', { size: 44, bold: true, color: B900 })], { spacing: { after: 400 } }),
  new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [half, CONTENT_W - half],
    borders: noBorders,
    rows: [
      new TableRow({ children: [coverField('Atención', '[Nombre y cargo del contacto]', half), coverField('Fecha', '[dd/mm/aaaa]', CONTENT_W - half)] }),
      new TableRow({ children: [cell(spacer(0), half, { borders: noBorders }), cell(spacer(0), CONTENT_W - half, { borders: noBorders })] }),
      new TableRow({ children: [coverField('Propuesta N°', '[GV-MTS-0000]', half), coverField('Validez de la oferta', '30 días desde la fecha', CONTENT_W - half)] }),
    ],
  }),
];

// ---------- CUERPO ----------
const plans = [
  { name: 'Esencial', users: 'Hasta 10', annual: 'USD 5.000', monthly: 'USD 416,67', mPlus: 'USD 2.416,67', yPlus: 'USD 29.000' },
  { name: 'Profesional', users: 'Hasta 25', annual: 'USD 5.500', monthly: 'USD 458,33', mPlus: 'USD 2.458,33', yPlus: 'USD 29.500' },
  { name: 'Corporativo', users: 'Hasta 50', annual: 'USD 6.000', monthly: 'USD 500,00', mPlus: 'USD 2.500,00', yPlus: 'USD 30.000' },
];

// Tarjetas de planes (3 columnas)
function planCards() {
  const gap = 180;
  const w = Math.floor((CONTENT_W - 2 * gap) / 3);
  const widths = [w, gap, w, gap, CONTENT_W - 2 * w - 2 * gap];
  const card = (pl, featured) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: featured ? B700 : 'FFFFFF' },
    borders: { top: { style: BorderStyle.SINGLE, size: 24, color: featured ? ORANGE : B600 },
      bottom: line(featured ? B700 : S200), left: line(featured ? B700 : S200), right: line(featured ? B700 : S200) },
    margins: { top: 160, bottom: 180, left: 200, right: 200 },
    children: [
      p([t(featured ? 'RECOMENDADO' : ' ', { size: 14, bold: true, color: 'FFB48F', characterSpacing: 40 })], { alignment: AlignmentType.CENTER, spacing: { after: 40 } }),
      p([t('Plan ' + pl.name, { size: 26, bold: true, color: featured ? 'FFFFFF' : B900 })], { alignment: AlignmentType.CENTER, spacing: { after: 160 } }),
      p([t(pl.annual, { size: 40, bold: true, color: featured ? 'FFFFFF' : B600 })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
      p([t('por año', { size: 17, color: featured ? 'B3CDEF' : S500 })], { alignment: AlignmentType.CENTER, spacing: { after: 160 } }),
      p([t('o 12 cuotas de ' + pl.monthly, { size: 18, color: featured ? 'D9E6F7' : S900 })], { alignment: AlignmentType.CENTER, spacing: { after: 200 } }),
      p([t(pl.users.toUpperCase() + ' CUENTAS', { size: 18, bold: true, color: featured ? 'FFFFFF' : B900 })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
      p([t('de usuario', { size: 17, color: featured ? 'B3CDEF' : S500 })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
    ],
  });
  const gapCell = () => new TableCell({ width: { size: gap, type: WidthType.DXA }, borders: noBorders, children: [spacer(0)] });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    borders: noBorders,
    rows: [new TableRow({ children: [card(plans[0]), gapCell(), card(plans[1], true), gapCell(), card(plans[2])] })],
  });
}

const W4 = [3412, 2000, 2000, 2000];
const inc = { text: 'Incluido', run: { color: '15803D', bold: true } };

const bodyChildren = [
  h1('01', 'Presentación'),
  body('GV Soluciones presenta esta propuesta para la implementación de MTS Control, la plataforma web para gestionar las inspecciones de campo a cuadrillas y contratistas y medir el cumplimiento de los Métodos de Trabajo Seguro (MTS).'),
  body('MTS Control reemplaza el circuito de formularios, planillas con fórmulas y envíos manuales por un único sistema: la visita se carga desde el celular, se puntúa sola, genera su informe en PDF, se envía por correo a quien corresponde y queda disponible para el análisis.'),
  body('La propuesta tiene dos partes:'),
  bullet('Licencia anual de la plataforma, ', 'en tres planes que se diferencian por la cantidad de cuentas de usuario, con pago anual o mensual.'),
  bullet('Servicio de consultoría mensual (opcional), ', 'para acompañar la operación diaria, el análisis de resultados y la capacitación del equipo.'),
  spacer(80),

  h1('02', 'La solución'),
  body('MTS Control cubre el ciclo completo de una visita de campo, desde la carga en el lugar de trabajo hasta el reporte de gestión.'),
  bullet('Formulario en el celular, también sin señal. ', 'Un formulario por servicio (Mantenimiento, Pérdidas No Técnicas y Poda), pensado para el campo: fotos con la cámara, firma dibujada en pantalla y envío automático cuando vuelve la conexión.'),
  bullet('Puntaje automático. ', 'Cumplimiento por método de trabajo, oficial, ayudante, herramientas y vehículo, con clasificación crítica, regular o excelente. Las reglas y los pesos se configuran sin programar y cada visita conserva la versión con la que se evaluó.'),
  bullet('Informe y correo. ', 'Cada visita genera su informe en PDF con el logo de la empresa y la firma del inspector, y se envía por correo a los destinatarios definidos.'),
  bullet('Métricas y reportes. ', 'Filtros por servicio, sucursal, cuadrilla, inspector, método, empleado, vehículo y fechas; evolución mensual, ranking de cuadrillas e ítems que más fallan; exportación a PDF y Excel.'),
  bullet('Recursos de la empresa. ', 'Empleados, vehículos, herramientas, cuadrillas, sucursales y documentos, con el historial y el puntaje de cada uno.'),
  bullet('Roles y permisos. ', 'Cada usuario ve y hace solo lo que su rol permite (administración, consultoría, inspección o consulta).'),
  bullet('Trazabilidad. ', 'Toda corrección o anulación queda registrada con quién la hizo, cuándo y por qué.'),
  bullet('Seguridad. ', 'Acceso con usuario y contraseña, doble factor para los perfiles de administración, conexión cifrada, datos separados por empresa y copias de seguridad.'),
  bullet('Ayuda integrada. ', 'Ayuda en cada pantalla y procedimientos paso a paso para cada tarea.'),

  new Paragraph({ children: [new PageBreak()] }),
  h1('03', 'Planes de licencia'),
  body('Los tres planes incluyen todas las funciones de la plataforma. La diferencia es la cantidad de cuentas de usuario habilitadas.'),
  spacer(60),
  planCards(),
  spacer(160),
  table(W4, ['Comparativa', 'Esencial', 'Profesional', 'Corporativo'], [
    ['Cuentas de usuario', ...plans.map(x => ({ text: x.users, run: { bold: true, color: B900 } }))],
    ['Licencia anual', ...plans.map(x => ({ text: x.annual, run: { bold: true, color: B600 } }))],
    ['Pago mensual (12 cuotas)', ...plans.map(x => x.monthly)],
    ['Todas las funciones de la plataforma', inc, inc, inc],
    ['Alojamiento, actualizaciones y copias de seguridad', inc, inc, inc],
    ['Soporte técnico', inc, inc, inc],
  ]),
  spacer(160),
  callout([
    p([t('¿Qué es una cuenta? ', { bold: true, size: 20, color: B900 }), t('Es un usuario con acceso propio (correo y contraseña), cualquiera sea su rol. Una cuenta dada de baja libera su lugar para otra persona. El paso a un plan superior se puede hacer en cualquier momento, abonando la diferencia proporcional al período restante.', { size: 20, color: S900 })], { spacing: { after: 0, line: 290 } }),
  ]),

  spacer(0),
  h2('Qué incluye la licencia en todos los planes'),
  bullet(null, 'Uso de la plataforma durante 12 meses desde su habilitación.'),
  bullet(null, 'Alojamiento en servidor dedicado con conexión segura (HTTPS), monitoreo y copias de seguridad.'),
  bullet(null, 'Actualizaciones y mejoras de la plataforma, y soporte técnico por correo electrónico en días hábiles, durante toda la vigencia.'),
  bullet(null, 'Puesta en marcha: alta de la empresa, configuración base de servicios, métodos y matrices, y alta del primer administrador.'),

  new Paragraph({ children: [new PageBreak()] }),
  h1('04', 'Modalidades de pago'),
  body('La licencia se contrata por un año y puede abonarse de dos maneras. El pago mensual divide el valor anual en 12 cuotas iguales, sin recargo.'),
  spacer(60),
  table([1700, 2912, 1600, 1600, 1600], ['Modalidad', 'Cómo se abona', 'Esencial', 'Profesional', 'Corporativo'], [
    ['Anual', { text: 'Un único pago al inicio de la vigencia', run: { color: S500 } }, ...plans.map(x => ({ text: x.annual, run: { bold: true, color: B600 } }))],
    ['Mensual', { text: '12 cuotas mensuales consecutivas, por adelantado', run: { color: S500 } }, ...plans.map(x => ({ text: x.monthly, run: { bold: true, color: B600 } }))],
  ]),
  spacer(200),

  h1('05', 'Servicio de consultoría'),
  body('Servicio opcional, que puede sumarse a cualquiera de los planes. Un consultor de GV Soluciones acompaña al equipo en la operación de la herramienta y en el análisis de los resultados.'),
  spacer(60),
  callout([
    p([t('USD 2.000', { size: 40, bold: true, color: B600 }), t('  por mes', { size: 20, color: S500 })], { spacing: { after: 40 } }),
    p([t('30 horas mensuales de consultoría', { size: 22, bold: true, color: B900 })], { spacing: { after: 0 } }),
  ]),
  spacer(160),
  table([2700, 6712], ['Área', 'Qué incluye'], [
    ['Gestión de usuarios y recursos', 'Altas, bajas y cambios de usuarios y roles. Carga y validación de empleados, vehículos, herramientas, cuadrillas, sucursales y documentos.'],
    ['Reportes con análisis', 'Informe mensual de cumplimiento con la lectura de los resultados: tendencias, cuadrillas e ítems con más fallas y recomendaciones de mejora.'],
    ['Gestión diaria', 'Seguimiento de las visitas cargadas, control de pendientes y envíos, correcciones y anulaciones, y mantenimiento de destinatarios y configuraciones.'],
    ['Capacitaciones', 'Sesiones para inspectores, administradores y usuarios de consulta, e incorporación del personal nuevo a la herramienta.'],
  ], { align: AlignmentType.LEFT, align0: AlignmentType.LEFT }),
  spacer(120),
  bullet(null, 'Se contrata por mes y se factura junto con la licencia o por separado.'),
  bullet(null, 'Las horas se registran y se informan en el reporte mensual.'),
  bullet(null, 'Las horas no utilizadas no se acumulan para el mes siguiente. Las horas adicionales se cotizan aparte.'),

  new Paragraph({ children: [new PageBreak()] }),
  h1('06', 'Resumen de la inversión'),
  body('Valores por plan, solo licencia y licencia con el servicio de consultoría durante los 12 meses.'),
  spacer(60),
  table([2112, 1825, 1825, 1825, 1825], ['Plan', 'Licencia anual', 'Licencia mensual', 'Licencia + consultoría (por mes)', 'Licencia + consultoría (por año)'],
    plans.map(x => [
      { text: x.name, run: { bold: true, color: B900 } },
      x.annual, x.monthly,
      { text: x.mPlus, run: { bold: true, color: B600 } },
      { text: x.yPlus, run: { bold: true, color: B600 } },
    ])),
  spacer(80),
  p([t('Valores en dólares estadounidenses, sin impuestos.', { size: 17, italics: true, color: S500 })], { spacing: { after: 240 } }),

  h1('07', 'Condiciones comerciales'),
  bullet('Moneda e impuestos. ', 'Los valores están expresados en dólares estadounidenses (USD) y no incluyen impuestos, que se agregan en la factura según corresponda.'),
  bullet('Validez. ', 'La propuesta es válida por 30 días desde su fecha de emisión.'),
  bullet('Vigencia y renovación. ', 'La licencia rige por 12 meses desde la habilitación y se renueva por períodos anuales.'),
  bullet('Forma de pago. ', 'Transferencia bancaria, por adelantado: el pago anual al inicio de la vigencia y las cuotas mensuales dentro de los primeros 10 días de cada mes.'),
  bullet('Propiedad de los datos. ', 'La información cargada pertenece al cliente. Al finalizar la relación se entrega una exportación completa de sus datos.'),
  bullet('Confidencialidad. ', 'GV Soluciones trata como confidencial toda la información del cliente a la que accede para prestar el servicio.'),
  new Paragraph({ children: [new PageBreak()] }),
  h1('08', 'Aceptación'),
  body('Para confirmar la contratación, indicar las opciones elegidas, firmar y devolver esta página.'),
  spacer(40),
  table([2600, 6812], ['Opción', 'Selección'], [
    ['Plan', '□  Esencial          □  Profesional          □  Corporativo'],
    ['Modalidad de pago', '□  Anual          □  Mensual'],
    ['Servicio de consultoría', '□  Sí          □  No'],
  ], { align: AlignmentType.LEFT, align0: AlignmentType.LEFT }),
  spacer(1400),
  new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [4406, 600, 4406],
    borders: noBorders,
    rows: [new TableRow({ children: [
      new TableCell({ width: { size: 4406, type: WidthType.DXA }, borders: { top: line(B900), bottom: none, left: none, right: none },
        children: [cp('Por el cliente', { bold: true, color: B900 }, { spacing: { before: 80, after: 60 } }), cp('Firma, aclaración, cargo y fecha', { size: 17, color: S500 })] }),
      new TableCell({ width: { size: 600, type: WidthType.DXA }, borders: noBorders, children: [spacer(0)] }),
      new TableCell({ width: { size: 4406, type: WidthType.DXA }, borders: { top: line(B900), bottom: none, left: none, right: none },
        children: [cp('Por GV Soluciones', { bold: true, color: B900 }, { spacing: { before: 80, after: 60 } }), cp('Firma, aclaración, cargo y fecha', { size: 17, color: S500 })] }),
    ] })],
  }),
  spacer(1200),
  callout([
    p([t('CONTACTO COMERCIAL', { size: 16, bold: true, color: ORANGE, characterSpacing: 40 })], { spacing: { after: 100 } }),
    p([t('[Nombre y apellido]', { size: 22, bold: true, color: B900 })], { spacing: { after: 40 } }),
    p([t('[correo electrónico]', { size: 20, color: S900 }), t('   ·   ', { size: 20, color: S500 }), t('[teléfono]', { size: 20, color: S900 })], { spacing: { after: 0 } }),
  ]),
];

// ---------- encabezado y pie ----------
const header = new Header({ children: [
  new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: S200, space: 6 } },
    children: [
      new ImageRun({ type: 'png', data: logo, transformation: { width: 92, height: 35 } }),
      t('\tMTS Control  ·  Propuesta comercial', { size: 16, color: S500 }),
    ],
  }),
] });
const footer = new Footer({ children: [
  new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: S200, space: 6 } },
    children: [
      t('GV Soluciones  ·  Documento confidencial', { size: 16, color: S500 }),
      t('\tPágina ', { size: 16, color: S500 }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: B600, bold: true }),
      t(' de ', { size: 16, color: S500 }),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16, color: S500 }),
    ],
  }),
] });

const doc = new Document({
  creator: 'GV Soluciones',
  title: 'Propuesta comercial · MTS Control',
  styles: {
    default: { document: { run: { font: FONT, size: 21, color: S900 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 34, bold: true, color: B900 },
        paragraph: { spacing: { before: 240, after: 200 }, keepNext: true, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: B100, space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: B700 },
        paragraph: { spacing: { before: 200, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '■', alignment: AlignmentType.LEFT,
    style: { run: { color: ORANGE, size: 14 }, paragraph: { indent: { left: 400, hanging: 280 } } } }] }] },
  sections: [
    { properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 700, bottom: 700, left: MARGIN, right: MARGIN } } },
      children: coverChildren },
    { properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1300, bottom: 1200, left: MARGIN, right: MARGIN, header: 560, footer: 560 },
        pageNumbers: { start: 2 } } },
      headers: { default: header }, footers: { default: footer }, children: bodyChildren },
  ],
});

Packer.toBuffer(doc).then(b => { fs.writeFileSync('raw.docx', b); console.log('ok'); });
