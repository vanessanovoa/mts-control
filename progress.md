# Registro de Avance · MTS Control

Documento de seguimiento del avance, estado de tareas y registro cronológico de implementación del sistema **MTS Control**.

---

## Estado Global del Proyecto

| Fase | Descripción | Estado |
|---|---|:---:|
| **Fase 0** | Análisis de requisitos, muestra de archivos y plan de implementación | **COMPLETADO** |
| **Fase 1** | Estructura base del proyecto y assets (copia adaptada de UI y vendor) | **COMPLETADO** |
| **Fase 2** | Motor de carga y parser de Excel (`loader.js` y `rules.js`) con tests | **COMPLETADO** (14 pruebas) |
| **Fase 3** | Base de datos Supabase (esquema SQL, RLS y función de usuarios) | *Pendiente* (SQL del modelo viejo, sin conectar) |
| **Fase 4** | Dashboard interactivo (KPIs, gráficos por sector y filtros combinados) | **COMPLETADO** |
| **Fase 5** | Vista de Inspecciones / Visitas (tabla, búsqueda, drawer de detalle) | **COMPLETADO** |
| **Fase 6** | Importador masivo multi-archivo con previsualización y validación | **COMPLETADO** |
| **Fase 7** | Exportación de reportes ejecutivos (PDF y Excel) | **COMPLETADO** (versión básica) |
| **Fase 8** | Despliegue en GitHub Pages y guía de configuración final | **COMPLETADO** para el MVP local (ver log) |

**MVP actual:** funciona 100% en el navegador ("modo local"): se importan los Excel y los datos quedan en `localStorage`. Falta la Fase 3 (Supabase, login real y datos compartidos entre usuarios).

---

## Rediseño completo: relevamiento (desde 2026-11-25)

El sistema se rediseña por completo. Las fases de arriba corresponden al MVP anterior, que **no se toma en cuenta para el diseño**. Fase actual: **relevamiento** (sin diseño ni implementación). Ver `Relevamiento inicial.md` y la sección 0 de `AGENTS.md`.

| Tema del relevamiento | Estado |
|---|:---:|
| Flujo actual (Google Form, Excel, AutoCrat por servicio y por cliente) | Relevado |
| Campos del formulario de MANT (desde la copia en HTML) | Relevado |
| Columnas calculadas del Excel (puntajes, marcas, ID, fotos, logo, firma, mails) | Relevado |
| Hoja `puntaje` de MANT (métodos, EPP, herramientas, vehículo) | Relevado |
| Diferencias entre MANT, PNT y PODA (por encabezados) | Relevado |
| Configuración de AutoCrat (nombre, asunto, cuerpo, destinatarios) | Relevado |
| Plantilla del informe de MANT (`source/templates/Mantenimiento GV.docx`) | Relevado |
| Plantillas del informe de PNT y PODA | Pendiente |
| Hoja `puntaje` de PNT y PODA, y reglas de mail de las demás empresas | Pendiente |
| Equipo de trabajo (varios oficiales, ayudantes y vehículos) | A definir en el diseño |
| Servicio para el Grupo DESA (`Relevamiento Grupo DESA.md`) | Relevado (parte por parte; puntos abiertos en el documento) |

## Log Cronológico de Avances

### 2026-12-01 — Manual de marca y sistema de diseño de InspectIA
- **Logo:** el recuadro de la lupa pasa al mismo azul de las letras (`#082549`); naranja `#F65F1D`. Actualizado en `prototipo/logo-inspectia.svg` y `prototipo/informe/logo-inspectia.svg`.
- **`marca/manual-de-marca.html`:** logo, construcción y espacio de respeto, versiones, color (con tintas y contraste), tipografía (Segoe UI), usos incorrectos y aplicaciones.
- **`marca/sistema-de-diseno.html` y `marca/inspectia-ui.css`:** botones, formularios, tablas, tarjetas, avisos, menú, ventanas, imágenes y colores de gráficos. El naranja es solo marca (un botón principal por pantalla, texto azul encima); los estados usan verde, ámbar y rojo.
- Provisorio: cortes del semáforo de puntaje (85 % / 60 %). - **Aplicado a la maqueta y a la propuesta:** `prototipo/css/style.css` (y los colores de `admin.html`, `campo.html`, `index.html`, `importador.js`) pasan al azul `#082549` con acentos naranja; se regeneraron `logo.png`, la portada y `comercial/Propuesta comercial MTS Control.docx`. Pendiente: migrar los componentes de la maqueta a `inspectia-ui.css`.

