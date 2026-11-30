# MTS Control · Relevamiento del formulario de visita de campo

Fecha: 2026-11-28 · Versión 1 (validada con la primera maqueta)

Este documento recoge **cómo tiene que ser el formulario de carga** del sistema nuevo, a partir del formulario de Google de MANT (`Visita de Campo MANT 2026 - Google Forms.pdf`), de las planillas de MANT, PNT y PODA y de lo que se fue decidiendo con el usuario. Complementa a `Relevamiento inicial.md` (cómo se trabaja hoy y alcance general). Todavía **no es un diseño técnico**: describe qué se carga, en qué orden, con qué reglas y qué falta definir.

La maqueta de referencia está en `prototipo/index.html` (datos de ejemplo inventados; no guarda en servidor, no calcula puntajes ni envía mails). Se probó con el usuario y quedó así «por ahora»: lo que sigue refleja la maqueta, más las reglas de cálculo y de edición que la maqueta todavía no ejecuta.

**En una línea:** un solo formulario para todos los sectores, que se carga en 8 pasos, con personal y vehículos tomados de la nómina de la empresa, métodos de a uno (hasta 10), EPP por persona, herramientas y vehículo por vehículo, fotos, observación general y firma dibujada; al enviar sale el mail con el informe.

## 1. Qué cambia respecto del formulario actual

| Hoy (Google Form por servicio y por cliente) | Sistema nuevo |
| --- | --- |
| Un formulario por servicio (MANT, PNT, PODA) y por cliente | **Un solo formulario** para todos los sectores, presentes y futuros |
| Oficiales y ayudantes escritos en un texto con comas | Se eligen de la **nómina de la empresa**; si falta alguien, se agrega al vuelo |
| Un dominio de vehículo escrito a mano | Se elige de los **vehículos activos de la empresa**; si falta, se agrega al vuelo |
| 4 selectores de método fijos, con los 10 métodos copiados en cada uno | Lista de **hasta 10 métodos, sin repetir**; cada método se define una sola vez |
| Un solo juego de respuestas de EPP por cuadrilla | EPP **por persona** (oficial, ayudante y chofer) |
| Herramientas y vehículo como un único bloque | **Por vehículo**: cada uno tiene su estado y sus herramientas |
| EPP y herramientas con 6 casillas combinables (SI, NO, N/A, Bien, Regular, Mal) | Dos pasos: cumple (SI / NO / N/A) y, si es SI, estado (Bien / Regular / Mal) |
| Fecha y hora de la respuesta | Fecha y hora de la visita, cargadas a mano |
| Firma como imagen guardada por inspector | Firma dibujada en pantalla al terminar la carga |
| Tipo de tarea (4 opciones fijas) | Se elimina del formulario |

## 2. Quién carga

- **Inspector de la consultora (consultor):** puede cargar para cualquier empresa. Elige la empresa al iniciar y, desde ahí, todo lo que ve (nómina, vehículos, sucursales, listas) es solo de esa empresa.
- **Inspector de empresa:** solo carga para su empresa; no elige empresa.
- El inspector no se ingresa en el formulario: es el usuario que inició sesión.
- Los datos de una empresa **nunca se mezclan** con los de otra. Una misma persona o un mismo vehículo puede existir en más de una empresa, pero son registros separados, cada uno con su propio estado de validación. El sistema no autocompleta datos entre empresas; los completa el administrador de cada una.
- La consulta de visitas anteriores, el acceso de las empresas y los roles de administración se definen aparte; este documento cubre solo la carga.

## 3. Flujo del formulario

Pasos, en orden. Se puede volver atrás; para avanzar hay que completar lo obligatorio del paso.

