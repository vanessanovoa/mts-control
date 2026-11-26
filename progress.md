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
| Plantilla del informe (Google Doc de AutoCrat) | Pendiente |
| Hoja `puntaje` de PNT y PODA, y reglas de mail de las demás empresas | Pendiente |
| Equipo de trabajo (varios oficiales, ayudantes y vehículos) | A definir en el diseño |

## Log Cronológico de Avances

### 2026-11-25 — Arquitectura en VPS, fotos en Storage y procedimientos
- **Arquitectura rediseñada:** se descarta GitHub Pages. La web corre en un VPS propio con proxy HTTPS, servidor de la aplicación con render en el servidor y worker (PDF, mail, tareas). Todo salvo el login está detrás de la sesión; Supabase queda detrás del VPS y el navegador no recibe claves. Capas de seguridad: repo privado, sesión segura con CSRF, TOTP para roles globales, límite de intentos, HSTS + CSP, VPS endurecido, Cloudflare opcional y auditoría. Diagrama nuevo en `diseno/img/arquitectura.png`.
- **Imágenes:** fotos de la tarea en Supabase Storage privado (entregadas por el servidor); logos y firmas en base64 en la base.
- **Procedimientos:** tabla de la sección Ayuda actualizada (Admin empresa corrige y da de alta Visitantes, validación y aprobación de Inspectores, firma por visita, backup y depuración).
- Cambios aplicados en el documento de Claude Docs y en `Diseño inicial.md`.
- Pendiente: proveedor de VPS y dominio, Cloudflare, SvelteKit o Next.js, proveedor de correo; pasar el repositorio de GitHub a privado.

### 2026-11-25 — Diseño inicial v1 subido al repo
- Se exportó el documento de Claude Docs («MTS Control · Diseño del sistema (v1)») a `Diseño inicial.md`, con los diagramas en `diseno/img/` (modelo de datos, boceto del Inicio, arquitectura). Se quitó la mención del autor por ser un repo público.
- El relevamiento **sigue abierto** en paralelo; el diseño v1 queda en revisión.
- Decisiones incorporadas por el usuario en el documento: flujo de alta con aprobación de Inspectores, alta por correo con varias asignaciones, desplegable de empresa, firma dibujada en cada visita, escala SI/NO/N/A + estado Bien/Regular/Mal, imágenes en base64 dentro de la base, sucursales por empresa, Admin empresa corrige visitas de su empresa, uso en campo sin señal, backup SQL y depuración de datos de más de 13 meses.
- Pendiente: definir qué es «empresa» (contratista o cliente con contratistas), qué son los «documentos», y corregir dos inconsistencias del documento (Arquitectura menciona Storage; tabla de procedimientos desactualizada).

### 2026-11-25 — Fin del relevamiento, inicio del diseño
- El relevamiento de la situación actual se da por terminado.
- Comienza la fase de **diseño**: debe cubrir todo lo que hoy hacen Google Forms, el Excel y AutoCrat.
- Los puntos abiertos del relevamiento no se siguen relevando: se resuelven como decisiones de diseño.
- Borrador del diseño v1 (en Claude Docs, «MTS Control · Diseño del sistema (v1)»): 5 roles (Administrador y Consultor globales; Admin empresa, Inspector y Visitante creados por empresa), modelo de datos, configuración base + ajustes por empresa, motor de puntaje con checklist por persona y vehículo, vistas (Inicio, Visitas, Métricas y reportes, Recursos, Usuarios, Configuración) y flujo de la visita. En revisión con el usuario.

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
