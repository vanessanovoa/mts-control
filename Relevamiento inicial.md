# MTS Control · Relevamiento inicial

Fecha: 2026-11-25

Este documento registra cómo se trabaja hoy y qué tiene que cubrir el sistema nuevo. **No define el diseño.** Se relevó con un solo cliente como ejemplo, pero el sistema debe admitir N clientes.

## Resumen

MTS Control pasa a ser el único lugar donde se carga, calcula, informa y analiza una visita de campo de seguridad. Hoy eso se reparte entre un formulario de Google, una planilla de Excel con fórmulas y un trabajo de AutoCrat.

- **Qué se visita:** cuadrillas y contratistas de servicios eléctricos, en tres servicios: MANT (mantenimiento), PNT (pérdidas no técnicas) y PODA.
- **Qué se mide:** el cumplimiento de seguridad, como puntaje obtenido sobre puntaje asignado, por método de trabajo seguro (MTS) y por rubro (oficial, ayudante, herramientas, vehículo).
- **Qué se decidió:** el Excel queda solo para importar los datos históricos. Cuando se habilite el formulario del sistema, el Excel se jubila.
- **Estado:** relevamiento. Lo ya construido (el MVP en `docs/`) no se toma en cuenta para el diseño.

## Cómo se trabaja hoy

Hay un Google Form por servicio (MANT, PNT y PODA) y cada cliente tiene los tres, cada uno con su propio Excel de respuestas y su propio trabajo de AutoCrat. Los datos quedan repartidos en muchos libros independientes, sin una base única.

1. **El inspector llena el formulario** del cliente y del servicio que corresponde, con las fotos de la tarea.
2. **La respuesta cae en el Excel de ese formulario** (con hojas `datos`, `puntaje` y la de configuración de AutoCrat). A la derecha de las respuestas hay columnas con fórmulas que calculan puntajes, marcas, ID, fotos y destinatarios.
3. **El AutoCrat de ese Excel se dispara al recibir la respuesta**, completa un Google Doc de plantilla con las etiquetas `<<campo>>` y genera un PDF por visita en una carpeta de Drive.
4. **AutoCrat envía el mail** a la empresa (o a la sucursal) con el PDF adjunto y copia fija a la administración.
5. **No hay análisis consolidado:** cada Excel se mira por separado, y sus fórmulas dependen de que las columnas no cambien de posición.

Hoy no existe ningún sistema propio: lo único en uso es el Google Form, que completa el Excel. Para el relevamiento se dispone de una copia en HTML del formulario de MANT (hecha con Flask, en `source/visita_campo/`), que sirve como plantilla de los campos y no está en producción.

## El formulario actual

El formulario de Google (MANT, relevado a partir de su copia en HTML) tiene seis bloques, y es la base de los campos que el sistema nuevo debe replicar.

| Bloque | Campos | Notas |
| --- | --- | --- |
| Equipo de trabajo | Empresa, N° de cuadrilla, oficiales, ayudantes, dominio del vehículo | Oficiales y ayudantes son un solo texto separado por comas |
| Registro de visita | Fecha, hora, sucursal, inspector, ciudad/localidad, dirección, N° de formulario RA-9, tipo de tarea | Fecha, empresa, inspector y método 1 son obligatorios |
| Nivel de tensión | Baja tensión (BT), media tensión (MT) | En el sistema actual se elige una sola; **el sistema nuevo admite BT, MT o ambas** (cambio del 2026-11-28) |
| Métodos de trabajo seguro | 4 selectores; cada método elegido abre 10 ítems Si / No / N/A y una observación | El método 1 es obligatorio; del 2 al 4 admiten "No Aplica" |
| EPP, herramientas y vehículo | EPP oficial (14), EPP ayudante (6), herramientas (15), vehículo (11); cada bloque con observación | EPP y herramientas: SI Bien / SI Regular / SI Mal / NO / N/A; vehículo: SI / NO / N/A |
| Soporte fotográfico | Una o varias fotos de la tarea | Obligatorias; se reducen a 1600 px |

Opciones de lista que hoy son fijas: 5 empresas, 20 sucursales, 3 inspectores y 4 tipos de tarea (trabajo en proximidad de tensión, en LAMT sin tensión, en LABT con tensión y en LABT sin tensión).

El bloque de equipo de trabajo (oficiales, ayudantes y vehículos) se define en el momento del diseño.

## Lo que calcula el Excel

A la derecha de las respuestas hay unas 35 columnas con fórmulas, casi idénticas en los tres servicios. El sistema nuevo tiene que producir lo mismo a partir de las respuestas cargadas.

