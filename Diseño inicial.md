# MTS Control · Diseño inicial (v1)

Fecha: 2026-11-25

Copia en el repositorio del documento de diseño trabajado en Claude Docs («MTS Control · Diseño del sistema (v1)»). Parte de `Relevamiento inicial.md` y lo resuelve como decisiones de diseño. El relevamiento sigue abierto: lo que se releve después puede cambiar este diseño. Los diagramas están en `diseno/img/`.

## Objetivo y principios

MTS Control reemplaza de punta a punta a Google Forms, a los Excel con fórmulas y a AutoCrat: la visita se carga, se puntúa, se informa, se envía y se analiza en un solo sistema, para N empresas con la misma estructura.

**Qué es una empresa en este diseño.** La empresa es la contratista inspeccionada: tiene sus cuadrillas, empleados, vehículos, sucursales, logo y destinatarios. Lo relevado (3 servicios, formularios, matrices) es lo que tiene una empresa, y todas las empresas tienen lo mismo. GV Soluciones opera el sistema con los roles Administrador y Consultor.

- **Una base para N empresas.** Dar de alta una empresa es cargar datos, no programar.
- **Configuración como datos.** Métodos MTS, ítems, pesos, escalas de respuesta, umbrales y destinatarios los configura el Administrador desde el sistema; ningún peso queda escrito en una fórmula.
- **Configuración base más ajustes por empresa.** El Administrador mantiene la configuración base (lo relevado). Cada empresa nueva la hereda y puede tener ajustes propios: métodos habilitados, matriz de herramientas y de vehículos.
- **Versiones inmutables.** Cada visita guarda la versión de la matriz con la que se evaluó; cambiar un peso no altera las visitas anteriores.
- **Todo se deriva de las respuestas.** Puntajes, marcas por método, ID, informe y destinatarios los calcula el sistema.
- **Permisos en el servidor.** Cada registro pertenece a una empresa y el acceso se filtra en la base según el rol, no solo en la pantalla.
- **El Excel solo para el histórico.** Se importa una vez, conservando los ID originales, y después se jubila.

## Roles y permisos

Hay dos roles globales (Administrador y Consultor) y tres roles de empresa (Admin empresa, Inspector y Visitante). Los roles de empresa se crean solos al dar de alta una empresa.

| Acción | Administrador | Consultor | Admin empresa | Inspector | Visitante |
| --- | --- | --- | --- | --- | --- |
| Alcance | Todas las empresas | Todas las empresas | Su empresa | Cada empresa asignada | Su empresa |
| Crear empresas | Sí | — | — | — | — |
| Configurar servicios, métodos, matrices, escalas, umbrales, informe y mail | Sí | — | — | — | — |
| Alta de Administradores y Consultores | Sí | — | — | — | — |
| Alta y gestión de Admin empresa | Sí | — | — | — | — |
| Alta de Inspectores y Visitantes | Sí | Inspectores (Visitantes a confirmar) | Su empresa; los Inspectores requieren aprobación de Consultor o Administrador | — | — |
| Alta de empleados, vehículos, herramientas y cuadrillas | Sí | Sí | Su empresa | Su empresa, pendiente de validación del Admin empresa | — |
| Cargar documentos | Sí | Sí | Su empresa | — | — |
| Llenar formularios (nueva visita) | Sí | Sí | Su empresa | Cada empresa asignada | — |
| Ver visitas | Todas | Todas | De su empresa | Las que cargó | De su empresa |
| Corregir o anular una visita enviada | Sí | Sí | Su empresa | — | — |
| Métricas y reportes | Todas | Todas | Su empresa | Sus visitas | Su empresa |
| Importar el histórico | Sí | — | — | — | — |
| Exportar backup SQL y depurar datos de más de 13 meses | Sí | Sí | — | — | — |

**Alta de una empresa.** Solo el Administrador crea empresas. Al guardarla, el sistema crea sus tres roles (por ejemplo «CyR · Admin», «CyR · Inspector» y «CyR · Visitante») y le copia la configuración base. En el mismo alta, el Administrador crea el primer Admin empresa. Desde ese momento el Admin empresa puede dar de alta Inspectores y Visitantes de su empresa; los Admin empresa solo los gestiona el Administrador. Cuando el Admin empresa da de alta un Inspector, o habilita en su empresa a uno que ya existe, la asignación queda pendiente: el Inspector no puede entrar ni cargar visitas en esa empresa hasta que lo aprueba un Consultor o el Administrador. La aprobación queda registrada.

