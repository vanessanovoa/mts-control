# Contexto para Agentes y Desarrolladores · MTS Control (Visitas de Campo)

Este documento contiene el contexto integral, arquitectura, decisiones de diseño, convenciones y normas operativas para el desarrollo y mantenimiento del sistema **MTS Control (Visitas de Campo)**.

---

## 0. Rediseño en curso (2026-11-25) · LEER PRIMERO

El sistema se va a **rediseñar por completo**. Estado actual: fase de **relevamiento**; todavía no hay diseño aprobado y no se debe proponer ni implementar hasta que el usuario lo pida. El detalle está en `Relevamiento inicial.md` (cómo se trabaja hoy y alcance) y en `Relevamiento formulario.md` (cómo es el formulario de carga, versión 1, con el catálogo de ítems y pesos), ambos en la raíz del repo. La maqueta del formulario está en `prototipo/` (datos de ejemplo inventados; no es el sistema).

Decisiones y reglas vigentes:
1. **Lo ya construido no condiciona el diseño.** El MVP (`docs/`, parser, motor de puntajes, dashboard) y las secciones 1 a 5 de este archivo describen el sistema anterior. No se usan como base ni para justificar decisiones.
2. **Cómo se trabaja hoy:** un Google Form por servicio (MANT, PNT, PODA) y por cliente; cada uno guarda en su propio Excel (con fórmulas de puntaje, ID, fotos, logo, firma y destinatarios) y cada Excel ejecuta su propio AutoCrat, que genera un PDF en Drive y lo manda por mail. No existe ningún sistema propio.
3. **El Excel será solo para importar el histórico.** Cuando el sistema esté habilitado, el Excel se jubila y queda únicamente el sistema nuevo.
4. **Multi-cliente (N empresas):** hoy hay 5 empresas, con sus mails y su logo, y 3 inspectores con la imagen de su firma. El relevamiento se hace con un solo cliente de ejemplo, pero agregar clientes no debe requerir cambios de código.
5. **Todo lo configurable se define por cliente:** métodos MTS (se pueden crear nuevos y definir cuáles usa cada empresa), matriz de herramientas, matriz de vehículos, destinatarios de mail.
6. **Equipo de trabajo variable:** puede haber más de un oficial, más de un ayudante (o ninguno) y más de un vehículo por inspección; la cuadrilla puede ser solo de oficiales, solo de ayudantes o mixta, y puede no tener vehículo (cuadrilla a pie); como mínimo hay una persona. Sin oficial, sin ayudante o sin vehículo (con sus herramientas), ese bloque queda no evaluado. Cómo se modela y se puntúa se decide en el diseño.
7. **Nivel de tensión:** se elige BT, MT o ambas (al menos una). *(Cambio del 2026-11-28: antes era una sola opción.)*
8. **El destinatario del mail depende de cada empresa** (en la planilla actual: CyR por sucursal; el resto por empresa).
9. **Formulario HTML de referencia:** `source/visita_campo/` es una copia en HTML (Flask) del formulario de MANT. Sirve como plantilla de campos y no está en producción.
10. **Fórmulas del Excel que el sistema nuevo debe reproducir a partir de las respuestas:** marcas X por método, método aplicado, puntajes 1 a 4, puntajes de oficial, ayudante, herramientas y vehículo, total, ID por servicio, fotos, logo, firma y destinatarios. No heredar los pesos escritos a mano en cada fórmula ni los errores de las planillas.
11. **Regla de puntaje de las planillas:** SI suma el peso; NO o vacío suma 0; N/A suma 0 y descuenta su peso del denominador; un bloque sin respuestas se considera no evaluado. Escala de pesos: Alto 3, Moderado 2, Bajo 1. En EPP y herramientas el estado resta puntos: Bien suma el 100 % del peso, Regular el 50 % y Mal 0 % (el denominador no cambia).
12. **Repositorio público:** no subir `source/` ni datos de personas, ni correos de contacto en los documentos. Los datos de `prototipo/` son inventados y deben seguir siéndolo.
13. **Decisiones del formulario (resumen; detalle en `Relevamiento formulario.md`):** un solo formulario para todos los sectores; el consultor elige empresa y después sector; personal y vehículos salen de la nómina de la empresa (clave: DNI y dominio, siempre dentro de la empresa, sin mezclar datos entre empresas) y lo agregado al vuelo queda pendiente de validar, con aviso de bloqueo si sigue pendiente en una visita posterior; hasta 10 métodos sin repetir con los 10 pasos obligatorios; EPP por persona (el chofer cuenta como oficial); herramientas y vehículo por vehículo; de 1 a 5 fotos; firma dibujada; el mail sale al enviar; el inspector y el administrador pueden corregir hasta 1 semana, con versión anterior guardada y mail «CORREGIDO»; el tipo de tarea ya no se pide.