| Cálculo | Cómo se hace hoy |
| --- | --- |
| Marcas X por método (MTS01 a MTS10) | Una X si el método aparece en cualquiera de los 4 selectores |
| Método aplicado (por selector) | Texto con cada ítem y su descripción, armado con `TEXTJOIN` |
| Observación del método (por selector) | Toma la columna de observación según el método elegido |
| Puntaje 1 a 4 | `SUMPRODUCT` de las respuestas "SI" por el peso de cada ítem, sobre el total del método menos los "N/A"; resultado `"obtenido / asignado"` |
| Puntaje oficial, ayudante, herramientas y vehículo | Igual, con los pesos de la hoja `puntaje`; se toma solo lo que está antes de la coma ("SI, Mal" cuenta como "SI") |
| Total | Suma de los numeradores y de los denominadores de los ocho puntajes |
| ID de la visita | `VCM-GV-001`, `VCPNT-GV-001` o `VCPODA-GV-001`, según el número de fila |
| Fotos 1 a 5 | Divide el campo de fotos por coma y convierte el enlace de Drive a enlace de vista |
| Logo de la empresa y firma del inspector | Buscan en la hoja `datos` por nombre |
| Destinatarios del mail | Depende de cada empresa. En la planilla hoy: las que no son CyR, al mail de la empresa; CyR, al de la sucursal; sin coincidencia, a la casilla de administración de GV Soluciones |
| Enlace al PDF generado | Lo escribe AutoCrat al terminar |

Hay dos problemas en las fórmulas que el sistema nuevo no debe heredar:

- Los pesos están escritos a mano dentro de cada fórmula, además de en la hoja `puntaje`.
- En MANT, algunas fórmulas del 4° método apuntan a la fila siguiente (`$MK3` en lugar de `$MK2`), y varios puntajes de las planillas salen mal: denominador 0 (`25 / 0`), vehículo `0 / 30`, totales sobre 100 % (`134 / 126`).

## Catálogos y matrices de puntaje

La hoja `puntaje` define qué se evalúa y cuánto vale cada ítem. Hoy todo es una lista fija; el sistema nuevo tiene que hacerla configurable.

**Escala de peso por ítem:** Alto = 3, Moderado = 2, Bajo = 1.

| Matriz | Ítems hoy | Total hoy | Lo que se necesita |
| --- | --- | --- | --- |
| Métodos MTS | 10 métodos × 10 ítems (totales 28, 29, 28, 28, 26, 28, 28, 27, 27, 26) | por método | Definir métodos nuevos y qué métodos usa cada empresa |
| EPP del oficial | 14 | 39 | Puede haber más de un oficial por inspección |
| EPP del ayudante | 6 | 15 | Puede haber más de un ayudante, o ninguno |
| Herramientas | 15 | 42 | Matriz definida por empresa |
| Vehículos | 11 | 30 | Puede haber más de un vehículo por inspección; matriz definida por empresa |

Otros catálogos que hoy viven en la hoja `datos`:

- **Empresas:** 5 cargadas hoy, cada una con sus mails de destino y la imagen de su logo.
- **Inspectores:** 3 cargados hoy, cada uno con la imagen de su firma.
- **Destinatarios de mail:** según cada empresa (CyR, por sucursal).
- **Sucursales y tipos de tarea.**

La regla de puntaje que surge de las planillas: SI suma el peso; NO o vacío suma 0; N/A suma 0 y descuenta su peso del denominador. Un bloque sin ninguna respuesta se considera no evaluado.

## Diferencias entre MANT, PNT y PODA

Los tres servicios comparten el esqueleto, pero PNT se aparta más que PODA. Esto sale de los encabezados de las tres planillas.

| Aspecto | MANT | PNT | PODA |
| --- | --- | --- | --- |
| Prefijo del ID | `VCM-GV` | `VCPNT-GV` | `VCPODA-GV` |
| Campo propio | — | Número de Orden / NIS | — |
| Oficial y ayudante | Dos campos de texto con varios nombres separados por coma | Un campo para oficial y otro para ayudante, en singular | Igual que MANT |
| Selectores de método | 4 | 3 en la planilla | 4 |
| EPP del oficial | 14 ítems | 12 ítems | 14 ítems |
| Herramientas | 15 (pértigas, equipos de PAT, motosierra) | 15 distintas (detector de tensión BT, pinza amperimétrica, separador de fase, corta fierro) | 15, igual que MANT |
| Vehículo | 11 | 11 | 11 |
| Posición de la cuadrilla | Columna C | Columna al final (NV) | Columna C |

Errores de copia en AutoCrat que conviene no heredar: el nombre del archivo de PNT dice "MANT", el asunto del mail de PODA dice "PNT", y en PODA hay un enlace al PDF con la etiqueta de cuadrilla sin reemplazar.

## Informe y mail (AutoCrat)

Cada servicio tiene un trabajo de AutoCrat que corre al recibir una respuesta y genera el informe en PDF y el mail. Es la función que el sistema nuevo tiene que reemplazar.