1. **Inicio:** empresa (solo el consultor) y sector a controlar (MANT, PNT, PODA u otros). Primero la empresa, después el sector.
2. **Equipo de trabajo:** cuadrilla, personal y vehículos.
3. **Visita:** fecha, hora, sucursal, ciudad, dirección, RA-9 y nivel de tensión.
4. **Métodos de trabajo seguro:** de 1 a 10 métodos.
5. **EPP:** una evaluación por persona.
6. **Vehículos y herramientas:** una evaluación por vehículo.
7. **Fotos y observación general.**
8. **Firma y envío.**

El borrador se guarda automáticamente en el dispositivo y se sube al servidor cuando hay conexión; al volver, ofrece retomarlo.

## 4. Campos y reglas por paso

### 4.1 Inicio
- **Empresa:** obligatoria para el consultor; fija para el inspector de empresa.
- **Sector:** obligatorio. Hoy todas las empresas tienen habilitados los tres. Los métodos y sectores habilitados por empresa se configuran más adelante.
- El sector define qué ítems de EPP y herramientas se muestran y qué campos propios se piden (por ejemplo, N° de Orden / NIS en PNT).

### 4.2 Equipo de trabajo
- **N° de cuadrilla:** obligatorio, letras y/o números.
- **Personal:**
  - Se elige de la nómina de la empresa. Cargos: **oficial, ayudante y chofer**. El cargo propone el rol en la visita, y el inspector lo puede cambiar.
  - Tiene que haber al menos una persona (sin ella no se puede controlar nada), sin importar el cargo. **Bloques sin personal o sin vehículo:** si no hay ningún oficial (o chofer), el bloque de EPP de oficial queda **no evaluado**; si no hay ayudante, el de ayudante queda **no evaluado**; si no se carga vehículo, quedan **no evaluados** el vehículo y sus herramientas. Un bloque no evaluado no suma ni resta en el total (como un bloque sin respuestas). La cuadrilla puede tener solo oficiales (o choferes), solo ayudantes, o ambos; puede haber más de un oficial y más de un ayudante.
  - **El chofer se evalúa como oficial** (misma lista de EPP).
  - Si la persona no está: se agrega con **nombre y apellido, DNI y cargo**.
- **Vehículos:**
  - Se elige de los vehículos activos de la empresa. Uno o varios, o ninguno (por ejemplo, una cuadrilla que trabaja a pie).
  - Si no está: se agrega con **dominio, marca, modelo y tipo**. El tipo sale de una lista corta fija (hidrogrúa, hidroelevador, automóvil, utilitario, camioneta, camión).
- **Claves:** la persona se identifica por **DNI** y el vehículo por **dominio**, siempre dentro de la empresa (asociados a su CUIT o ID). El DNI es el número de legajo y **sale en el informe**.

### 4.3 Validación de lo que se agrega al vuelo
- Lo agregado queda **pendiente de validar**. La validación la hace **el administrador de la empresa después de la visita**, al recibir el informe.
- En el informe y en la nómina la persona o el vehículo figura con un **cartel rojo** («no registrado / pendiente de validar»).
- **Bloqueado:** si en una visita posterior se vuelve a cargar a esa persona o vehículo y la base todavía lo tiene pendiente, se lo marca como **BLOQUEADO**. Se avisa en el mail del informe y al administrador (el de la empresa y el de la consultora). El bloqueo no impide cargar la visita.
- **Sucursales:** las puede cargar el inspector y las valida el administrador. **Ciudades:** se pueden agregar libremente con «Otra», sin validación, porque el rango de desplazamiento cambia.

### 4.4 Datos de la visita
- **Fecha y hora de la visita:** las carga el inspector (obligatorias, sin precarga), porque el informe a veces se hace más tarde.
- **Sucursal:** de la empresa; con opción de agregar una nueva (pendiente de validar).
- **Ciudad / localidad:** lista, con «Otra».
- **Dirección donde se desarrolla la tarea** y **N° de formulario RA-9:** obligatorios.
- **N° de Orden / NIS:** solo PNT.
- **Tipo de tarea:** el formulario nuevo **no lo pide**. Las 4 tareas del formulario de Google de MANT (proximidad de tensión, LAMT sin tensión, LABT con tensión, LABT sin tensión) y la tarea «Otra» quedan fuera.
- **Nivel de tensión:** BT, MT o las dos a la vez (al menos una). En el informe se muestra separado por un guion: `BT`, `MT` o `BT - MT`. Se pide en todos los formularios.