Pendientes del relevamiento (detalle en la sección «Puntos abiertos» de `Relevamiento formulario.md`): destinatarios del mail y a quién se avisa un bloqueo, cómo la empresa valida lo pendiente desde el informe, métodos y sectores por empresa, rol en la visita distinto del cargo, importación del histórico, copias HTML de PNT y PODA y qué muestra la sección «Tareas» del informe. Informe PDF: ya hay una muestra (`prototipo/informe/`, descrita en la sección 4.11 de `Relevamiento formulario.md`) y cada visita lleva un código `VC` + sector + `-` + código de empresa + `-` + número de 3 dígitos (por sector y empresa, se asigna al enviar; las correcciones agregan la versión). Pesos de PNT y PODA: son los de MANT (las 7 herramientas propias de PNT llevan peso 2, provisorio). Informe de PNT y PODA: por ahora la plantilla de MANT.

14. **Servicio para el Grupo DESA (detalle en `Relevamiento Grupo DESA.md`):** el sistema informa a DESA el estado de sus contratistas (lo que aquí es «empresa»). Estructura grupo → distribuidoras → zonas → sucursales; una empresa se carga una sola vez y puede estar asociada a varias distribuidoras (se clasifica al darla de alta); DESA y la consultora ven todo y cada empresa solo lo suyo, de todas sus distribuidoras; la matriz de inspección se define por empresa; la criticidad (Crítico, Mayor, Menor) es distinta del peso; los desvíos y la alerta a DESA se registran con su criticidad; ranking e índice provisorios (campo 50 %, obrador 20 %, siniestralidad 30 %); planificación por inspector con objetivo de 10 visitas por semana; el obrador es un tipo de visita; la base legal se carga y se actualiza con recordatorios. Se incorpora parte por parte.

15. **Alta de empresas y estructura (detalle en `Relevamiento Estructura y alta.md`):** el alta la hace el administrador general; datos: razón social, CUIT (uno solo por empresa), código, logo (opcional), estado y sectores; primero se define la sucursal y después sus zonas; los destinatarios del mail (nombre y correo) se cargan por sector; la nómina de personal y de vehículos no es obligatoria al alta, se carga uno por uno o por una planilla Excel descargable con formato definido, y siempre debe validarse; una sucursal puede tener más de una zona; lo importado por Excel lo hace el administrador general y queda validado; usuarios: el administrador general (antes «administrador de la consultora») crea los usuarios iniciales de cada empresa y puede seguir creando; luego cada empresa da de alta inspectores y visores de su empresa; el inspector no puede trabajar hasta que el administrador general lo valide (y reactivarlo lo exige de nuevo); Grupo DESA es un visor de todas las empresas (por ahora ve todo y no modifica nada, y sus informes siguen disponibles aunque la empresa esté de baja); recuperar clave envía un mail al administrador general y, cuando este la actualiza, se le responde al usuario; el mail de alta de empresa va al administrador de la empresa; hay una tabla de permisos en `Relevamiento Estructura y alta.md` (7.1): el administrador de empresa edita los destinatarios y valida lo pendiente de su nómina, el inspector ve lo que hizo y lo de su empresa y cada empresa ve solo lo suyo; la clave de recuperación es provisoria; **modalidad de la empresa (obligatoria al alta):** **Consultora** (la consultora hace todas las visitas y la empresa **no ingresa al sistema**: contrata el servicio y recibe los informes por mail) o **Licencia** (la empresa contrata el sistema y tiene sus propios usuarios) (punto 2.1); **roles:** administrador general (hace todo; por ahora 2 personas), administrador de empresa (no hace visitas; puede modificar una visita dentro de los 7 días, con registro), inspector de la consultora (ve todas las empresas y modifica solo sus trabajos), inspector de empresa (solo inspecciona a su empresa), visor de la consultora (ve todo), visor de empresa (solo su empresa) y Grupo DESA (visor que ve todo y filtra por las 4 distribuidoras); un usuario no se comparte entre empresas (dos empresas, dos usuarios); se descartan los roles del sistema anterior; por ahora cada empresa tiene 1 administrador, 2 visores y 2 inspectores (más requiere autorización); el mail de validación de un inspector va al inspector con copia al administrador de la empresa; los mails llevan tono formal («ya puede»); el código de empresa se elige al alta y no puede repetirse; los destinatarios del mail van por sector, sin destinatarios por sucursal; una empresa se da de alta cuando el Grupo DESA la solicita y la consultora le pide los datos; sin usuarios, el mail de alta va a los destinatarios cargados y la nómina que entrega la empresa la importa el administrador general (queda validada); el inspector de la consultora sigue las mismas reglas que el de empresa; el primer ingreso obliga a cambiar la clave; mail de confirmación al dar de alta una empresa y al validar un inspector; la baja de una empresa la hace solo el administrador general y baja todo lo suyo (queda oculto, con historia guardada y reactivable); la empresa da de baja y reactiva personas, vehículos e inspectores; todo cambio se guarda con fecha y autor; a futuro personas y vehículos se controlarán como en `Sicop-cumplimiento` y se unificarán. Sin datos de personas ni correos en el repositorio.

