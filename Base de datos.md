# InspectIA · MTS Control · Cómo sería la base de datos

Fecha: 2026-11-30 · **Borrador para revisión** (no aprobado, no aplicado en ningún servidor).

Este documento explica, en palabras, **qué guardaría la base y cómo se relaciona todo**. El detalle técnico está en `base-de-datos.sql` (PostgreSQL). Parte de lo que ya se decidió en `Relevamiento inicial.md`, `Relevamiento formulario.md`, `Relevamiento Estructura y alta.md` y `Relevamiento Grupo DESA.md`, y de lo que se probó en la maqueta (`prototipo/`). **Lo construido antes (MVP) no se usa como base.**

> Repositorio público: aquí no hay datos de personas ni correos. Los datos reales viven solo en la base.

## 1. Ideas que ordenan todo el diseño

1. **N empresas, sin tocar código.** Una empresa nueva es una fila nueva (más sus sectores, sucursales, destinatarios y métodos). Nada está escrito a fuego por empresa.
2. **Todo lo configurable es dato:** sectores, métodos, ítems de EPP, herramientas y vehículo, tipos de vehículo, límites de usuarios, plazo de corrección, cortes del semáforo y pesos del ranking.
3. **Cada empresa ve solo lo suyo.** La separación la hace la propia base (permisos por fila), no solo la pantalla. DESA y la consultora ven todo.
4. **Nada se borra.** Las bajas son «baja lógica» (empresa, personas, vehículos, usuarios): la historia queda y se puede reactivar.
5. **El puntaje se puede recalcular.** Se guardan las respuestas crudas (Sí / No / N/A y Bien / Regular / Mal) con **el peso que tenía cada ítem ese día**; el puntaje se calcula con una sola regla y también se guarda al enviar para que el dashboard sea rápido. Así, si mañana cambia un peso, las visitas viejas no se alteran.
6. **Toda corrección conserva la versión anterior.** Cada cambio posterior al envío archiva la visita tal como estaba, y todo cambio importante queda con fecha y autor (registro de cambios).
7. **El histórico entra como visitas «históricas».** Se importan desde el Excel de hoy y cuentan en el dashboard; no tienen informe armado (su PDF quedó en Drive).

## 2. Mapa general

```mermaid
erDiagram
  DISTRIBUIDORA ||--o{ SUCURSAL : tiene
  SUCURSAL }o--o{ ZONA : "se agrupa en"
  EMPRESA }o--o{ SUCURSAL : "trabaja en"
  EMPRESA ||--o{ SUCURSAL_EMPRESA : "sucursales propias"
  SUCURSAL_EMPRESA }o--o| SUCURSAL : "atiende"
  SUCURSAL_EMPRESA ||--o{ VISITA : "se inspecciona"
  EMPRESA ||--o{ EMPRESA_SECTOR : presta
  SECTOR ||--o{ EMPRESA_SECTOR : "es prestado"
  EMPRESA ||--o{ DESTINATARIO : "mails por sector"
  EMPRESA ||--o{ USUARIO : tiene
  EMPRESA ||--o{ PERSONA : "nomina"
  EMPRESA ||--o{ VEHICULO : "nomina"
  EMPRESA }o--o{ METODO : usa
  METODO ||--|{ METODO_PASO : "10 pasos"
  ITEM }o--o{ SECTOR : "aparece en"
  EMPRESA ||--o{ VISITA : recibe
  USUARIO ||--o{ VISITA : "carga"
  SUCURSAL ||--o{ VISITA : "ocurre en"
  VISITA ||--o{ VISITA_PERSONA : "equipo"
  VISITA ||--o{ VISITA_VEHICULO : "vehiculos"
  VISITA ||--o{ VISITA_METODO : "metodos"
  VISITA ||--o{ RESPUESTA : contiene
  VISITA ||--o{ VISITA_PUNTAJE : "por bloque"
  VISITA ||--o{ VISITA_FOTO : "1 a 5"
  VISITA ||--o{ VISITA_VERSION : "correcciones"
  VISITA ||--o{ INFORME : "un PDF por version"
  PERSONA ||--o{ VISITA_PERSONA : participa
  VEHICULO ||--o{ VISITA_VEHICULO : participa
  METODO ||--o{ VISITA_METODO : aplicado
  ITEM ||--o{ RESPUESTA : evaluado
```

## 3. Qué guarda cada grupo de tablas