### 4.5 Métodos de trabajo seguro
- Los 10 métodos (MTS-01 a MTS-10) valen para los tres sectores. Los métodos futuros se agregan por configuración.
- Se puede evaluar de 1 a 10 métodos; **no se puede repetir uno**. Al menos uno es obligatorio.
- Cada método tiene **10 pasos** con Si / No / N/A y una observación. **Hay que responder los 10 pasos** para poder cerrarlo.
- Al terminar un método, el formulario pregunta **«¿Querés analizar un nuevo método?»**.
- Los métodos evaluados se pueden editar o quitar mientras se carga la visita.

### 4.6 EPP (por persona)
- Se evalúa a **cada persona por separado**: oficial, chofer y ayudante. Lista de oficial (chofer incluido) o lista de ayudante, filtradas por sector.
- Cada ítem: **SI / NO / N/A** y, si es SI, **Bien / Regular / Mal** (obligatorio si es SI).
- Cierra con una **observación por persona**.
- El puntaje es individual y el de la visita **suma a todos**.

### 4.7 Vehículos y herramientas (por vehículo)
- Las herramientas son del vehículo, así que se controlan por vehículo.
- Por cada vehículo: checklist de **vehículo** (SI / NO / N/A, 11 ítems) y checklist de **herramientas** (SI / NO / N/A y, si es SI, Bien / Regular / Mal; ítems del sector). Cada uno cierra con su observación.
- El puntaje es individual por vehículo y el de la visita **suma a todos**.

### 4.8 Fotos y observación general
- **Fotos de la tarea:** de **1 a 5**, al menos una obligatoria. El informe muestra las cargadas. Se reducen de tamaño al enviar (hoy, 1600 px).
- **Observación general:** al final, opcional, para comentar algo particular de la visita.
- Más de 5 fotos es técnicamente posible; el límite práctico es el peso del PDF y del mail.

### 4.9 Firma y envío
- El inspector **firma dibujando en pantalla** al terminar la carga.
- Al enviar se genera el informe y **sale el mail enseguida**, a la empresa, al inspector y a la consultora (los destinatarios exactos se definen después). El envío queda registrado en la base.
- El informe lleva la marca de personal o vehículos no registrados, el DNI de cada persona y la firma.

### 4.9 bis Código de visita
- Cada visita lleva un código con el formato **`VC` + sector + `-` + código de la empresa + `-` + número**: `VCMANT-CMAS-002`, `VCPNT-CYR-001`, `VCPODA-GV-001` (las planillas actuales usan 2 dígitos: `VCMANT-CMAS-02`).
- **Código de la empresa:** dato nuevo de cada empresa (corto y único), se define **al dar de alta la empresa**.
- **Contador:** correlativo **por sector y empresa**, sin reiniciar por año, con **3 dígitos** (`001`; pasa a `1000` sin romperse).
- **Se asigna al enviar**, de forma atómica; los borradores no consumen número. Si la importación del histórico trae códigos, el contador sigue desde el último de cada empresa y sector.
- **Dónde aparece:** encabezado y pie de cada página del informe, asunto del mail, nombre del PDF y mensaje de «Visita enviada» («Visita enviada. Código: …»).
- **Correcciones:** conservan el mismo código y el informe agrega la versión (`VCMANT-CMAS-002 · v2`), con una franja roja «CORREGIDO» arriba, fecha, quién y qué se corrigió.

### 4.10 Edición posterior
- Pueden editar la visita **el inspector que la cargó y el administrador**, hasta **1 semana** después; pasado ese plazo queda cerrada.
- Cada edición **conserva la versión anterior**, deja registrado el cambio y envía un mail nuevo marcado **CORREGIDO**.
- Si edita el inspector no firma de nuevo. Si edita el administrador, el informe muestra al pie «Modificado por …».