16. **Base de datos (borrador pedido por el usuario el 2026-11-30, NO aprobado):** `Base de datos.md` explica el modelo y `base-de-datos.sql` es el borrador en PostgreSQL (sin ejecutar ni validar). Ideas centrales: N empresas por datos, todo lo configurable es dato, permisos por fila (cada empresa ve solo lo suyo; DESA ve también las empresas de baja), bajas lógicas, respuestas crudas con el peso del día y puntajes recalculables, versión anterior archivada en cada corrección y registro de cambios. Decidido el 2026-11-30: una persona en dos empresas usa dos correos; dos tipos de sucursal: la sucursal/localidad de DESA (distribuidora → sucursal → zonas, común al grupo) y las sucursales propias de cada empresa (`sucursal_empresa`), el inspector elige solo la sucursal de la empresa y la sucursal/localidad de DESA, la zona y la distribuidora salen de los datos cargados en el alta; cada visita guarda ambas; PostgreSQL con **Vercel (la aplicación) y Supabase (base, ingreso y archivos)**; el inspector elige la sucursal de la empresa que inspecciona; los usuarios de más los autoriza el administrador. Los puntos que faltan decidir están en la sección 9 de `Base de datos.md`.

17. **Marca y sistema de diseño (2026-12-01):** la marca InspectIA usa **un solo azul `#082549`** (letras y recuadro de la lupa) y **naranja `#F65F1D`**. Manual en `marca/manual-de-marca.html`; componentes (botones, tablas, formularios, avisos, imágenes, gráficos) en `marca/sistema-de-diseno.html` con la hoja `marca/inspectia-ui.css`. Reglas: el azul es la base; el naranja marca lo importante (un botón principal por pantalla, texto azul sobre naranja) y no se usa como advertencia (ámbar, rojo y verde para estados). Cortes del semáforo provisorios. La maqueta de `prototipo/` y la propuesta comercial (`comercial/generador/`) ya usan los colores nuevos (la maqueta aún con su propia hoja `css/style.css`, no con `inspectia-ui.css`).

---

## 1. Propósito y Alcance del Sistema (sistema anterior, no usar como base)

**MTS Control** es una plataforma web analítica y de gestión orientada a consolidar, auditar y visualizar las inspecciones técnicas de campo realizadas a cuadrillas y contratistas.
El sistema unifica los formularios y planillas de inspección según el tipo de servicio:
- **MANT:** Mantenimiento
- **PNT:** Pérdidas No Técnicas (inspección de fraudes, acometidas, normalización de medidores)
- **PODA:** Poda y despeje de electroductos

El sistema procesa las métricas de seguridad y calidad, y presenta un **Dashboard Ejecutivo e Interactivo** con filtrado granular y reportes descargables.