### 3.1 Estructura y empresas
| Tabla | Qué guarda | Reglas clave |
|---|---|---|
| `distribuidora` | EDEN, EDEA, EDELAP, EDES | Se cargan por datos |
| `sucursal` | Sucursal de una distribuidora, con cobertura (núcleo o gira), distancia, prioridad y si hace inspecciones | Si la carga un inspector, queda **pendiente de validar** |
| `zona`, `sucursal_zona` | Zonas y su relación con las sucursales | Una sucursal puede tener varias zonas; una zona puede servir a más de una distribuidora |
| `sector` | MANT, PNT, PODA y los que vengan | Un sector nuevo es una fila |
| `empresa` | Razón social, CUIT, código, logo, **modalidad** (consultora o licencia), estado | **CUIT único** y **código único**; logo opcional; la baja es lógica |
| `empresa_sector` | Sectores que presta cada empresa | El formulario solo ofrece estos |
| `empresa_sucursal`, `empresa_sucursal_zona` | **Sucursales/localidades de DESA** donde trabaja la empresa y sus zonas (se cargan en el alta) | Primero la sucursal (con su distribuidora), después las zonas |
| `sucursal_empresa` | **Sucursales propias de la empresa** (sus oficinas o bases). **En el alta, cada una indica a qué sucursal/localidad y zona de DESA corresponde** | **Son otra cosa que las de DESA.** Las puede cargar el inspector: quedan pendientes hasta que el administrador les asigna la sucursal y la zona de DESA |
| `destinatario` | Nombre y correo, **por empresa y por sector** | De 1 a 4 por sector; la copia a la consultora es fija |
| `contador_visita` | Último número de visita por empresa y sector | Se asigna **al enviar**, de forma atómica (`VCMANT-DNOR-002`) |

### 3.2 Usuarios
| Tabla | Qué guarda | Reglas clave |
|---|---|---|
| `usuario` | Nombre, correo, **rol**, empresa, estado, si debe cambiar la clave | Los roles de empresa llevan empresa; los de la consultora y DESA, no. **Los inspectores nacen «por validar»** y no pueden trabajar hasta que el administrador general los valida |
| `limite_usuario`, `limite_usuario_empresa` | 1 administrador, 2 visores y 2 inspectores por empresa, y las excepciones autorizadas | Un trigger impide pasarse sin autorización |
| `recuperacion_clave` | Pedido de clave, quién lo atendió y cuándo | La clave que fija el administrador es provisoria |

Roles: administrador general, administrador de empresa, inspector de la consultora, inspector de empresa, visor de la consultora, visor de empresa y Grupo DESA. Un usuario pertenece a **una sola empresa**: si una persona trabaja en dos, tiene dos usuarios.

### 3.3 Nómina
| Tabla | Qué guarda | Reglas clave |
|---|---|---|
| `persona` | Apellido y nombre, DNI, cargo (oficial, ayudante, chofer), validación, estado | **DNI único dentro de la empresa**; lo agregado al vuelo queda **pendiente**; lo importado por Excel queda **validado** |
| `vehiculo` | Dominio, marca, modelo, tipo, validación, estado | **Dominio único dentro de la empresa** |
| `tipo_vehiculo` | Hidrogrúa, hidroelevador, automóvil, utilitario, camioneta, camión | Lista corta que se puede ampliar |

La misma persona o el mismo vehículo en dos empresas son **dos registros separados**, cada uno con su validación.

### 3.4 Catálogo de evaluación
| Tabla | Qué guarda |
|---|---|
| `metodo`, `metodo_paso` | Los 10 métodos MTS y sus 10 pasos, cada paso con su peso (3, 2 o 1) |
| `empresa_metodo` | Qué métodos usa cada empresa |
| `item`, `item_sector` | Ítems de EPP del oficial, EPP del ayudante, herramientas y vehículo, con peso y los sectores donde aparecen |
| `empresa_item` | Matriz de cada empresa (sin filas = catálogo completo del sector) |

`item.criticidad` (crítico, mayor, menor) existe pero queda **vacía** hasta que se defina el criterio. Es distinta del peso.