**Un usuario, varias empresas.** Un usuario puede tener varios roles de empresa a la vez: Inspector en dos empresas, o Admin en una y Visitante en otra. Cada asignación es una fila (usuario, empresa, rol). El alta se hace por correo: si el correo ya existe, no se crea otro usuario, se le suma la nueva asignación. Al entrar, el usuario ve la unión de los permisos de todas sus asignaciones.

**Usuario en más de una empresa.** La vista es la misma para todos. Si el usuario tiene más de una empresa, un desplegable le permite elegir de cuál ve las métricas o llena el formulario (MANT, PNT y PODA, según lo habilitado); con una sola empresa no aparece. La visita queda atada a esa empresa desde que se abre y no se puede mover a otra.

**Firma.** El formulario tiene un campo de dibujo y el inspector firma en el momento, en cada visita. La firma no se valida; se guarda con la visita en base64.

## Modelo de datos

El modelo tiene cuatro grupos: accesos, recursos de la empresa, configuración y visitas. Todo lo que pertenece a una empresa lleva su `empresa_id`, y por ese campo se filtran los permisos.

![Modelo de datos: 4 grupos, 23 entidades](diseno/img/modelo-de-datos.png)

La visita toma el equipo y los vehículos de los recursos de la empresa, y los ítems y pesos de la versión vigente de la configuración.

| Grupo | Entidad | Qué guarda |
| --- | --- | --- |
| Accesos | Empresa | Nombre, código corto (para el ID de visita), logo (base64), estado activa o inactiva |
| Accesos | Usuario | Nombre, mail de acceso, activo |
| Accesos | Rol | Los 5 roles; Administrador y Consultor son globales, los otros 3 se crean por empresa |
| Accesos | Asignación | Usuario + rol + empresa (vacía en los roles globales), estado (pendiente o aprobada), quién la aprobó y cuándo |
| Recursos | Sucursal | Nombre y mails propios (para empresas que reciben por sucursal) |
| Recursos | Cuadrilla | Número, sucursal habitual, activa |
| Recursos | Empleado | Nombre, documento o legajo, función habitual (oficial o ayudante), activo |
| Recursos | Vehículo | Dominio, tipo (camioneta, hidroelevador, hidrogrúa), marca y modelo, activo |
| Recursos | Documento | Archivo asociado a la empresa, a un empleado o a un vehículo, con tipo y vencimiento |
| Configuración | Servicio | MANT, PNT, PODA; prefijo de ID; campos propios (PNT: N° de orden / NIS) |
| Configuración | Método MTS | Código, nombre y su matriz de ítems |
| Configuración | Matriz y versión | Rubro (método, EPP oficial, EPP ayudante, herramientas, vehículo), ítems con peso, versión publicada |
| Configuración | Escala de respuesta | Respuesta (SI, NO, N/A) y estado (Bien, Regular, Mal), cada opción con su factor |
| Configuración | Configuración de empresa | Servicios y métodos habilitados, matrices propias, regla de mail |
| Configuración | Catálogos | Tipos de tarea, umbrales, plantilla del informe y del mail |
| Visitas | Visita | Empresa, servicio, ID, fecha y hora, inspector, sucursal, cuadrilla, localidad, dirección, N° RA-9, tipo de tarea, tensión (BT o MT), estado |
| Visitas | Integrante | Empleado y función en esa visita (oficial o ayudante) |
| Visitas | Vehículo de la visita | Vehículo evaluado en esa visita |
| Visitas | Método aplicado | Orden (1, 2, 3…) y método; el primero es obligatorio |
| Visitas | Respuesta | Ítem, sujeto evaluado (integrante, vehículo, método o la cuadrilla), respuesta (SI, NO o N/A) y estado (Bien, Regular o Mal) |
| Visitas | Observación, foto y firma | Observación por bloque; fotos de la tarea (en Supabase Storage; la fila guarda la ruta) y firma del inspector (base64) |
| Visitas | Puntaje | Calculado por bloque y por sujeto: obtenido y asignado |
| Visitas | Informe y envío | PDF generado (con versión), destinatarios, estado y fecha del mail |
| Auditoría | Registro de cambios | Quién cambió qué y cuándo, en visitas y en configuración |

**Equipo variable.** Oficiales, ayudantes y vehículos se eligen del padrón de la empresa, y cada uno recibe su propio checklist. Si alguien no está en el padrón, el formulario permite darlo de alta en el momento (queda pendiente de revisión por el Admin empresa).

**Recursos compartidos entre empresas.** Si un oficial, un ayudante o un vehículo trabaja para más de una empresa, se crea una entrada distinta en cada empresa; nunca se comparte la misma entrada.