### 2026-11-30 — Sucursales de la empresa y de DESA en la maqueta
- **Alta de empresa:** el paso «Sucursales» carga las sucursales de la empresa y, para cada una, la distribuidora, la sucursal/localidad y la zona de DESA.
- **Formulario de campo:** el inspector elige solo la sucursal de la empresa; la distribuidora, la sucursal/localidad de DESA y la zona aparecen solas. El informe muestra los cuatro datos. El dashboard filtra por la sucursal de la empresa; el Inicio de DESA, por distribuidora, zona y sucursal/localidad de DESA.

### 2026-11-30 — Borrador de la base de datos
- Se armó el borrador de **cómo sería la base de todo el sistema**: `Base de datos.md` (explicación, diagrama, reglas, permisos, orden de construcción y puntos a decidir) y `base-de-datos.sql` (PostgreSQL, 9 etapas). Es una propuesta: **no está aprobada, no se ejecutó ni se le pasó un verificador de sintaxis**.
- Decidido: **Vercel (aplicación) con Supabase (base, ingreso y archivos)**; dos tipos de sucursal (la de DESA, con distribuidora y zona, y las propias de cada empresa; la visita guarda ambas) el inspector elige solo la sucursal de la empresa que inspecciona y la sucursal/localidad de DESA, la zona y la distribuidora salen del alta de la empresa; los usuarios de más los autoriza el administrador; histórico solo con puntajes (se retoma luego); fotos y firma en almacenamiento privado; dos correos para una persona en dos empresas; sucursales comunes de DESA **y** propias de cada empresa; PostgreSQL, evaluando Vercel (aplicación) con Supabase (base, ingreso y archivos).
- Pendiente de decisión: región y plan de Supabase y de Vercel, criterio de criticidad (**en espera**), visitas anuladas (**sin definir**).

### 2026-11-30 — Inicio (Grupo DESA) distinto del Dashboard, y roles de la maqueta
- **Inicio = vista del Grupo DESA:** filtros en cascada distribuidora → zona → sucursal; índice de campo (provisorio), contratistas, requieren atención, hallazgos (sin criticidad todavía), cumplimiento por distribuidora/zona/sucursal, ranking (mínimo 4 visitas), cobertura por sucursal y avance semanal por inspector contra el objetivo de 10 (provisorio).
- **Dashboard = el del sistema anterior:** los 8 filtros (empresa, cuadrilla, inspector, sucursal, método MTS, servicio, desde, hasta), cumplimiento global ponderado, 4 indicadores, 4 gráficos (Chart.js), chips de estado y tabla con orden y paginación; la fila abre el informe. Semáforo de la maqueta: 90 % / 75 % (el sistema anterior usaba 90 % / 80 %).
- **Roles de la maqueta (sin usuarios de empresas por ahora):** administrador general (todo: inicio, dashboard, visitas e informes, nueva visita, importar, empresas y usuarios); inspector de la consultora (inicio, dashboard, visitas e informes, nueva visita); visor de la consultora (inicio, dashboard, visitas e informes); usuario Grupo DESA (solo inicio y dashboard).
- El formulario de campo se adapta a PC, tablet y celular (ya no se muestra en un marco de celular).