### 3.5 Visitas e informes
| Tabla | Qué guarda |
|---|---|
| `visita` | Código, empresa, sector, cuadrilla, inspector, fecha y hora, **sucursal de la empresa** (la elige el inspector) y, copiadas de ella al enviar, la **sucursal/localidad de DESA**, su zona y la distribuidora, ciudad, dirección, RA-9, NIS (PNT), nivel de tensión (BT, MT o ambas), observación general, firma, versión y estado |
| `visita_persona` | Quién estuvo, con qué rol, y su **situación al cargar** (validado, pendiente o bloqueado) |
| `visita_vehiculo` | Qué vehículos, su situación al cargar y las observaciones |
| `visita_metodo` | Hasta 10 métodos distintos por visita, con su observación y puntaje |
| `respuesta` | **Una fila por ítem evaluado:** cumple (Sí, No, N/A), estado (Bien, Regular, Mal) y el peso de ese día |
| `visita_puntaje` | Puntos obtenidos y asignados por bloque (métodos, EPP oficiales, EPP ayudantes, herramientas, vehículos) |
| `visita_foto` | De 1 a 5 fotos con leyenda (el archivo va al almacenamiento privado; la base guarda la ruta) |
| `visita_version` | La visita tal como estaba antes de cada corrección, con motivo, autor y fecha |
| `informe` | El PDF de cada versión |
| `envio_mail` | Cada mail enviado (informe, corregido, bloqueo, alta, validación, clave) y su resultado |

**Regla de puntaje** (una sola, en una vista de la base): Sí suma el peso; No suma 0; N/A suma 0 y sale del denominador; en EPP y herramientas, Bien suma el 100 % del peso, Regular el 50 % y Mal 0 % (el denominador no cambia). **Un bloque sin respuestas queda «no evaluado»**: sin fila en `respuesta`, no suma ni resta.

**Equipos variables.** Como el equipo y los vehículos son filas, una visita puede tener varios oficiales, varios ayudantes, ninguno, varios vehículos o ninguno (cuadrilla a pie). El puntaje de EPP y de herramientas se suma por persona y por vehículo.

**Códigos de visita.** `codigo` y el par (empresa, sector, número) son únicos. Los borradores no consumen número porque viven en el dispositivo hasta enviarse.

**Plazo de corrección.** Una visita se puede corregir 7 días (parámetro `horas_correccion`). Al corregir, se archiva la versión anterior, sube `version`, se genera otro informe y sale el mail «CORREGIDO».

### 3.6 Transversales
| Tabla | Qué guarda |
|---|---|
| `auditoria` | Quién, cuándo y qué cambió (antes y después) en empresas, usuarios, personas, vehículos, destinatarios y visitas |
| `importacion` | Cada carga de Excel (histórico, personal o vehículos): archivo, quién, filas bien y con error |
| `parametro` | Plazo de corrección (168 h), semáforo (90 % / 75 %), ranking (mínimo 4 visitas; campo 50 %, obrador 20 %, siniestralidad 30 %), objetivo semanal (10), fotos (5), destinatarios por sector (4) |

### 3.7 Etapas posteriores del Grupo DESA
`desvio` y `alerta_desa` (criticidad y plazo), `planificacion` (visitas programadas y avance), `siniestralidad` (dato estadístico mensual), `norma`, `item_norma` y `norma_lectura` (base legal con recordatorios). Están en el borrador para que el modelo no se rompa cuando lleguen, pero **se construyen al final**. La visita de obrador reutiliza `visita` con `tipo = 'obrador'`.

## 4. Quién ve qué (permisos por fila)

| Rol | Empresas y visitas | Qué modifica |
|---|---|---|
| Administrador general | Todas, también las dadas de baja | Todo |
| Grupo DESA | **Todas, incluso las dadas de baja** | Nada (por ahora) |
| Inspector y visor de la consultora | Todas las activas | El inspector carga y corrige **sus** visitas; el visor, nada |
| Administrador de empresa | Solo la suya | Valida su nómina; crea sus inspectores y visores; **corrige visitas de su empresa dentro de los 7 días**; no hace visitas |
| Inspector de empresa | Solo la suya | Carga y corrige las suyas, y solo en su empresa |
| Visor de empresa | Solo la suya | Nada |

Un inspector **por validar** no tiene rol efectivo: ninguna regla lo deja trabajar. Una empresa dada de baja desaparece para todos salvo el administrador general y DESA. En `base-de-datos.sql` están escritas las reglas de ejemplo para empresa, persona, vehículo, visita y usuario; el resto sigue el mismo patrón.

## 5. Para el dashboard y el inicio
Dos vistas ya definidas: `v_visita_resumen` (cada visita con su empresa, sucursal, distribuidora, puntos y porcentaje) y `v_ranking_contratista` (promedio por empresa y si entra al ranking). El inicio de DESA filtra por **distribuidora → zona → sucursal**; el dashboard por empresa, cuadrilla, inspector, sucursal, método, servicio y fechas. Los gráficos por método salen de `visita_metodo`; por bloque, de `visita_puntaje`.