### 4.11 Informe PDF (muestra en `prototipo/informe/`)
La muestra (`informe-muestra.pdf`, y `informe-muestra-corregido.pdf` para una corrección) se genera con `node prototipo/informe/generar.cjs` a partir de datos inventados y de los pesos de este documento. Define cómo es el informe que sale al enviar:
- **Encabezado:** logo de InspectIA a la izquierda y logo de la empresa a la derecha (si la empresa no tiene logo, su nombre en texto); título «Visita de campo · sector»; empresa, CUIT, sucursal y **código de visita**. El código también va en el pie de cada página, con «Página X de Y».
- **Primera página:** score total con semáforo (90 % o más Satisfactorio; 75 % a menos de 90 % Aceptable; menos de 75 % Requiere atención) y una barra por bloque (métodos, EPP de oficiales y chofer, EPP de ayudantes, herramientas, vehículos) con sus puntos; datos de la visita (fecha, hora, cuadrilla, inspector, dirección, ciudad, sucursal, RA-9, nivel de tensión); equipo con DNI y rol; vehículos; carteles rojos de **no registrado / bloqueado** y aviso para la empresa; leyenda del cálculo.
- **Sin sección «Tareas»:** el tipo de tarea no se pide; queda solo el nivel de tensión.
- **Métodos:** una tabla por método con los 10 pasos, peso y Sí / No / N/A; los «No» van resaltados.
- **EPP, herramientas y vehículo:** una matriz por tipo, con un ítem por fila y una columna por persona o vehículo (Bien / Regular / Mal / No / N/A). Cada estado lleva texto además de color.
- **Debajo de cada tabla o matriz**, en este orden: **Observaciones** (siempre se muestra el recuadro; «Sin observaciones» si está vacío) y **Hallazgos** (ítems en «No» o «Mal»; «Sin hallazgos» si no hay). Así se contrasta lo marcado con lo que el inspector aclaró. En EPP y herramientas, las observaciones y los hallazgos van por persona o por vehículo.
- **Cierre:** observación general, fotos (de 1 a 5, con leyenda) y firma dibujada con nombre del inspector, fecha y hora; a quién se notificó.
- **Corrección:** franja roja arriba «CORREGIDO · VERSIÓN n» con fecha, quién corrigió y qué se corrigió; código con versión (`VCMANT-DNOR-002 · v2`); al pie, versión y fecha. Si corrige el administrador, «Modificado por …».
- **Cómo se ve el informe:** cuando el inspector (o la empresa) pide ver un informe, **se abre primero en la web**, con el mismo contenido y la misma estructura que el PDF, adaptado a la pantalla (el celular incluido). Desde ahí tiene un botón **«Descargar PDF»**. El PDF es el mismo informe, el que se adjunta al mail al enviar. Conviene una **única plantilla** para la vista web y el PDF, para que nunca difieran. La maqueta en `prototipo/informe/informe.html` ya muestra esta vista, con la barra superior y el botón (en el PDF esa barra no sale).
- **Peso:** con 5 fotos de 1600 px (unos 340 KB cada una) el PDF pesa cerca de 1,7 MB; con fotos reales de celular se espera entre 1,5 y 3 MB.
- **Pendiente:** el informe de PNT y PODA usa esta misma plantilla por ahora; el logo de cada empresa se carga al darla de alta.

## 5. Cálculo (reglas ya definidas)

