# Contexto para Agentes y Desarrolladores · MTS Control (Visitas de Campo)

Este documento contiene el contexto integral, arquitectura, decisiones de diseño, convenciones y normas operativas para el desarrollo y mantenimiento del sistema **MTS Control (Visitas de Campo)**.

---

## 0. Rediseño en curso (2026-11-25) · LEER PRIMERO

El sistema se va a **rediseñar por completo**. Documentos de referencia, en la raíz del repo:
- `Relevamiento inicial.md`: cómo se trabaja hoy. **El relevamiento sigue abierto**: lo nuevo que se releve se agrega ahí y puede cambiar el diseño.
- `Diseño inicial.md` (v1, 2026-11-25): diseño inicial, copia del documento trabajado en Claude Docs («MTS Control · Diseño del sistema (v1)»). Diagramas en `diseno/img/`. Si se cambia el diseño, actualizar los dos.

Estado actual: **diseño inicial v1 en revisión**, con el relevamiento en curso en paralelo. El diseño cubre todo lo que se hace hoy; los puntos abiertos del relevamiento se resuelven como decisiones de diseño. No implementar hasta que el diseño esté aprobado.

Decisiones y reglas vigentes:
1. **Lo ya construido no condiciona el diseño.** El MVP (`docs/`, parser, motor de puntajes, dashboard) y las secciones 1 a 5 de este archivo describen el sistema anterior. No se usan como base ni para justificar decisiones.
2. **Cómo se trabaja hoy:** un Google Form por servicio (MANT, PNT, PODA) y por cliente; cada uno guarda en su propio Excel (con fórmulas de puntaje, ID, fotos, logo, firma y destinatarios) y cada Excel ejecuta su propio AutoCrat, que genera un PDF en Drive y lo manda por mail. No existe ningún sistema propio.
3. **El Excel será solo para importar el histórico.** Cuando el sistema esté habilitado, el Excel se jubila y queda únicamente el sistema nuevo.
4. **Multi-cliente (N empresas):** hoy hay 5 empresas, con sus mails y su logo, y 3 inspectores con la imagen de su firma. El relevamiento se hace con un solo cliente de ejemplo, pero agregar clientes no debe requerir cambios de código.
5. **Todo lo configurable se define por cliente:** métodos MTS (se pueden crear nuevos y definir cuáles usa cada empresa), matriz de herramientas, matriz de vehículos, destinatarios de mail.
6. **Equipo de trabajo variable:** puede haber más de un oficial, más de un ayudante (o ninguno) y más de un vehículo por inspección. Cómo se modela y se puntúa se decide en el diseño.
7. **Nivel de tensión:** se elige una sola opción (BT o MT), nunca ambas.
8. **El destinatario del mail depende de cada empresa** (en la planilla actual: CyR por sucursal; el resto por empresa).
9. **Formulario HTML de referencia:** `source/visita_campo/` es una copia en HTML (Flask) del formulario de MANT. Sirve como plantilla de campos y no está en producción.
10. **Fórmulas del Excel que el sistema nuevo debe reproducir a partir de las respuestas:** marcas X por método, método aplicado, puntajes 1 a 4, puntajes de oficial, ayudante, herramientas y vehículo, total, ID por servicio, fotos, logo, firma y destinatarios. No heredar los pesos escritos a mano en cada fórmula ni los errores de las planillas.
11. **Regla de puntaje de las planillas:** SI suma el peso; NO o vacío suma 0; N/A suma 0 y descuenta su peso del denominador; un bloque sin respuestas se considera no evaluado. Escala de pesos: Alto 3, Moderado 2, Bajo 1.
12. **Estética:** igual a SICOP (`/files/projects/SICOP/docs/css/style.css` e `index.html`): blanco + azul corporativo (`--b600` #1553A3), Inter local, shell con sidebar de 248 px y topbar de 64 px, hero + KPIs, cards, chips, tablas, badges, drawer y modales. Los colores de estado de SICOP se usan para la clasificación (crítica rojo, regular ámbar, excelente verde, borrador violeta). Reutilizar tokens y clases, no inventar otra paleta.
13. **Ayuda y procedimientos:** cada pantalla lleva botones de ayuda (un «?» en el encabezado que abre un panel con la explicación, e íconos de ayuda junto a los campos confusos), filtrados por rol. Además, cada tarea del sistema (cargar datos, llenar formularios, gestionar permisos, configurar, importar, etc.) tiene un procedimiento paso a paso en Markdown dentro del repo, visible en la sección Ayuda. Una función no está terminada hasta tener su ayuda y su procedimiento. Las capturas usan datos de ejemplo.
14. **Recursos por empresa, sin compartir:** si un oficial, ayudante o vehículo trabaja para más de una empresa, se crea una entrada distinta en cada una; nunca se comparte la misma entrada. Documento/legajo y dominio son únicos dentro de la empresa, no globalmente. Cada entrada tiene sus propios datos, documentos, historial y puntajes, y una visita solo usa recursos de su empresa.
15. **Arquitectura (decidida 2026-11-25, detalles en revisión):** **no se usa GitHub Pages.** La web corre en un **VPS propio** (Docker Compose: proxy Caddy/Nginx con HTTPS, servidor de la aplicación Node.js con render en el servidor, y un worker para la cola de PDF/mail y tareas programadas). Todo, salvo la pantalla de ingreso, está detrás del login: scripts y estilos solo se entregan con sesión válida. Supabase (Auth, Postgres con RLS, Storage) queda detrás del VPS: el navegador no recibe ninguna clave; el servidor consulta con el token del usuario (RLS como segunda barrera) y la clave de servicio solo para administración. Reglas de puntaje, permisos y consultas nunca van al navegador; el JS del cliente es solo interfaz, minificado y sin source maps. Seguridad: repo privado, cookie HttpOnly/Secure/SameSite=Strict + CSRF, TOTP obligatorio para Administrador y Consultor, límite de intentos, HSTS + CSP, VPS endurecido (solo 80/443, SSH con llave por VPN, fail2ban, contenedores sin privilegios), Cloudflare opcional, auditoría. Escala: una sola base (`empresa_id` + RLS con `mis_empresas()`), plan Pro y proyecto de pruebas aparte, métricas calculadas en la base. Tecnología sugerida: SvelteKit (o Next.js), reutilizando el CSS de SICOP.
16. **Roles:** Administrador y Consultor (globales); Admin empresa, Inspector y Visitante (se crean solos al dar de alta una empresa). Solo el Administrador crea empresas y gestiona Admin empresa. El Admin empresa da de alta Inspectores y Visitantes de su empresa; el Inspector queda pendiente hasta que lo aprueba un Consultor o el Administrador. Asignación = (usuario, empresa, rol); el alta es por correo y un usuario puede tener varias. El Inspector ve solo sus visitas y puede cargar personas, vehículos y herramientas que valida el Admin empresa. El Admin empresa puede corregir visitas de su empresa; toda corrección y anulación queda registrada.
17. **Escala de respuesta:** respuesta SI / NO / N/A en todos los rubros; en EPP y herramientas, si es SI, además estado Bien / Regular / Mal. El estado no cambia el puntaje (factor configurable).
18. **Imágenes:** las fotos de la tarea van a Supabase Storage (bucket privado, carpeta por empresa y visita; la base guarda la ruta) y se entregan a través del servidor tras verificar el permiso, nunca con enlace público. Logos y firmas, que son chicos, van en la base como base64. La firma se dibuja en el formulario en cada visita (no hay firma guardada por usuario). Las fotos se comprimen en el celular.
19. **Uso en campo:** formulario mobile-first que funciona sin señal (borrador, fotos y firma en el teléfono; cola de envío; ID y puntajes asignados en el servidor; padrones descargados al iniciar sesión).
20. **Sucursales:** son de cada empresa; no hay lista común.
21. **Backup y depuración:** Administrador y Consultor pueden exportar un backup SQL (de una empresa o de toda la base) y depurar las entradas con más de 13 meses (corte = hoy − 13 meses), con confirmación previa y registro.
22. **Repositorio privado:** el código no debe quedar visible para nadie ajeno, así que el repositorio pasa a privado (cambio que hace el usuario en GitHub). Igual se mantiene: no subir `source/` (datos reales), ni datos de personas, ni claves; las claves viven en variables de entorno del VPS.

Preguntas de diseño abiertas: si la empresa es la contratista inspeccionada o hay un nivel de cliente por encima; qué son los «documentos» que se cargan; si el Consultor puede dar de alta Visitantes; proveedor de VPS y dominio; Cloudflare sí o no; SvelteKit o Next.js; proveedor de correo.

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
2. **Consistencia Visual:** Mantener la paleta cromática, espaciados y componentes de UI heredados de GV Soluciones (`Sicop-cumplimiento`), asegurando contraste, tipografía Inter y navegación responsive.
3. **Modo Desarrollo (`?dev`):** El sistema debe incluir un modo de desarrollo local en memoria (`js/backend/memoria.js`) que permita probar toda la funcionalidad sin requerir conexión a internet ni credenciales de Supabase.
4. **Documentación:** Cada script o función de cálculo debe incluir comentarios claros en español explicando la lógica de agregación.