## 6. Cómo se importa el histórico y la nómina
- **Histórico (Excel de Google Forms):** cada fila pasa a una `visita` con `origen = 'historico'`, sin usuario del sistema (`inspector_nombre` como figura en la planilla), con `visita_metodo` y `visita_puntaje` tomados de los puntajes de la planilla (**recalculados**: las fórmulas del Excel traen errores), la fila original en `datos_origen` y el enlace al PDF en `url_documento_origen`. El contador de cada empresa y sector sigue desde el último código importado.
- **Nómina (planilla definida):** la importa el administrador general, queda **validada** y se anota en `importacion` con las filas con error.
- Cada empresa del Excel hay que **asociarla con una empresa del sistema** (hoy la maqueta las crea nuevas): falta definir ese paso.

## 7. De la maqueta a la base
| En la maqueta | En la base |
|---|---|
| Usuarios de ejemplo por rol | `usuario` + permisos por fila |
| Formulario de 8 pasos | `visita` y sus tablas hijas; el borrador queda en el dispositivo hasta enviar |
| Alta de empresas (`admin.html`) | `empresa`, `empresa_sector`, `empresa_sucursal(_zona)`, `destinatario`, usuarios iniciales |
| Importar histórico | `importacion`, `visita` con origen histórico |
| Dashboard | `v_visita_resumen`, `visita_metodo`, `visita_puntaje` |
| Inicio de DESA | `distribuidora`, `zona`, `sucursal`, `v_ranking_contratista`, `parametro` |
| Informe | Se arma desde `visita` y `respuesta`; el PDF se guarda en `informe` |

## 8. Orden sugerido para construirla
1. Estructura y empresas (con el alta y los destinatarios).
2. Usuarios y permisos.
3. Nómina (alta individual, planilla de Excel y validación).
4. Catálogo (los 10 métodos, los ítems y sus pesos, cargados desde `Relevamiento formulario.md`).
5. Visitas, respuestas, puntajes, fotos, informe y mails.
6. Correcciones y registro de cambios.
7. Importación del histórico.
8. Dashboard e inicio de DESA.
9. Desvíos y alertas, planificación, obrador y siniestralidad, base legal.

## 9. Decisiones y puntos abiertos

**Decidido (2026-11-30)**
- **Una persona, dos empresas:** se acepta que use **dos correos**, un usuario por empresa. El correo queda único por usuario.
- **Sucursales: son dos cosas distintas** (aclarado el 2026-11-30). Una es la **sucursal/localidad de DESA** (distribuidora → sucursal → zonas, común a todo el grupo) y otra son las **sucursales propias de cada empresa**. Cada visita guarda las dos: la de DESA da la distribuidora y la zona para el Inicio de DESA; la propia es la que se inspecciona. **El inspector elige solo la sucursal de la empresa que está inspeccionando**; con los datos cargados en el alta de la empresa, el sistema completa solo la sucursal/localidad de DESA, la zona y la distribuidora.
- **Dónde vive:** **Vercel (la aplicación) + Supabase (PostgreSQL, ingreso de usuarios y almacenamiento de fotos y PDF)**. Vercel aloja la web, no guarda datos; el borrador ya está pensado para Supabase (`usuario_actual()` equivale a `auth.uid()`). Con Vercel la dirección puede ser tipo `inspectia-mts-control.vercel.app`, sin el nombre de una cuenta personal.
- **Usuarios de más por empresa:** los autoriza **el administrador** (general). Queda registrado con fecha y autor en `limite_usuario_empresa`.

- **Histórico:** se guardan **solo los puntajes** de la planilla (sin las respuestas ítem por ítem). Se retoma más adelante si hace falta.
- **Fotos y firma:** en un **almacenamiento privado**, con la ruta guardada en la base (no base64 dentro de la base).

**Todavía abierto**
- [ ] **Región y plan de Supabase y de Vercel.** Con datos de personas conviene un plan con copias de seguridad y una región cercana.
- [ ] **Criticidad: en espera** (decisión del 2026-11-30). No se define por ahora qué ítem es crítico. `item.criticidad` queda vacía y los desvíos y alertas de DESA (`desvio`, `alerta_desa`) no se construyen hasta que se retome.
- [ ] **Visitas anuladas: sin definir** (2026-11-30). No se sabe todavía si hacen falta ni quién las anularía. El estado `anulada` queda en el modelo pero **no se construye** la función hasta definirlo.

## 10. Lo que no está probado
`base-de-datos.sql` es un borrador escrito a mano: **no se ejecutó en una base ni se le pasó un verificador de sintaxis**. Antes de usarlo hay que correrlo sobre un PostgreSQL de prueba y ajustar lo que haga falta.