- El documento o legajo de un empleado y el dominio de un vehículo son únicos dentro de cada empresa, no en todo el sistema. Puede haber dos entradas con el mismo dominio en empresas distintas.
- Cada entrada tiene sus propios datos, documentos, historial y puntajes. Los reportes por persona o por vehículo muestran lo de esa empresa.
- Ninguna empresa ve ni modifica las entradas de otra, y una visita solo puede usar recursos de su propia empresa.

**Respuesta con sujeto.** Todas las respuestas van a una sola tabla. Cada fila guarda el ítem, el sujeto (a quién o a qué se refiere) y el valor. Como una cuadrilla puede llevar varios oficiales, varios ayudantes y dos o más vehículos, el EPP se responde una vez por persona y el checklist del vehículo una vez por vehículo; el puntaje del rubro suma todas esas filas. Agregar un rubro nuevo no cambia la estructura.

Ejemplo de una visita con 2 oficiales, 2 ayudantes y 2 vehículos (nombres y dominios inventados):

| Ítem | Rubro | Sujeto | Respuesta | Estado |
| --- | --- | --- | --- | --- |
| Casco | EPP oficial | Oficial Pérez | SI | Bien |
| Casco | EPP oficial | Oficial Gómez | NO | — |
| Guantes | EPP ayudante | Ayudante Ruiz | SI | Regular |
| Guantes | EPP ayudante | Ayudante Díaz | SI | Bien |
| Frenos | Vehículo | Camioneta AB123CD | SI | — |
| Frenos | Vehículo | Hidroelevador AC456EF | NO | — |
| Pértiga | Herramientas | La cuadrilla | SI | Bien |
| Ítem 1 | Método | MTS-03 (método 1) | SI | — |

**Imágenes.** Las fotos de la tarea van a Supabase Storage, en un bucket privado con una carpeta por empresa y por visita; la base guarda solo la ruta. Los logos y las firmas, que son chicos, se guardan en la base como base64. Las fotos nunca se sirven con un enlace público: el servidor de la aplicación verifica el permiso y las entrega.

## Configuración por empresa

La configuración tiene dos niveles: la base, que mantiene el Administrador y contiene lo relevado, y los ajustes de cada empresa. Una empresa nueva arranca con la base completa y solo se cambia lo que difiere.

| Qué se configura | Base (lo relevado) | Ajuste por empresa |
| --- | --- | --- |
| Servicios | MANT, PNT y PODA | Cuáles tiene habilitados |
| Métodos MTS | MTS-01 a MTS-10, con 10 ítems cada uno | Cuáles puede elegir el inspector; métodos nuevos creados por el Administrador |
| Métodos por visita | Hasta 4, el primero obligatorio | Máximo configurable |
| EPP del oficial | MANT y PODA 14 ítems; PNT 12 | Por servicio |
| EPP del ayudante | 6 ítems | Por servicio |
| Herramientas | MANT y PODA 15 ítems; PNT 15 distintos | Matriz propia por empresa y servicio |
| Vehículo | 11 ítems | Matriz propia por empresa y por tipo de vehículo |
| Escala de respuesta | Respuesta SI, NO o N/A en todos los rubros; en EPP y herramientas, si es SI, además estado Bien, Regular o Mal | Global |
| Umbrales | Crítica < 80 %, regular 80 a 89,9 %, excelente ≥ 90 % | Global |
| Destinatarios | Mail de la empresa | Por empresa o por sucursal, más copias fijas |
| Sucursales y tipos de tarea | 4 tipos de tarea; no hay lista común de sucursales (las 20 de hoy se cargan en su empresa) | Cada empresa carga y mantiene sus propias sucursales |

**Versiones de las matrices.** Una matriz se edita como borrador y se publica como versión nueva. Las visitas en curso y las ya enviadas siguen con la versión con la que se abrieron; solo las nuevas toman la versión publicada.

**Pesos.** Cada ítem tiene un peso Alto (3), Moderado (2) o Bajo (1). El total de una matriz se calcula, no se escribe.

**Regla de mail.** Cada empresa define si el informe va a los mails de la empresa o a los de la sucursal de la visita, y a quién se copia. La copia a la administración de GV Soluciones es global. Si no hay ningún destinatario, el envío queda retenido y se avisa al Consultor.

**ID de visita.** Prefijo del servicio + código de la empresa + número correlativo por empresa y servicio, por ejemplo `VCM-CYR-0001`. Las visitas importadas conservan su ID original y no consumen la numeración nueva.

## Motor de puntaje