- **Regla de las planillas:** SI suma el peso del ítem; NO o vacío suma 0; N/A suma 0 y descuenta su peso del denominador. Escala: Alto 3, Moderado 2, Bajo 1.
- El puntaje de cada **método, persona y vehículo** es individual. El **total de la visita** suma numeradores y denominadores de todos, no promedia porcentajes.
- Como en el formulario nuevo los ítems son obligatorios, el «vacío» deja de ser un caso para los bloques que se cargan.
- **«Regular» y «Mal» restan puntos** (en EPP y herramientas, los únicos con estado). Escala definida: **Bien suma el 100 % del peso, Regular el 50 % y Mal 0 %**, y el denominador no cambia (Mal puntúa igual que un NO, pero se distingue en el informe).
- **Los pesos de PNT y PODA son los de MANT.** Los pesos de MANT están en el anexo. Los 7 ítems de herramientas propios de PNT, que MANT no tiene, llevan **peso 2** (valor provisorio hasta confirmarlos).

## 6. Hallazgos al comparar MANT, PNT y PODA

- Los **10 métodos con sus 10 pasos y pesos son idénticos** en los tres servicios.
- **EPP del oficial:** MANT y PODA, 14 ítems; PNT, 12 (no tiene protector de brazos ni de piernas). «Guantes dieléctricos» es el mismo ítem en los tres (sin «Clase 2»).
- **EPP del ayudante:** 6 ítems, iguales.
- **Herramientas:** 15 en cada servicio. 8 son comunes; 7 son propias de PNT y 7 propias de MANT y PODA. En total 22 ítems distintos, cada uno asignado a sus sectores.
- **Vehículo:** 11 ítems, iguales.
- **Campo propio de PNT:** N° de Orden / NIS.
- El informe actual de MANT tiene una sección «Tareas» (tarea y nivel de tensión); sin el tipo de tarea, queda solo el nivel de tensión.

## 7. Errores del formulario y las planillas actuales que no se heredan

- Numeración de ítems escrita a mano y repetida por selector (1.1.1, 2.1.1, 4.10.10…).
- Textos con errores de escritura («HERRAMEINTAS», «chiopeadora», «tesnión», «distanias», «metodo»).
- Pesos escritos a mano dentro de cada fórmula, además de la hoja `puntaje`.
- Fórmulas de MANT del 4° método apuntando a la fila siguiente.
- Puntajes de las planillas mal calculados (denominador 0, totales mayores a 100 %).
- Sucursal y ciudad con la misma lista.
- Nivel de tensión como casillas cuando la regla es elegir una.
- Casillas combinables en EPP y herramientas (por ejemplo NO + Bien).

## 8. Supuestos adoptados en la maqueta

Se usaron para poder armarla y no tuvieron objeciones al probarla. Se pueden cambiar.

- El EPP y el checklist del vehículo se completan **enteros** para avanzar (igual que los pasos de cada método).
- Cada persona y cada vehículo tiene **su propia observación**; las herramientas tienen una más por vehículo.
- Las fotos no se guardan en el borrador de la maqueta (en el sistema real sí se conservan hasta enviar).
- Hace falta al menos **un vehículo** y al menos **un oficial o chofer**.
- El DNI se valida solo por formato (7 u 8 números); el dominio, por longitud.

## 9. Puntos abiertos

- [x] **Pesos de PNT y PODA:** son los de MANT. Las 7 herramientas propias de PNT llevan peso 2, provisorio.
- [x] **«Regular» y «Mal»:** restan puntos. Escala: Bien 100 %, Regular 50 %, Mal 0 %.
- [x] **Informe de PNT y PODA:** por ahora usan la misma plantilla que MANT. Se revisa más adelante.
- [ ] **Destinatarios del mail:** reglas por empresa y sucursal, y a quién se avisa un bloqueo.
- [ ] **Validación en la práctica:** cómo la empresa habilita lo pendiente desde el informe (enlace, acceso al sistema u otro) y cómo se notifica.
- [ ] **Métodos y sectores por empresa:** hoy todas usan todo; se arma después.
- [x] **Chofer:** suma puntos como oficial (misma lista de EPP, entra en el total de la visita).
- [ ] **Persona con rol distinto al cargo:** definir qué se informa cuando el rol en la visita difiere del cargo de la nómina.
- [ ] **Importación del histórico:** cada método cargado en los 4 selectores viejos pasa a ser un método de la lista nueva; los «No Aplica» se descartan.
- [ ] **Copias en HTML de PNT y PODA** para confirmar sus campos.
- [x] **Sección «Tareas» del informe:** se elimina; queda solo el nivel de tensión en «Datos de la visita».
- [x] **Semáforo del informe:** 90 % o más Satisfactorio; 75 % a menos de 90 % Aceptable; menos de 75 % Requiere atención.