### 2026-11-30 — Marca InspectIA y maqueta unificada del sistema
- **Cambio de marca:** la consultora pasa de «GV Soluciones» a **InspectIA** (el sistema sigue llamándose MTS Control). Se actualizaron `AGENTS.md`, `Relevamiento inicial.md`, `Relevamiento formulario.md`, el generador de la propuesta comercial y el informe de muestra. El logo es **provisorio** (`prototipo/logo-inspectia.svg`, texto + isotipo); falta el definitivo. Se dejaron sin tocar los códigos de empresa «GV» de los ejemplos de ID, los nombres de archivo de `source/` y el MVP viejo de `docs/`.
- **Maqueta unificada (`prototipo/index.html`, antes `sistema.html`; el formulario de campo pasó a `prototipo/campo.html`):** ingreso con un usuario de ejemplo por rol, menú según el rol, Inicio con KPIs, Visitas e informes (filtros y vista del informe), Nueva visita (el formulario de campo dentro de un marco de celular) y Empresas y usuarios (el alta). Las visitas enviadas desde el formulario pasan al listado (se guardan en el navegador). Atajo de demo: `index.html?u=ag&v=visitas`. Entrada por un login (todavía sin clave: se elige un usuario de ejemplo por rol), con el mismo estilo que el sistema anterior (`css/style.css`). `prototipo/admin.html` y el enlace viejo `docs/?dev#/visitas` redirigen al sistema (el panel viejo sigue en `docs/?mvp`).
- **Informe con las respuestas reales:** al enviar el formulario, la visita viaja completa a la maqueta, que calcula los puntajes con la regla vigente y arma el informe (se imprime o guarda como PDF desde el botón del informe). El cálculo y el HTML salen de un solo módulo (`prototipo/informe/informe-lib.js`) que también usa `informe/generar.cjs` para la muestra; los pesos salen de `Relevamiento formulario.md` con `node prototipo/generar-pesos.cjs` (genera `prototipo/pesos.js`; control de que todo ítem del formulario tenga peso). Semáforo del informe: 90 % o más Satisfactorio, 75 % a menos de 90 % Aceptable, menos de 75 % Requiere atención. Probado de punta a punta (envío → listado → informe). Pendiente: PDF real en el servidor, informes de PNT y PODA distintos de MANT, correcciones de 7 días.
- **Dashboard en la maqueta:** filtros (sector, distribuidora, empresa, fechas), KPIs, evolución semanal, cumplimiento por bloque, por sector, visitas que requieren atención y ranking de contratistas (mínimo 4 visitas; índice **parcial**, solo campo, hasta que existan obrador y siniestralidad). Lo ven administrador general, visor de la consultora, Grupo DESA, y el administrador y el visor de empresa (solo lo suyo).
- **Importar histórico (solo administrador general):** se arrastran planillas .xlsx de Google Forms, se previsualizan (filas nuevas/repetidas, empresas, fechas, avisos) y se importan como visitas históricas (cuentan en el dashboard; no tienen informe armado). Usa el lector de `docs/js` armado en un solo script con `node prototipo/generar-importador.cjs`. Hay una planilla inventada para probar: `prototipo/ejemplo-historico-MANT.xlsx` (`generar-ejemplo-historico.cjs`). Pendiente: asociar cada empresa del Excel con una empresa del sistema y su distribuidora, e importar la nómina de personal y vehículos por Excel (formato definido).

