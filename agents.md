# Contexto para Agentes y Desarrolladores · MTS Control (Visitas de Campo)

Este documento contiene el contexto integral, arquitectura, decisiones de diseño, convenciones y normas operativas para el desarrollo y mantenimiento del sistema **MTS Control (Visitas de Campo)**.

---

## 1. Propósito y Alcance del Sistema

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