### Características Principales:
- **Importador de Excel flexible:** Permite arrastrar múltiples archivos de inspección (`.xlsx` provenientes de Google Forms / AutoCrat) y consolidarlos automáticamente.
- **Filtros dimensionales:** Empresa contratista, N° de Cuadrilla, Inspector, Sucursal/Zona, Rango de Fechas, Tipo de Servicio y **Método de Trabajo Aplicado**.
- **Motor de análisis de métodos y puntajes:**
  - **4 Métodos dinámicos evaluados (de 10 métodos MTS posibles):**
    - `puntaje1`: Puntaje del método elegido en `Método de Trabajo Aplicado - 1`
    - `puntaje2`: Puntaje del método elegido en `Seleccione 2° Método`
    - `puntaje3`: Puntaje del método elegido en `Seleccione 3° Método`
    - `puntaje4`: Puntaje del método elegido en `Seleccione 4° Método`
    *(Si no se aplica un método adicional, la celda indica "No Aplica" y no penaliza el cálculo).*
  - **Catálogo de 10 Métodos de Trabajo Seguro (MTS):**
    1. `MTS-01 Trabajo en Proximidad de Tensión`
    2. `MTS-02 Trabajo sin Tensión`
    3. `MTS-03 Trabajo con Tensión`
    4. `MTS-04 Trabajos con Escalera Simple`
    5. `MTS-05 Trabajos con Escalera Doble`
    6. `MTS-06 Trabajos desde Barquilla`
    7. `MTS-07 Trabajos con Hidrogrúa`
    8. `MTS-08 Trabajos con Motosierra`
    9. `MTS-09 Trabajos con Chipeadora`
    10. `MTS-10 Conducción con Vehículos`
  - **Puntajes Fijos Operativos:**
    - `puntajeoficial`: Condiciones y desempeño del Oficial
    - `puntajeayudante`: Condiciones y desempeño del Ayudante
    - `puntajevehiculo`: Inspección del Vehículo / Hidroelevador
    - `puntajeherramientas`: Herramientas de mano y eléctricas
    - `total`: Puntaje Consolidado de la Visita
- **Fórmula de cálculo:** Por cada sector y visita:
  $$\text{Cumplimiento (\%)} = \frac{\sum \text{Puntaje Obtenido}}{\sum \text{Puntaje Asignado}} \times 100$$
- **Despliegue estático 100%:** Publicable en **GitHub Pages** desde la carpeta `docs/`.
- **Backend Serverless (Supabase):** Autenticación segura (email + contraseña), PostgreSQL con Row Level Security (RLS) y Edge Functions para administración de usuarios sin exponer claves maestras.

---

## 2. Repositorio de Referencia y Reglas de Precaución

El sistema se basa estructural y visualmente en:
`D:\github sicop\Sicop-cumplimiento`

### Reglas Críticas de Precaución:
1. **Comandos fuera del repositorio:** Cualquier comando de terminal fuera de `d:\gv MTS Control` está **estrictamente prohibido** a excepción de comandos de lectura (ej. inspección de archivos o directorios de referencia). Cualquier comando de escritura externo debe ser consultado previamente con el usuario.
2. **Seguridad y Claves:** Jamás guardar la `service_role` ni tokens con privilegios de escritura irrestricta en el código del frontend. En el cliente (`docs/js/config.js`) únicamente reside la clave anónima pública (`anon key` / `publishable key`). Toda operación privilegiada (como crear usuarios) pasa por Edge Functions o SQL RLS.
3. **Persistencia y Estado:** Mantener `agents.md` y `progress.md` actualizados tras cada hito relevante de desarrollo.

---

## 3. Arquitectura Técnica

```
Navegador Web (GitHub Pages /docs)            Supabase Backend
┌──────────────────────────────────────┐     ┌───────────────────────────────────┐
│ docs/                                │     │ Auth (Email & Password)           │
│   index.html + css/style.css         │     │                                   │
│   js/app.js       (router y estado)  │     │ PostgreSQL (RLS activo):          │
│   js/loader.js    (parser de Excel)  │◄───►│   - perfiles (roles)              │
│   js/rules.js     (fórmulas puntaje) │     │   - inspecciones (visitas unific) │
│   js/backend/     (supabase / mem)   │     │   - importaciones_lotes           │
│   js/views/                          │     │   - app_settings                  │
│     panel.js      (KPIs + Charts)    │     │                                   │
│     visitas.js    (tabla + detalle)  │     │ Edge Function:                    │
│     importar.js   (carga de archivos)│     │   - usuarios-admin                │
│     admin.js      (gestión usuarios) │     └───────────────────────────────────┘
│   vendor/                            │
│     chart.umd.js, jspdf, icons.svg   │
└──────────────────────────────────────┘
```