Un solo cálculo sirve para todos los bloques: obtenido sobre asignado, sumando ítems. Con varias personas o vehículos se suman todos los checklists del rubro, así que se mantiene la regla de las planillas.

```
Cumplimiento (%) = Σ (peso × factor de la respuesta) / Σ (peso de los ítems que no son N/A) × 100
```

- **Factor de cada respuesta:** SI vale 1; NO o sin respuesta valen 0; N/A no suma y descuenta su peso del denominador. El estado no cambia el puntaje: SI con estado Mal vale 1 como hoy, pero el factor de cada estado se puede cambiar en la escala sin tocar código.
- **Bloque no evaluado:** un checklist sin ninguna respuesta no suma ni penaliza. Una visita sin ayudantes deja el rubro ayudante no evaluado.
- **Rubros:** Métodos (cada método aplicado por separado), Oficial, Ayudante, Herramientas y Vehículo. Oficial suma los checklists de todos los oficiales; Vehículo, los de todos los vehículos.
- **Total de la visita:** suma de los obtenidos sobre suma de los asignados de todos los bloques evaluados.
- **Puntaje individual:** cada oficial, ayudante y vehículo tiene también su propio porcentaje. Eso permite reportar por empleado y por dominio.
- **Clasificación:** crítica, regular o excelente según los umbrales configurados.
- **Cuándo se calcula:** al enviar la visita, en el servidor. Se guarda el resultado con la versión de matriz usada y se recalcula solo si la visita se corrige.

## Navegación y vistas

El menú tiene seis secciones y cada una muestra solo lo que el rol permite. Arriba hay un selector de empresa: el Administrador y el Consultor ven «Todas» y cada empresa; los demás ven solo las empresas en las que tienen un rol.

| Sección | Qué muestra | Administrador | Consultor | Admin empresa | Inspector | Visitante |
| --- | --- | --- | --- | --- | --- | --- |
| Inicio | Accesos directos a los formularios, borradores, métricas generales y últimas visitas | Sí | Sí | Sí | Sí | Sí, sin formularios |
| Visitas | Listado con búsqueda y filtros, ficha de la visita, PDF, fotos y reenvío de mail | Todas | Todas | Su empresa | Las suyas | Su empresa |
| Métricas y reportes | Filtros, gráficos en detalle y exportación a PDF y Excel | Sí | Sí | Sí | Sus visitas | Sí |
| Recursos | Empleados, vehículos, cuadrillas, sucursales, documentos e inspectores | Sí | Sí | Su empresa | Ver y cargar, pendiente de validación | Solo lectura |
| Usuarios | Usuarios y asignaciones de rol | Todo | Inspectores | Inspectores y Visitantes de su empresa | — | — |
| Configuración | Empresas, servicios, métodos, matrices, escalas, umbrales, informe, mail e importación del histórico | Sí | — | — | — | — |

**Inicio.** Tiene tres franjas: los accesos directos a los formularios (un botón por servicio habilitado en la empresa elegida en el desplegable), los borradores sin enviar y los indicadores generales: visitas del mes, cumplimiento promedio, visitas críticas y tendencia de los últimos 6 meses. Con «Todas» seleccionado, el Administrador y el Consultor ven además una tabla con el cumplimiento de cada empresa.

![Boceto del Inicio con el shell de SICOP](diseno/img/boceto-inicio.png)

Un inspector asignado a dos empresas elige una en el desplegable y ve sus servicios habilitados; el Visitante ve el mismo inicio sin la franja de formularios.

**Métricas y reportes.** Filtros por empresa, servicio, sucursal, cuadrilla, inspector, método, empleado, vehículo y rango de fechas. Gráficos de cumplimiento por rubro y por método, evolución mensual, ranking de cuadrillas y los ítems que más fallan. Todo se exporta con los filtros activos.

**Recursos.** Una pestaña por tipo: empleados (oficiales y ayudantes), vehículos, cuadrillas, sucursales, documentos e inspectores. Cada ficha muestra su historial: en qué visitas estuvo y con qué puntaje. Las matrices de herramientas y de vehículos se editan en Configuración, no acá.

**Formulario.** Una sola pantalla por pasos que se arma desde la configuración del servicio y la empresa: equipo de trabajo, registro de la visita, tensión, métodos, checklists por persona y por vehículo, herramientas y fotos. Guarda el borrador solo y valida los obligatorios antes de enviar.