## 10. Anexo: catálogo para la maqueta

El catálogo completo (los 10 métodos con sus 10 pasos, EPP, herramientas y vehículo, con los pesos de MANT y los sectores de cada ítem) está a continuación. Los pesos son los de la hoja `puntaje` de MANT, de referencia.

### Métodos de trabajo seguro (10 pasos cada uno; pesos de MANT)

**MTS-01 Trabajo en Proximidad de Tensión** (total 28)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se verificaron correctamente las instalaciones · peso 3
5. Se verificó correctamente el ambiente de trabajo · peso 2
6. Cumple correctamente con los EPP designados para la tarea en base al método · peso 3
7. Cumple correctamente con los EPC designados para la tarea en base al método · peso 3
8. Se verificó las condiciones de los postes y crucetas · peso 3
9. Se verificó las condiciones de los cables, conexiones y aislaciones · peso 3
10. Se verificó y considero las condiciones climaticas, presencia de insectos o animales · peso 2

**MTS-02 Trabajo sin Tensión** (total 29)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se verificaron correctamente las instalaciones · peso 3
5. Se verificó correctamente el ambiente de trabajo · peso 2
6. Regla Nº 1: Cumple correctamente con el corte efectivo de las posibles fuentes de tensión · peso 3
7. Regla Nº 2: Se realizó correctamente el bloqueo y señalización · peso 3
8. Regla Nº 3: Se comprobó correctamente ausencia de tensión · peso 3
9. Regla Nº 4 Se colocaron correctamente las puesta a tierra · peso 3
10. Regla Nº 5 Se señalizó correctamente la zona de trabajo · peso 3

**MTS-03 Trabajo con Tensión** (total 28)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se definió correctamente el método de trabajo para ejecutar las tareas · peso 3
5. Se verificaron correctamente las instalaciones y ambiente de trabajo · peso 2
6. Se mantiene correctamente los dos niveles de aislación · peso 3
7. Se respeta No trabajar en dos potenciales a la vez · peso 3
8. El ambiente de trabajo e iluminación son los adecuados · peso 3
9. Se respeta no utilizar prendas metálicas u objetos que pongan en peligro al trabajador · peso 2
10. Se respeta la No interrupción de las tareas de TCT · peso 3

**MTS-04 Trabajos con Escalera Simple** (total 28)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se inspeccionaron correctamente las escaleras antes del ascenso · peso 3
5. Se inspeccionó correctamente el suelo donde será apoyada la escalera · peso 2
6. Se verificó correctamente el buen estado del poste · peso 3
7. Se verificó correctamente el buen estado del arnés de seguridad, y cabo de amarre · peso 3
8. Se colocó correctamente el arnés de seguridad con sistema anticaída, y cabo de amarre · peso 3
9. Utilizó correctamente la regla de los tres puntos de apoyo de la escalera · peso 2
10. Realiza la tarea con la asistencia de su compañero de trabajo · peso 3

**MTS-05 Trabajos con Escalera Doble** (total 26)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se inspeccionaron correctamente la escalera antes del ascenso · peso 2
5. Se inspeccionó correctamente el suelo donde será apoyada la escalera · peso 2
6. Se verificó la correcta instalación del limitador de apertura · peso 3
7. Se verificó correctamente los cuatro puntos de apoyo al suelo · peso 2
8. Se verificó correctamente el buen estado del arnes de seguridad · peso 3
9. Utilizo correctamente la regla de los tres puntos de apoyo de la escalera · peso 2
10. Realiza la tarea con la asistencia de su compañero de trabajo · peso 3

