# Registro de Avance · MTS Control

Documento de seguimiento del avance, estado de tareas y registro cronológico de implementación del sistema **MTS Control**.

---

## Estado Global del Proyecto

| Fase | Descripción | Estado |
|---|---|:---:|
| **Fase 0** | Análisis de requisitos, muestra de archivos y plan de implementación | **COMPLETADO** |
| **Fase 1** | Estructura base del proyecto y assets (copia adaptada de UI y vendor) | **COMPLETADO** (falta probar en navegador) |
| **Fase 2** | Motor de carga y parser de Excel (`loader.js` y `rules.js`) con tests | *Pendiente* |
| **Fase 3** | Base de datos Supabase (esquema SQL, RLS y función de usuarios) | *Pendiente* |
| **Fase 4** | Dashboard interactivo (KPIs, gráficos por sector y filtros combinados) | *Pendiente* |
| **Fase 5** | Vista de Inspecciones / Visitas (tabla, búsqueda, drawer de detalle) | *Pendiente* |
| **Fase 6** | Importador masivo multi-archivo con previsualización y validación | *Pendiente* |
| **Fase 7** | Exportación de reportes ejecutivos (PDF y Excel) | *Pendiente* |
| **Fase 8** | Despliegue en GitHub Pages y guía de configuración final | *Pendiente* |

---

## Log Cronológico de Avances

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