### 2026-11-28 — Cambios al formulario: nivel de tensión y composición de la cuadrilla
- **Nivel de tensión:** ahora se puede elegir BT, MT o ambas (al menos una). Antes era una sola opción. Actualizado en `AGENTS.md` (regla 7), `Relevamiento inicial.md`, `Relevamiento formulario.md` y la maqueta (`prototipo/index.html`, con compatibilidad para borradores viejos).
- **Cuadrilla:** puede ser solo de oficiales (o choferes), solo de ayudantes o mixta. Ya no se exige un oficial: alcanza con una persona. Actualizado en los mismos documentos y en la validación de la maqueta.
- **Presentación:** el nivel de tensión se muestra separado por un guion (`BT - MT`). La muestra del informe (`prototipo/informe/`) se regeneró y ahora muestra `BT - MT`. La maqueta se verificó en Chrome sin ventana: carga sin errores de consola, el nivel de tensión admite BT, MT o ambas (y exige al menos una), con una sola persona (oficial o ayudante) y sin vehículo se puede avanzar, y el paso de vehículos avisa que no hay vehículo; los borradores viejos se migran.
- **Decidido:** sin oficial, sin ayudante o sin vehículo (cuadrilla a pie) ese bloque queda no evaluado; el vehículo ya no es obligatorio. Actualizado en `AGENTS.md`, `Relevamiento formulario.md` y la maqueta.

### 2026-11-28 — Maqueta del alta de empresas y usuarios (`prototipo/admin.html`)
- **Qué es:** página para el administrador general, con datos inventados que no se guardan. Pantallas: lista de empresas, alta en 6 pasos (datos con modalidad Consultora o Licencia, sucursales y zonas, destinatarios por sector, nómina, usuarios iniciales y confirmación), ficha de empresa (datos, nómina, usuarios, historial), usuarios (con pedidos de recuperación de clave) y registro de cambios.
- **Reglas que muestra:** CUIT y código sin repetir; zonas por sucursal; hasta 4 destinatarios por sector; límites de 1 administrador, 2 inspectores y 2 visores; inspectores por validar; importación de nómina con vista previa y errores por fila (lo importado queda validado); baja de empresa en cascada y reactivación; mails de ejemplo (alta, validación de inspector y clave actualizada).
- **Link para probarla:** https://vanessanovoa.github.io/mts-control/prototipo/admin.html (GitHub Pages sirve `main` desde la raíz; es público y los datos son inventados, no guarda nada).
- **Prueba:** se verificó en Chrome sin ventana todo el recorrido, sin errores de consola. La prueba encontró un error (los nombres con coma rompían la planilla de personal), ya corregido. En la maqueta la planilla es .csv; en el sistema real será Excel.