**Uso en campo desde el celular.** El formulario se diseña primero para celular: botones grandes, un paso por pantalla, cámara para las fotos y campo de dibujo táctil para la firma. Funciona sin señal: el borrador, las fotos y la firma se guardan en el teléfono, y al tocar Enviar la visita queda en una cola que se sube sola cuando vuelve la conexión. El ID y los puntajes se asignan en el servidor al recibirla. Las fotos se comprimen en el celular antes de subirlas, para que la subida y la base no crezcan de más. Los padrones de la empresa (empleados, vehículos, métodos y matrices vigentes) se descargan al iniciar sesión para poder armar la visita sin red.

## Estética

MTS Control usa el mismo sistema visual que SICOP (`SICOP/docs/css/style.css`): estilo SaaS en blanco y azul corporativo de GV Soluciones, tipografía Inter y los mismos componentes. Se reutilizan los tokens y las clases tal cual, para que los dos sistemas se vean como uno.

| Uso | Token de SICOP | Valor |
| --- | --- | --- |
| Fondo de la aplicación | `--bg` | #F6F8FC |
| Tarjetas, menú lateral y barra superior | `--surface` | #FFFFFF |
| Color primario (botones, menú activo, enlaces) | `--b600` | #1553A3 |
| Primario al pasar el mouse | `--b700` | #0F4183 |
| Títulos | `--b900` | #082549 |
| Texto | `--s900` | #0F172A |
| Texto secundario | `--s500` | #64748B |
| Bordes | `--s200` | #E2E8F0 |
| Tarjeta destacada (hero) | `--b800` a `--b600` | Degradé azul |

Los colores de estado de SICOP pasan a la clasificación de visitas:

| Estado en MTS Control | Color de SICOP | Texto | Fondo |
| --- | --- | --- | --- |
| Crítica (menos de 80 %) | Vencido | #DC2626 | #FEE2E2 |
| Regular (80 a 89,9 %) | Por vencer | #B45309 | #FEF3C7 |
| Excelente (90 % o más) | Al día | #15803D | #DCFCE7 |
| Borrador o mail pendiente | Pendiente | #6D28D9 | #EDE9FE |

**Componentes que se reutilizan.** El shell (menú lateral de 248 px y barra superior de 64 px), el login dividido con el panel de marca, el encabezado de página con acciones, el hero con KPIs, las tarjetas, los chips de filtro, las tablas con encabezado en mayúsculas, los badges de estado, el panel lateral (drawer) para la ficha de la visita, los modales, los toasts y la zona de arrastre del importador. También el sprite de íconos `icons.svg`, Inter local (400 a 700), bordes redondeados de 12 y 8 px y sombras suaves.

**Lo que se agrega.** El selector de empresa usa el mismo chip con menú que «Organizaciones» en SICOP. Los botones de formulario por empresa son tarjetas con botones primarios. El formulario por pasos se diseña primero para celular, porque el inspector lo llena en el campo; en pantallas de 900 px o menos el menú lateral se oculta, como en SICOP.

**Marca e informe.** La marca es la de SICOP («GV Soluciones») con el nombre del producto, MTS Control. El PDF de la visita sigue el estilo del reporte de SICOP (jsPDF, azul corporativo) y suma el logo de la empresa y la firma del inspector.

## Flujo de una visita

Una visita pasa por tres estados: Borrador, Enviada y Anulada. Al enviarla, el sistema hace en un solo paso lo que hoy hacen el Excel y AutoCrat.

1. **Abrir.** El inspector toca el botón de una empresa y un servicio. Se crea un Borrador atado a esa empresa, a ese servicio y a la versión vigente de las matrices.
2. **Cargar.** Completa los pasos y sube las fotos. El borrador se guarda solo y puede retomarse desde Inicio.
3. **Enviar.** Se validan los obligatorios (empresa, fecha, inspector, método 1, tensión, al menos un oficial y al menos una foto). La visita pasa a Enviada y ya no se edita.
4. **Calcular.** El servidor asigna el ID, calcula los puntajes y la clasificación y guarda el resultado.
5. **Informar.** Genera el PDF con el logo de la empresa y la firma del inspector, y lo guarda con la visita.
6. **Enviar el mail.** Arma los destinatarios con la regla de la empresa, adjunta el PDF y registra el resultado. Si falla, queda para reintentar desde la ficha.

**Corrección.** El Administrador y el Consultor (en todas las empresas) y el Admin empresa (solo en la suya) pueden reabrir una visita enviada, con un motivo. Al reenviarla se recalcula, se genera una versión nueva del PDF y se decide si se vuelve a mandar el mail. El ID no cambia y la versión anterior queda en el historial. Cada corrección queda registrada en el registro de cambios: quién la hizo, cuándo, el motivo y qué valores cambiaron, y se ve en la ficha de la visita.