**MTS-06 Trabajos desde Barquilla** (total 28)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se inspeccionaron correctamente los equipos · peso 2
5. Se verificó correctamente el lugar de posicionamiento del hidroelevador · peso 3
6. Se verificó correctamente el estado y colocación de los bloqueos (cuñas) para las cubiertas · peso 3
7. En trabajo con tensión en BT o MT se verificó el correcto posicionamiento del chasis del vehículo en tierra · peso 3
8. Se verificó el correcto anclaje del sistema anticaída al hidroelevador · peso 3
9. Se respeta el uso de la soga de servicio para alcanzar las herramientas al operario que se encuentra en la barquilla · peso 2
10. Los operarios respetan las normas de seguridad para las operaciones en barquilla · peso 3

**MTS-07 Trabajos con Hidrogrúa** (total 28)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se inspeccionaron correctamente los equipos · peso 2
5. Se verificó correctamente el lugar de posicionamiento del hidrogrúa · peso 3
6. Se verificó correctamente el estado y colocación de los bloqueos (cuñas) para las cubiertas · peso 3
7. En trabajo con tensión en BT o MT se verificó el correcto posicionamiento del chasis del vehículo en tierra · peso 3
8. Se verificó correctamente el estado de la carga antes del izaje · peso 2
9. Se respeta la utilización de sogas para el movimiento de la carga · peso 3
10. Se respeta la No circulación de personas por debajo de las cargas elevadas · peso 3

**MTS-08 Trabajos con Motosierra** (total 27)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se verificó el correcto uso de EPP y EPC · peso 3
4. Se revisó correctamente el estado de la motosierra · peso 3
5. Se verificaron el ajuste, la lubricación de la cadena y los frenos de la motosierra · peso 3
6. Se verificaron que las medidas de seguridad sean las correctas · peso 3
7. Se verificó el nivel de combustible de la motosierra · peso 2
8. Se verifica el correcto arranque de la motosierra · peso 2
9. Se verifica que las maniobras de manipulación de la motosierra sean las correctas · peso 3
10. Se respeta que se realicen los cortes de manera correcta · peso 2

**MTS-09 Trabajos con Chipeadora** (total 27)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se señalizó correctamente la zona de trabajo · peso 3
3. Se respetan correctamente las distancias de seguridad · peso 3
4. Se verificó el correcto uso de EPP y EPC · peso 3
5. Se revisó correctamente el estado de la chipeadora · peso 2
6. Se verificaron los frenos de la chipeadora · peso 3
7. Se verificaron que las medidas de seguridad sean las correctas · peso 3
8. Se verificó el nivel de combustible de la chipeadora · peso 2
9. Se verifica el correcto arranque de la chipeadora · peso 2
10. Se verifica que las maniobras de manipulación de la chipeadora sean las correctas · peso 3

**MTS-10 Conducción con Vehículos** (total 26)

1. Se evaluaron correctamente todos los riesgos existentes · peso 3
2. Se verificaron los niveles de líquido del vehículo · peso 2
3. Se verificaron los niveles de aire de las cubiertas · peso 3
4. Se verificó el funcionamiento de todas las luces del vehículo · peso 3
5. Se respetó el correcto arranque del vehículo · peso 2
6. El conductor utilizó adecuadamente el cinturón de seguridad · peso 3
7. El conductor verificó el adecuado posicionamiento de asiento · peso 2
8. El conductor verificó los espejos retrovisores antes de dar arranque al vehículo · peso 2
9. Se verificó que el conductor no haya ingerido bebidas con alcohol ni farmacos antes y/o durante la conducción · peso 3
10. El conductor respetó los limites de velocidad establecidos · peso 3

### EPP del oficial (el chofer usa esta lista)