### 2026-11-28 — Estructura y alta de empresas
- **Entregable:** `Relevamiento Estructura y alta.md` (nuevo), con la regla 15 en `AGENTS.md`.
- **Decidido:** el alta la hace el administrador general; un solo CUIT por empresa; primero se define la sucursal y después sus zonas; destinatarios del mail por sector (nombre y correo); la nómina de personal y vehículos no es obligatoria al alta, se carga uno por uno o por Excel con una planilla descargable, y siempre se valida; no se identifica al responsable de HyS por ahora. Después: una sucursal puede tener más de una zona; lo importado por Excel lo hace el administrador general y queda validado; usuarios: la consultora crea los administradores de cada empresa, estos cargan el resto (el inspector queda por validar) y la consultora crea visores de solo lectura.
- **Decidido después:** el «administrador de la consultora» pasa a llamarse **administrador general**; Grupo DESA es un visor de todas las empresas; el administrador general crea los usuarios iniciales y luego cada empresa da de alta inspectores y visores; el inspector no trabaja hasta ser validado; primer ingreso con cambio de clave; mails de confirmación (alta de empresa y validación de inspector); baja y reactivación de empresa (solo el administrador general, con historia guardada) y de personas, vehículos e inspectores (por la empresa); registro de fecha y autor de todo cambio. Contexto: a futuro se unifica con `Sicop-cumplimiento`.
- **Decidido después:** DESA ve todo y no modifica nada (y conserva los informes de empresas dadas de baja); recuperación de clave por mail al administrador general y respuesta al usuario cuando la actualiza; el mail de alta va al administrador de la empresa (texto después). Se armó una **tabla de permisos propuesta** (punto 7.1 de `Relevamiento Estructura y alta.md`).
- **Decidido después:** el administrador de empresa edita los destinatarios y valida lo pendiente de su nómina (también el administrador general); el inspector ve lo que hizo y lo de su empresa; cada empresa ve solo lo suyo; la clave de recuperación es provisoria y se cambia al entrar. **Importante:** inicialmente la consultora hace todas las visitas y las empresas no ingresan al sistema; al dar de alta se indica la **modalidad** (**Consultora** o **Licencia**), que se puede cambiar después.
- **Decidido después:** una empresa se da de alta cuando el Grupo DESA la solicita (se le piden los datos); sin usuarios, el mail de alta va a los destinatarios cargados; la nómina que entrega la empresa la importa el administrador general (queda validada); el inspector de la consultora sigue las mismas reglas que el de empresa.
- **Decidido después:** modalidades **Consultora** y **Licencia**; el inspector de la consultora ve todas las empresas y modifica solo sus trabajos; los destinatarios van por sector (sin destinatarios por sucursal); el código de empresa se elige al alta y solo se verifica que no se repita; borradores sencillos de los 4 mails en el punto 9.1.
- **Decidido después:** a la empresa que DESA solicita se le piden solo los datos necesarios para el alta (punto 2, sucursales y zonas, destinatarios por sector y, si la tiene, la nómina).
- **Decidido después:** los mails van en tono formal («ya puede»); el mail de validación de un inspector va al inspector con copia al administrador de la empresa; cada empresa tiene por ahora 1 administrador, 2 visores y 2 inspectores (más requiere autorización).
- **Decidido después:** los textos de los mails quedan como están por ahora; el administrador de empresa también da de baja y reactiva visores.
- **Roles revisados:** administrador general (hace todo; 2 personas), administrador de empresa (no hace visitas; puede modificar una visita dentro de 7 días, con registro), inspector de la consultora y de empresa (este solo inspecciona a su empresa), visor de la consultora (ve todo), visor de empresa y Grupo DESA (visor que ve todo, con filtro por las 4 distribuidoras). Un usuario por empresa; se descartan los roles del sistema anterior.
- **Pendiente:** qué más puede hacer Grupo DESA.

### 2026-11-28 — Servicio para el Grupo DESA
- **Qué es:** el sistema también informa al Grupo DESA el estado de sus contratistas (aquí «empresa»). Detalle en `Relevamiento Grupo DESA.md` (nuevo), con punto 8 agregado en `Relevamiento inicial.md` y regla 14 en `AGENTS.md`.
- **Relevado:** estructura grupo → distribuidoras → zonas → sucursales; empresa cargada una sola vez y asociada a varias distribuidoras; quién ve qué; matriz de inspección por empresa; criticidad (Crítico, Mayor, Menor) distinta del peso; desvíos y alertas con criticidad; ranking e índice provisorios (campo 50 %, obrador 20 %, siniestralidad 30 %); planificación por inspector (10 visitas por semana); visita de obrador como tipo de visita; base legal con recordatorios.
- **Origen:** Excel de relevamiento de DESA en `source/templates/` (no se sube al repositorio). El documento no copia sucursales, direcciones ni contactos.
- **Pendiente:** criterio de ítem crítico, seguimiento de desvíos, cálculo definitivo del ranking, matriz de cada empresa, planificación, ítems del obrador, base legal y sus responsables (lista completa en el documento).