**Anulación.** Una visita anulada no cuenta en las métricas, pero no se borra y conserva su ID. La anulación también queda registrada con quién, cuándo y el motivo.

## Ayuda y documentación

Cada pantalla tiene ayuda a mano y cada tarea del sistema tiene un procedimiento escrito paso a paso. Una función no está terminada hasta que su ayuda y su procedimiento están hechos.

**Botones de ayuda en la consola.**

- Un botón «?» en el encabezado de cada página abre un panel lateral con qué se hace en esa pantalla y el enlace a su procedimiento.
- Un ícono de ayuda junto a los campos y opciones que se prestan a confusión (por ejemplo N/A, «SI, Mal», nivel de tensión, métodos habilitados, versión de matriz) muestra una explicación corta al tocarlo.
- En el formulario, cada paso explica qué se espera y por qué es obligatorio, y los errores de validación dicen cómo corregirse.
- La ayuda muestra solo lo que el rol del usuario puede hacer.
- Una sección «Ayuda» en el menú reúne todos los procedimientos, con búsqueda.
- Mismo estilo de SICOP: ícono del sprite, panel lateral (drawer) y popover.

**Procedimientos a escribir.** Cada uno indica quién puede hacerlo, qué se necesita antes, los pasos numerados con capturas y los errores más comunes.

| Procedimiento | Para quién |
| --- | --- |
| Primer ingreso, contraseña y selección de empresa | Todos |
| Moverse por el sistema y usar la ayuda | Todos |
| Llenar una visita (MANT, PNT y PODA): equipo, métodos, checklists, fotos, firma dibujada, borrador, envío sin señal | Inspector, Admin empresa, Consultor, Administrador |
| Consultar visitas, ver la ficha, descargar el PDF y reenviar el mail | Todos, según su alcance |
| Corregir o anular una visita enviada | Administrador, Consultor y Admin empresa (solo su empresa) |
| Ver métricas y sacar reportes | Todos, según su alcance |
| Dar de alta empleados, vehículos, herramientas, cuadrillas y sucursales | Admin empresa, Consultor, Administrador |
| Cargar personas, vehículos y herramientas desde el formulario (quedan pendientes de validación) | Inspector |
| Validar lo que cargó un Inspector | Admin empresa |
| Cargar documentos | Admin empresa, Consultor, Administrador |
| Dar de alta Inspectores y Visitantes de una empresa | Admin empresa, Consultor (Inspectores), Administrador |
| Aprobar un Inspector pendiente | Consultor, Administrador |
| Crear una empresa y su primer Admin empresa | Administrador |
| Dar de alta Administradores y Consultores | Administrador |
| Configurar métodos MTS, matrices, escalas y umbrales | Administrador |
| Configurar el informe y las reglas de mail | Administrador |
| Importar el histórico desde los Excel | Administrador |
| Exportar un backup y depurar datos de más de 13 meses | Administrador, Consultor |

**Dónde viven.** Los procedimientos se escriben en Markdown dentro del repositorio y el sistema los muestra en la sección Ayuda, así hay una sola fuente. No llevan datos reales de personas ni de empresas: las capturas usan datos de ejemplo.

## Arquitectura

La aplicación corre en un VPS propio y todo, salvo la pantalla de ingreso, está detrás del login. El navegador habla solo con el VPS; Supabase (base, autenticación y archivos) queda detrás y nunca se expone al navegador. Así nadie ajeno ve el código ni puede consultar la base directamente.

![Arquitectura: VPS + Supabase](diseno/img/arquitectura.png)

Del navegador al VPS solo viajan pantallas y datos ya autorizados; las reglas de negocio, las consultas y las claves quedan en el servidor.

| Pieza | Qué hace | Dónde corre |
| --- | --- | --- |
| Proxy inverso (Caddy o Nginx) | HTTPS con certificado automático, cabeceras de seguridad, límite de pedidos | VPS |
| Servidor de la aplicación | Pantallas renderizadas en el servidor, sesión, permisos, cálculo de puntajes, consultas y métricas | VPS (Node.js) |
| Worker | Cola de envíos (PDF, mail, reintentos) y tareas programadas (vencimientos, depuración) | VPS, proceso aparte |
| Autenticación | Usuarios, contraseñas, invitaciones, recuperación y segundo factor | Supabase Auth, usado solo desde el servidor |
| Base de datos | Datos de todas las empresas, con RLS por empresa y rol como segunda barrera | Supabase Postgres |
| Archivos | Fotos de la tarea y PDF, en buckets privados | Supabase Storage |
| Correo | Envío con el dominio de GV Soluciones | Proveedor de correo transaccional o SMTP |