| # | Ítem | Peso (MANT) | Sectores |
| --- | --- | :-: | --- |
| 1 | Casco | 3 | Todos |
| 2 | Protección facial (máscara) | 3 | Todos |
| 3 | Protección ocular (lentes) | 3 | Todos |
| 4 | Camisa de grafa | 2 | Todos |
| 5 | Pantalón de grafa | 2 | Todos |
| 6 | Guantes de vaqueta | 2 | Todos |
| 7 | Guantes dieléctricos | 3 | Todos |
| 8 | Botín de seguridad | 3 | Todos |
| 9 | Arnés anticaída | 3 | Todos |
| 10 | Cabo de vida con amortiguador | 3 | Todos |
| 11 | Cabo de amarre (corbatín) | 3 | Todos |
| 12 | Cabo de posicionamiento | 3 | Todos |
| 13 | Protector de brazos (cuero) | 3 | MANT, PODA |
| 14 | Protector de piernas (cuero) | 3 | MANT, PODA |

### EPP del ayudante

| # | Ítem | Peso (MANT) | Sectores |
| --- | --- | :-: | --- |
| 1 | Casco | 3 | Todos |
| 2 | Protección ocular (lentes) | 3 | Todos |
| 3 | Camisa de grafa | 2 | Todos |
| 4 | Pantalón de grafa | 2 | Todos |
| 5 | Guantes de vaqueta | 2 | Todos |
| 6 | Botín de seguridad | 3 | Todos |

### Herramientas (por vehículo)

| # | Ítem | Peso (MANT) | Sectores |
| --- | --- | :-: | --- |
| 1 | Escalera simple | 3 | Todos |
| 2 | Escalera doble | 2 | Todos |
| 3 | Pinza universal | 3 | Todos |
| 4 | Pinza alicate | 3 | Todos |
| 5 | Destornillador Philips largo | 3 | Todos |
| 6 | Destornillador plano largo | 3 | Todos |
| 7 | Masa con mango de madera | 2 | Todos |
| 8 | Llave francesa | 2 | Todos |
| 9 | Motosierra | 3 | MANT, PODA |
| 10 | Pértiga acoplable (aislada 100 kV) | 3 | MANT, PODA |
| 11 | Pértiga extensible (aislada 100 kV) | 3 | MANT, PODA |
| 12 | Detector de tensión MT | 3 | MANT, PODA |
| 13 | Equipos de PAT N°1 | 3 | MANT, PODA |
| 14 | Equipos de PAT N°2 | 3 | MANT, PODA |
| 15 | Estrella colocación PAT | 3 | MANT, PODA |
| 16 | Detector de tensión BT | 2 (provisorio) | PNT |
| 17 | Pinza amperométrica | 2 (provisorio) | PNT |
| 18 | Separador de fase | 2 (provisorio) | PNT |
| 19 | Destornillador Philips corto | 2 (provisorio) | PNT |
| 20 | Destornillador plano corto | 2 (provisorio) | PNT |
| 21 | Llave de 13 mm | 2 (provisorio) | PNT |
| 22 | Corta fierro | 2 (provisorio) | PNT |

### Vehículo (por vehículo)

| # | Ítem | Peso (MANT) | Sectores |
| --- | --- | :-: | --- |
| 1 | Posee VTV al día | 3 | Todos |
| 2 | Posee póliza de seguro | 3 | Todos |
| 3 | Posee cédula verde | 3 | Todos |
| 4 | Las luces funcionan todas | 3 | Todos |
| 5 | Posee extintor vigente | 3 | Todos |
| 6 | Posee conos para la señalización | 3 | Todos |
| 7 | Posee sirena de retroceso | 2 | Todos |
| 8 | Los neumáticos están en buen estado | 2 | Todos |
| 9 | Los limpiaparabrisas funcionan adecuadamente | 3 | Todos |
| 10 | Posee cinturón de seguridad | 3 | Todos |
| 11 | Está ordenado y limpio | 2 | Todos |

Las herramientas propias de PNT no están en la hoja `puntaje`: llevan peso 2, provisorio.