### 2026-11-28 — Primera maqueta del formulario (`prototipo/`)
- **Qué es:** maqueta HTML para celular (`prototipo/index.html`, con `catalogo.js` y `demo.js`) para probar cómo carga el inspector. No guarda en servidor, no calcula puntajes y no envía mails. Todos los datos de `demo.js` son inventados.
- **Pasos:** Inicio (empresa y sector), Equipo, Visita, Métodos, EPP, Vehículos y herramientas, Fotos y observación general, Firma.
- **Decisiones del usuario que recoge:**
  - Un solo formulario para todos los sectores; se elige primero la empresa (solo el consultor) y después el sector.
  - Personas y vehículos salen de la nómina de la empresa; si no están, se cargan al vuelo (persona: nombre, DNI y cargo; vehículo: dominio, marca, modelo y tipo) y quedan pendientes de validar. Si siguen pendientes en una visita posterior, se marcan como BLOQUEADOS.
  - Cargos: oficial, ayudante y chofer (el chofer se evalúa como oficial).
  - Métodos: hasta 10, sin repetir, con los 10 pasos obligatorios y la pregunta «¿analizar otro método?».
  - EPP por persona (SI / NO / N/A y, si es SI, Bien / Regular / Mal). Herramientas y vehículo por vehículo.
  - Fotos de 1 a 5 (al menos una), observación general, firma dibujada en pantalla y borrador automático.
  - Edición posterior: inspector y administrador, hasta 1 semana, con la versión anterior guardada y mail «CORREGIDO».
- **Hallazgos al leer las planillas:** la hoja `puntaje` de PNT y de PODA es una copia de la de MANT, así que **faltan los pesos reales de PNT y PODA**. Los 10 métodos son idénticos en los tres servicios. EPP del oficial: PNT usa «Guantes dieléctricos» (sin «Clase 2») y no tiene protector de brazos ni de piernas. Herramientas: 8 ítems comunes, 7 propios de PNT y 7 propios de MANT y PODA (22 en total). Vehículo: 11 ítems iguales.
- **Confirmado después:** «Guantes dieléctricos» es un solo ítem en los tres servicios (sin «Clase 2»); los 10 métodos son iguales en MANT, PNT y PODA.
- **Prueba de la maqueta:** se corrigió el botón de nivel de tensión (no se veía marcado) y se quitó el campo «Tipo de tarea». El usuario dio por buena la versión 1 del formulario («por ahora quedaría así»).
- **Entregable:** `Relevamiento formulario.md` (raíz del repo) con el flujo, los campos y las reglas del formulario, los hallazgos, los puntos abiertos y el catálogo completo con los pesos de MANT.
- **Decidido después:** los pesos de PNT y PODA son los de MANT; «Regular» y «Mal» restan puntos.
- **Escala de estado y pesos provisorios:** Bien suma el 100 % del peso, Regular el 50 % y Mal 0 %. Las 7 herramientas propias de PNT llevan peso 2 (provisorio).
- **Decidido después:** se saca el campo «Tipo de tarea» del formulario; el informe de PNT y PODA usa por ahora la plantilla de MANT; el chofer suma puntos como oficial.
- **Pendiente:** destinatarios del mail; cómo la empresa habilita lo pendiente.

### 2026-11-26 — Respuestas del usuario
- La plantilla del informe de MANT está en `source/templates/Mantenimiento GV.docx` y es el formato de referencia. Relevada (estructura en `Relevamiento inicial.md`).
- El mail va a 1 a 4 personas de la empresa evaluada, con copia a la consultora.
- Los 10 métodos MTS aplican a los tres servicios.