**Qué ve alguien de afuera.** Solo la pantalla de ingreso. El resto de las páginas, los scripts y los estilos de la aplicación se entregan únicamente con una sesión válida.

**Qué ve un usuario con sesión.** Las pantallas y los datos que su rol permite. El código que llega a su navegador es solo la interfaz (botones, formulario, modo sin señal), minificado y sin mapas de código fuente. Las reglas de puntaje, los permisos, las consultas y las claves nunca salen del servidor. Ningún código que corre en un navegador se puede ocultar del todo, por eso lo sensible no se manda.

**Capas de seguridad.**

1. **Repositorio privado.** El código deja de ser público. Las claves viven en variables de entorno del VPS, nunca en el repositorio.
2. **Supabase cerrado.** El navegador no recibe ninguna clave de Supabase. El servidor consulta con el token del usuario, así RLS sigue filtrando por empresa aunque falle un control en el código; la clave de servicio se usa solo para tareas de administración. Registro público desactivado (solo se entra por invitación), buckets privados y, si el plan lo permite, conexiones a la base restringidas a la IP del VPS.
3. **Sesión segura.** Cookie de sesión `HttpOnly`, `Secure` y `SameSite=Strict`, protección contra CSRF y cierre por inactividad. Segundo factor (TOTP) obligatorio para Administrador y Consultor, opcional para el resto.
4. **Ingreso protegido.** Límite de intentos por usuario y por IP, bloqueo temporal y aviso al usuario ante intentos fallidos repetidos.
5. **Cabeceras y transporte.** Solo HTTPS con HSTS, política de contenido (CSP) estricta, el sitio no se puede incrustar en otros y no se listan directorios.
6. **VPS endurecido.** Firewall con solo los puertos 80 y 443 abiertos; SSH solo con llave, sin root y, mejor, solo por VPN; actualizaciones de seguridad automáticas; fail2ban; la aplicación corre en contenedores sin privilegios.
7. **Opcional: Cloudflare delante.** Oculta la IP del VPS, frena ataques de denegación de servicio y suma un firewall de aplicación.
8. **Auditoría.** Registro de ingresos, cambios, correcciones, aprobaciones, exportaciones y depuraciones, consultable por el Administrador.

**Uso sin señal con el VPS.** La aplicación se instala en el celular como PWA después de ingresar. Guarda la interfaz y los padrones para trabajar sin red, y la cola de envíos sube las visitas al VPS cuando vuelve la conexión. Si la sesión venció, pide ingresar de nuevo antes de subir, sin perder el borrador.

**Cuánto crece.** Supuestos para dimensionar, a reemplazar por los reales: 50 visitas por empresa por mes, unas 120 respuestas por visita y 2 MB de archivos por visita (5 fotos de 300 KB más el PDF).

| Escenario | Visitas por año | Filas de respuestas por año | Archivos por año |
| --- | --- | --- | --- |
| 5 empresas (hoy) | 3.000 | 360.000 | 6 GB |
| 50 empresas | 30.000 | 3,6 millones | 60 GB |
| 200 empresas | 120.000 | 14 millones | 240 GB |

Postgres maneja 14 millones de filas por año sin problema si los índices están bien puestos. Lo que crece de verdad son las fotos, y van a Storage; con la depuración a 13 meses, el volumen se estabiliza en lo que se carga en ese período.

**Recomendaciones de escala.**

1. **Una sola base para todas las empresas**, con `empresa_id` en cada tabla y RLS. No crear un proyecto por empresa: multiplica costos y migraciones, y el Consultor no podría ver todas las empresas juntas.
2. **Plan pago desde producción.** El plan gratuito pausa el proyecto tras una semana sin uso y no tiene copias de seguridad. El plan Pro cuesta unos USD 25 por mes e incluye copias diarias (valor aproximado, verificar el precio vigente). Usar dos proyectos: pruebas y producción.
3. **RLS eficiente.** Una función `mis_empresas()` que devuelve las empresas del usuario una vez por consulta, índices por `empresa_id` y `auth.uid()` evaluado una sola vez. Antes de salir, probar con datos sintéticos de 200 empresas.
4. **Fotos livianas.** Comprimirlas en el celular (1600 px, JPEG o WebP de unos 300 KB), generar miniaturas para las pantallas y entregarlas a través del servidor después de verificar el permiso.
5. **Métricas en la base.** Los puntajes se guardan al enviar la visita, y los reportes salen de funciones y vistas agregadas, con paginación. Nunca se traen todas las visitas de una vez, como hacía el MVP.
6. **PDF y mail en el worker, con cola.** Al enviar se crea un registro en la cola; el worker genera el PDF, manda el mail, registra el resultado y reintenta si falla. Al correr en el VPS no tiene los límites de tiempo de las funciones de Supabase.
7. **Migraciones y pruebas.** Esquema versionado en `supabase/migrations` y pruebas automáticas de los permisos por rol, como en SICOP.