### Roles y Permisos:
| Acción | Administrador | Auditor / Inspector | Revisor / Visualizador |
|---|:---:|:---:|:---:|
| Ver Dashboard y gráficos | ✔ | ✔ | ✔ |
| Aplicar filtros y ver visitas | ✔ | ✔ | ✔ |
| Exportar reportes (PDF / Excel) | ✔ | ✔ | ✔ |
| Importar archivos Excel | ✔ | ✔ | — |
| Editar observaciones de visita | ✔ | ✔ | — |
| Archivar / Eliminar visitas | ✔ | — | — |
| Gestionar usuarios y roles | ✔ | — | — |

---

## 4. Estructura de Datos de los Archivos de Origen (`source/`)

Las planillas exportadas desde Google Forms / AutoCrat poseen variaciones menores en encabezados y ubicaciones de columnas que el parser (`loader.js`) normaliza automáticamente:

1. **Campos de Filtrado y Metadata:**
   - **Empresa:** `Empresa` (Col B)
   - **Cuadrilla:** `N° de Cuadrilla` o `N°  Cuadrilla` (Col C o Col NV en PNT)
   - **Sucursal:** `Sucursal` (Col I o Col H)
   - **Inspector:** `Inspector` (Col J o Col I)
   - **Fecha de Visita:** `Fecha de Visita` o `Marca temporal` (Col G o Col F)
   - **Datos Operativos:** Tarea ejecutada, nivel de tensión, nombres de oficiales y ayudantes, dominio del vehículo, enlace a PDF generado en Google Drive.

2. **Columnas de Métodos de Trabajo (Selectores):**
   - Método 1: `Método de Trabajo Aplicado - 1` (Col P)
   - Método 2: `Seleccione 2° Método` (Col DW)
   - Método 3: `Seleccione 3° Método` (Col ID)
   - Método 4: `Seleccione 4° Método` (Col MK)
   - *Nota:* Si el valor es `"No Aplica"` o está vacío, ese slot queda desestimado.

3. **Columnas de Puntajes (Formato `Obtenido / Asignado`):**
   - `puntaje1`: Evaluación del Método 1
   - `puntaje2`: Evaluación del Método 2
   - `puntaje3`: Evaluación del Método 3
   - `puntaje4`: Evaluación del Método 4
   - `puntajeoficial`: Oficiales
   - `puntajeayudante`: Ayudantes
   - `puntajeherramientas`: Herramientas
   - `puntajevehiculo` / `puntajevehiculo `: Vehículos
   - `total`: Total acumulado

4. **Reglas de Normalización y Agregación:**
   - Celda a número: Extraer con expresión regular `(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)`.
   - Agregación por Método Real: En el Dashboard, los puntajes `puntaje1`..`puntaje4` se asocian al nombre específico del método aplicado (`MTS-01` a `MTS-10`). Así, se puede calcular el cumplimiento acumulado por cada método técnico específico a través de todas las visitas.
   - Si el denominador es `0` o dice "No Aplica", se ignora en la ponderación sectorial.

---

## 5. Instrucciones para Agentes que Continúen el Proyecto

1. **Revisar `progress.md`** al iniciar cualquier turno para verificar qué fases están concluidas y cuál es la tarea inmediata.
2. **Consistencia Visual:** Mantener la paleta cromática, espaciados y componentes de UI heredados de InspectIA (`Sicop-cumplimiento`), asegurando contraste, tipografía Inter y navegación responsive.
3. **Modo Desarrollo (`?dev`):** El sistema debe incluir un modo de desarrollo local en memoria (`js/backend/memoria.js`) que permita probar toda la funcionalidad sin requerir conexión a internet ni credenciales de Supabase.
4. **Documentación:** Cada script o función de cálculo debe incluir comentarios claros en español explicando la lógica de agregación.