### 2026-11-25 — Relevamiento para el rediseño completo
- **Decisión:** el sistema se rediseña por completo. Lo ya construido (MVP) no condiciona el diseño. Todavía no se diseña: se está relevando cómo se trabaja hoy.
- **Cómo se trabaja hoy:** un Google Form por servicio y por cliente; cada uno guarda en su propio Excel y cada Excel ejecuta su propio AutoCrat (PDF en Drive y mail). No existe un sistema propio. El `source/visita_campo/` es solo una copia en HTML del formulario de MANT.
- **Excel:** pasa a ser solo para importar el histórico y después se jubila. Calcula puntajes, marcas X, ID, fotos, logo, firma y destinatarios, y esas funciones hay que cubrirlas.
- **Multi-cliente:** hoy 5 empresas (con mails y logo) y 3 inspectores (con imagen de firma). El relevamiento usa un solo cliente de ejemplo, pero el sistema debe admitir N clientes sin cambios de código.
- **Configuración por cliente:** métodos MTS (crear nuevos y definir cuáles usa cada empresa), herramientas, vehículos y destinatarios.
- **Equipo variable:** puede haber varios oficiales, varios ayudantes (o ninguno) y varios vehículos por inspección. Se define en el diseño.
- **Reglas aclaradas:** el nivel de tensión es una sola opción; el destinatario del mail depende de cada empresa.
- **Hallazgos de las planillas:** pesos escritos a mano dentro de las fórmulas, fórmulas de MANT que apuntan a la fila siguiente (`$MK3`), puntajes mal calculados y errores de copia en AutoCrat (nombre de archivo de PNT dice «MANT», asunto de PODA dice «PNT»).
- **Entregable:** `Relevamiento inicial.md` en la raíz del repo, con el detalle y los puntos abiertos.
- **Tarea inmediata:** conseguir la plantilla del informe de AutoCrat, relevar PNT y PODA en detalle y cerrar los puntos abiertos antes de empezar el diseño.

### 2026-11-24 — MVP: Fases 2, 4, 5, 6, 7 y 8
- **Hallazgo clave:** las celdas `puntaje1..total` de las planillas están mal calculadas (denominador 0 como `25 / 0`, vehículo `0 / 30`, totales mayores al 100% como `134 / 126`). El parser ya **no las usa**: recalcula todo desde las respuestas crudas (SI / NO / N/A) con los pesos de la hoja `puntaje` (`js/pesos.js`). Los totales por método (28, 29, 28, 28, 26, 28, 28, 27, 27, 26) y por rubro (39, 15, 42, 30) coinciden con el plan.
- **Regla de puntaje:** SI suma el peso; NO o vacío suma 0; N/A suma 0 y descuenta su peso del denominador. «SI, Mal» cuenta como cumplido y se informa aparte en la ficha.
- **Bloque sin ninguna respuesta = no evaluado** (no suma ni penaliza). Importa porque el checklist de vehículo está vacío en 41 de 44 filas de PNT, 102 de 104 de MANT y las 3 de PODA. Con la regla anterior las visitas críticas eran 78%; ahora 18%.
- **Validación contra las planillas:** coinciden 127/128 numeradores en PNT, 27/27 en MANT y 15/17 en PODA. Las 3 diferencias son errores de la planilla (MTS-10 aparece con 27 puntos sobre un máximo de 26, y un `puntaje4 = 28 / 0` donde el selector dice "No Aplica").
- **Columnas por nombre de encabezado**, no por posición. Se corrigió un bug del `loader.js` anterior (precedencia de operadores que pisaba columnas). Equivalencias de escritura para ítems (cédula verde = cédula, extintor = matafuego) y para empresas (`normalizarEmpresa`).
- **Umbrales:** crítica < 80 %, regular 80–89,9 %, excelente ≥ 90 % (PDF, sección 4.2).
- **Se reemplazó `worker.bundle.js`** (copia de SICOP, con hojas de Empleados/Vehículos que no son de MTS) por SheetJS 0.20.3 limpio en `vendor/xlsx.full.min.js`.
- **Vistas:** dashboard (filtros combinados, hero, 4 KPIs, 4 gráficos Chart.js, tabla), Visitas (con ficha lateral), Importar (multi-archivo con previsualización y avisos) y exportación a Excel y PDF con los filtros activos.
- **Pruebas:** `npm test` (14 pruebas; las del Excel se omiten si no existe `source/`). Prueba extremo a extremo con Edge headless: importar los 3 archivos, filtros, ficha, búsqueda, exportar, recargar y vista móvil, sin errores de consola.
- **Pendiente / decisiones abiertas:** Fase 3 (Supabase), rubros por oficial (la planilla tiene un solo juego de respuestas por cuadrilla), definir si «SI, Mal» debe restar puntos.