**Cómo crece sin rediseñar.** Primero se agranda el VPS (CPU y memoria) y el cómputo de Supabase. Como el servidor de la aplicación no guarda estado, después se pueden correr varias copias detrás del proxy o en un segundo VPS. Para reportes pesados se agrega una réplica de lectura de la base.

**Backup y depuración.** El Administrador y el Consultor tienen dos botones en Configuración:

- **Exportar backup.** Descarga un archivo SQL con las entradas de una empresa elegida o de toda la base. Lo genera una función de servidor y queda registrado quién lo bajó y cuándo.
- **Depurar datos viejos.** Borra todas las entradas con más de 13 meses: la fecha de corte es la fecha actual menos 13 meses. Ejecutado el 30 de diciembre de 2027, borra todo lo anterior al 30 de noviembre de 2026. Antes de borrar muestra cuántas visitas y archivos se van a eliminar, pide confirmación y ofrece bajar el backup general. La depuración queda registrada con quién, cuándo, la fecha de corte y la cantidad borrada.

**Despliegue.** Docker Compose con proxy, aplicación y worker. Cada versión se publica desde el repositorio privado con un despliegue automático por SSH, con ambientes de pruebas y de producción separados. Copias de seguridad: las diarias de Supabase, el backup SQL de Configuración y una imagen periódica del VPS.

**Tecnología sugerida.** Node.js con TypeScript y SvelteKit (adaptador de Node): renderiza en el servidor, garantiza que el código de `$lib/server` nunca llegue al navegador y soporta PWA. Next.js es una alternativa equivalente. Se reutiliza el CSS de SICOP tal cual.

## Decisiones y preguntas abiertas

Con este diseño se cierran los puntos abiertos del relevamiento así:

| Punto del relevamiento | Decisión |
| --- | --- |
| Varios oficiales o ayudantes | Un checklist por persona; el rubro suma todos |
| Varios vehículos | Un checklist por vehículo; el rubro suma todos |
| Visita sin ayudante | El rubro queda no evaluado |
| «SI, Mal» | Cuenta como cumplido; el factor es configurable |
| Métodos por empresa | El inspector elige solo entre los métodos habilitados de la empresa |
| Pesos de PNT y PODA | Una matriz por servicio, cargada desde cada planilla |
| Mail por sucursal | Regla por empresa: mails de la empresa o de la sucursal, más copias |
| Quién recibe el informe | Sigue el mail con el PDF; además, los usuarios de la empresa entran como Visitante |
| Plantilla del informe | Informe propio con los mismos datos que hoy completa AutoCrat |

Preguntas del diseño:

- [ ] ¿La empresa es la contratista inspeccionada (CyR y las otras 4), o hay un nivel de cliente por encima con varias contratistas?
- [x] ¿Quién da de alta a los Admin empresa y a los Visitantes? Resuelto: Admin empresa solo el Administrador; Inspectores y Visitantes también el Admin empresa.
- [ ] ¿Qué son los «documentos» que se cargan: papeles del personal y de los vehículos con vencimiento (licencias, seguros, VTV), o archivos sueltos de la empresa?
- [x] ¿El Inspector ve solo sus visitas o todas las de su empresa? Resuelto: solo las suyas; puede cargar personas, vehículos y herramientas, que valida el Admin empresa.
- [x] ¿El inspector carga la visita desde el celular en el campo, a veces sin señal? Resuelto: sí, desde el celular en campo; ver «Uso en campo desde el celular».
- [x] ¿Las sucursales son de cada empresa o son una lista común (las 20 de hoy)? Resuelto: son de cada empresa.
- [x] ¿El Admin empresa puede corregir visitas de su empresa? Resuelto: sí, solo las de su empresa, y cada cambio queda registrado.

Preguntas de arquitectura:

- [ ] ¿Qué proveedor de VPS y qué dominio se usan?
- [ ] ¿Se pone Cloudflare delante del VPS?
- [ ] ¿SvelteKit o Next.js para la aplicación?
- [ ] ¿Qué proveedor de correo se usa para mandar los informes?