- **Plantilla:** un Google Doc con etiquetas `<<campo>>` y una imagen para el logo de la empresa. Relevada la de MANT (`source/templates/Mantenimiento GV.docx`; es el formato de referencia). Estructura del informe, en orden: logo y empresa; título «Visita de campo»; score total; datos del equipo (N° de visita, cuadrilla, oficiales, ayudantes, vehículo, profesional actuante); datos de la visita (fecha, hora, dirección, ciudad, sucursal, NIS/RA-9); tareas (tarea, nivel de tensión); tabla de los 10 métodos con la marca X; hasta 4 bloques «Método aplicado» (nombre, puntaje, pasos cumple/no cumple y observaciones); 5.1 EPP oficiales (14 ítems, puntaje y observaciones); 5.2 EPP ayudantes (6); 6. Herramientas (15); 7. Vehículos (11); «Se notificó a» (mails); registro fotográfico (hasta 5 fotos) y firma del inspector. Errores de la plantilla que no hay que heredar: la numeración de ayudantes continúa la del oficial (5.1.15 a 5.1.20), los ítems de vehículo repiten la numeración 6,x y hay dos secciones «7».
- **Pendiente de las plantillas:** los Docs de PNT y PODA.
- **Salida:** un PDF por visita, en una carpeta de Drive, con el nombre `VISITA DE CAMPO <servicio> <Empresa> <Fecha> CUAD <N°>`.
- **Destinatarios:** de 1 a 4 personas de la empresa evaluada, con copia a la consultora (GV Soluciones). La columna `mails` de hoy aplica la regla de empresa y sucursal.
- **Asunto:** `Visita de campo <servicio> <Empresa> <ID> Cuad Nro <N°> <Fecha>`.
- **Cuerpo:** mensaje formal con N° de visita, profesional asignado, fecha y cuadrilla, que adjunta el informe con el detalle de las tareas y cierra con "Saludos cordiales, GV Soluciones".
- **Disparador:** al recibir la respuesta del formulario; no hay disparo por horario.

## Alcance del nuevo sistema

El sistema nuevo tiene que cubrir de punta a punta lo que hoy hacen Google Forms, el Excel y AutoCrat, y sumar la configuración que hoy está escrita a mano. Son requisitos relevados, no un diseño.

**1. Captura de visitas**

- Formulario propio que replique los campos del formulario actual, para los tres servicios.
- Fotos de la tarea, obligatorias y múltiples.
- Uno o varios oficiales y uno o varios ayudantes por visita; la cuadrilla puede ser solo de oficiales, solo de ayudantes o mixta.
- Uno o varios vehículos por visita, cada uno con su propio checklist.

**2. Configuración por empresa**

- Catálogo de métodos MTS editable: crear métodos nuevos, con sus ítems y pesos, y definir qué métodos usa cada empresa.
- Matriz de herramientas definida por empresa.
- Matriz de vehículos definida por empresa.
- Matrices de EPP de oficial y de ayudante.
- Empresas con logo, inspectores con firma, sucursales, tipos de tarea y destinatarios de mail. El sistema debe permitir sumar clientes nuevos (hoy 5 empresas, a futuro N) sin cambios de código.

**3. Cálculos**

- Puntajes por método y por rubro, y total, con la regla de las planillas.
- Un solo lugar para los pesos, en lugar de fórmulas y hojas duplicadas.
- ID estable por visita y por servicio.
- Los puntajes y las marcas se derivan de las respuestas; no se cargan a mano.

**4. Salida**

- Informe en PDF por visita.
- Envío por mail a la empresa o sucursal que corresponda, con copia a la administración.

**5. Análisis**

- Ver las visitas con filtros (cliente, cuadrilla, inspector, sucursal, fechas, servicio y método) y sacar reportes de cumplimiento, sobre una base única.

**6. Datos históricos**

- Importación de los Excel antiguos, una sola vez, conservando los ID de origen. Después, el Excel se jubila.

**7. Accesos**

- Login real con roles (administrador, auditor, revisor) y gestión de usuarios.

**8. Servicio para el Grupo DESA**

- Informar a DESA el estado de sus contratistas: ranking, planificación de visitas, criticidad y seguimiento de desvíos, visita de obrador y base legal. Detalle en `Relevamiento Grupo DESA.md`.

## Puntos abiertos

Quedan datos por conseguir y decisiones por tomar antes de poder diseñar.

- [x] Plantilla del informe de MANT: relevada (`source/templates/Mantenimiento GV.docx`). Faltan las de PNT y PODA.
- [x] Quién recibe el informe: de 1 a 4 personas de la empresa evaluada por mail, con copia a la consultora. Queda abierto si las empresas también tendrán acceso al sistema.
- [ ] Pesos de PNT y PODA: confirmar que son los de MANT y verificar la hoja `puntaje` de cada una.
- [ ] Reglas de mail por sucursal para las empresas que no son CyR.
- [ ] Vehículos múltiples: cómo se calcula el puntaje del rubro con más de un vehículo (promedio, suma o el peor).
- [ ] Oficiales y ayudantes múltiples: si cada uno se puntúa por separado o se evalúa el equipo; hoy hay un solo juego de respuestas por visita.
- [ ] Visita sin ayudante: cómo se trata el rubro en el total (no evaluado, como un bloque vacío).
- [ ] "SI, Mal": si debe seguir contando como cumplido o restar puntos.
- [x] Métodos: los 10 métodos MTS valen para los tres servicios (MANT, PNT y PODA).
- [ ] Métodos por empresa: si una empresa solo puede elegir sus métodos habilitados o puede evaluar cualquiera.
- [ ] Copias en HTML: confirmar que la de MANT es fiel al Google Form y conseguir las de PNT y PODA.