### 2026-11-24 — Fase 1: Estructura base y shell
- Plan de referencia: `plan implemntacionmts control.pdf` (8 fases, importador Excel + dashboard). El DOCX "Plan de Implementación (actualizado)" propone un modelo distinto (formulario web propio, 17 tablas) y **no** es el que se está siguiendo.
- Ya existían: `docs/index.html` (login + shell), `css/style.css`, `vendor/`, `img/logo.png`, `config.js`, `estado.js`, `permisos.js`, `util.js`, `validadores.js`, `loader.js`, `rules.js`, `ui/modal.js`, `ui/drawer.js`.
- Se agregaron: `js/app.js` (sesión, menú por rol, router por hash), `js/backend/memoria.js` (modo `?dev`, roles por correo `admin@/auditor@/revisor@dev.local`) y `js/views/pendiente.js` (marcador de las vistas de fases 3, 5 y 6).
- Pendiente de la fase: abrir `docs/index.html?dev` en un servidor local y confirmar que carga sin errores de consola (no hay Node/servidor verificado en esta sesión).
- Tarea siguiente: Fase 2 (parser `loader.js` y motor `rules.js` con tests contra los 3 Excel de `source/`).

### 2026-11-23 — Fase 0: Descubrimiento, Análisis y Planificación
- **Inspección de Archivos de Muestra (`source/`):**
  - Se analizaron los archivos `Visita de Campo MANT GV.xlsx` (Mantenimiento), `Visita de Campo PNT GV.xlsx` (Pérdidas No Técnicas) y `Visita de Campo PODA GV.xlsx` (Poda).
  - Se definieron los 3 tipos de servicios operativos: **MANT** (Mantenimiento), **PNT** (Pérdidas No Técnicas) y **PODA** (Poda).
  - Se identificaron las columnas clave de filtrado: `Empresa`, `N° de Cuadrilla` (variaciones de columna C y NV), `Sucursal` (I o H), `Inspector` (J o I) y `Fecha de Visita`.
- **Estructura Dinámica de Métodos de Trabajo (MTS):**
  - Se verificó que en cada visita se eligen hasta 4 métodos de trabajo técnico entre 10 definidos:
    - Slot 1 (`Método de Trabajo Aplicado - 1`) $\rightarrow$ evaluado en `puntaje1`.
    - Slot 2 (`Seleccione 2° Método`) $\rightarrow$ evaluado en `puntaje2`.
    - Slot 3 (`Seleccione 3° Método`) $\rightarrow$ evaluado en `puntaje3`.
    - Slot 4 (`Seleccione 4° Método`) $\rightarrow$ evaluado en `puntaje4`.
  - Si un slot no se utiliza, indica `"No Aplica"` y no se penaliza el puntaje.
  - Catálogo detectado de 10 métodos: `MTS-01` (Proximidad), `MTS-02` (Sin Tensión), `MTS-03` (Con Tensión), `MTS-04` (Escalera Simple), `MTS-05` (Escalera Doble), `MTS-06` (Barquilla), `MTS-07` (Hidrogrúa), `MTS-08` (Motosierra), `MTS-09` (Chipeadora), `MTS-10` (Conducción).
  - Evaluaciones operativas fijas: `puntajeoficial`, `puntajeayudante`, `puntajevehiculo`, `puntajeherramientas` y `total`.
- **Inspección del Repositorio de Referencia (`D:\github sicop\Sicop-cumplimiento`):**
  - Se validó la arquitectura estática (`docs/`) compatible con GitHub Pages.
  - Se estudió el flujo de login, roles (`admin`, `trabajador`, `revisor`), Row Level Security en Supabase y el modo de pruebas offline en memoria (`?dev`).
- **Definición de Documentos Clave:**
  - Creación y actualización de `agents.md` con las especificaciones técnicas completas y catálogo MTS.
  - Creación y actualización de `progress.md`.
  - Elaboración y actualización del Plan de Implementación Integral en el artefacto `plan_implementacion_mts_control.md`.
