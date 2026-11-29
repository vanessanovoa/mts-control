# MTS Control · Relevamiento de la estructura y el alta de empresas

Este documento recoge **qué datos hacen falta para dar de alta una empresa** y cómo se organiza la estructura (distribuidoras, sucursales y zonas), según lo decidido con el usuario. Complementa a `Relevamiento Grupo DESA.md` (punto 1 del orden propuesto), a `Relevamiento formulario.md` y a `Relevamiento inicial.md`. **No es un diseño técnico.**

> Repositorio público: aquí no se escriben datos de personas, correos, direcciones ni nombres de sucursales reales. Los ejemplos son inventados.

## 1. Quién da de alta

- El alta de una empresa la hace **el administrador general**. La empresa no se da de alta sola.
- Agregar una empresa no debe requerir cambios de código.
- **Origen del alta:** una empresa se da de alta **cuando el Grupo DESA la solicita**. En ese momento la consultora **pide a la empresa los datos necesarios para el alta**: los del punto 2 (razón social, CUIT, logo si lo tiene, sectores), las sucursales y zonas donde trabaja, los destinatarios del mail por sector y, si los tiene, la nómina de personal y vehículos. El código de empresa y la modalidad los define la consultora al cargarla.

## 2. Datos de la empresa

| Dato | Obligatorio | Para qué sirve |
|---|:---:|---|
| Razón social / nombre | Sí | Informe y selector del formulario |
| CUIT | Sí | Clave de la empresa; sale en el informe. **Una empresa tiene un solo CUIT** (y no se repite entre empresas) |
| Código de empresa | Sí | Forma el código de visita (`VC` + sector + `-` + código + `-` + número de 3 dígitos). **Se elige al dar de alta** y el sistema solo verifica que **no se repita** |
| Logo | No | Encabezado del informe; si falta, se muestra el nombre en texto |
| Estado (activa / inactiva) | Sí | Una empresa inactiva no aparece para cargar visitas |
| Sectores que presta (MANT, PNT, PODA) | Sí | El consultor elige primero la empresa y después el sector; solo se ofrecen los de la empresa |

Por ahora **no se identifica al responsable de HyS** de la empresa.

### 2.1 Modalidad de la empresa (dato obligatorio del alta)

**Inicialmente la consultora es la única que hace las visitas.** Las empresas que se van cargando **no ingresan al sistema**: contratan el servicio y reciben los informes por mail. Por eso, al dar de alta una empresa hay que indicar su **modalidad**:

| Modalidad | Qué significa |
|---|---|
| **Consultora** *(la que rige al comienzo)* | La consultora hace las visitas y administra todo lo de la empresa (nómina, destinatarios, validaciones). **La empresa no tiene usuarios ni ingreso al sistema.** Recibe los informes por mail. |
| **Licencia** *(para las empresas que contratan el sistema)* | La empresa tiene sus propios usuarios (administrador de empresa, inspectores y visores) y trabaja como se describe en los puntos 7 y 8. |

- La modalidad se puede **cambiar después** de dar de alta la empresa (queda registrada con fecha y autor).
- En una empresa de modalidad **«Consultora»** no existen los roles de empresa: solo operan el administrador general y los inspectores de la consultora, y quien ve los datos de la empresa es la consultora y Grupo DESA.
- Una empresa que no tiene usuarios se identifica por sus datos y sus destinatarios de mail, no por un usuario.
- **Mail de alta:** si la empresa no tiene usuarios, el mail de confirmación del alta se envía **a los mails de destinatarios que se cargaron** para esa empresa.
- **Nómina:** en esta modalidad **las empresas pueden entregarle la nómina a la consultora** (por ejemplo, en la planilla de Excel definida) y **la carga el administrador general** por importación, con lo que queda validada.

## 3. Estructura: distribuidoras, sucursales y zonas

- Grupo DESA → distribuidoras → sucursales → zonas (ver `Relevamiento Grupo DESA.md`, punto 2).
- **Orden de definición:** primero se define la **sucursal** y después **las zonas de esa sucursal**. **Una sucursal puede tener más de una zona.** Al dar de alta la empresa se indica en qué sucursales trabaja (y, por la sucursal, a qué distribuidora presta servicio) y luego sus zonas.
- Una empresa se carga **una sola vez** y puede estar asociada a varias distribuidoras. Sus datos no se duplican.
- Cada visita queda asociada a una sucursal.
- Cada sucursal puede llevar, según el archivo de DESA: distribuidora, zona, cobertura (núcleo o gira), distancia desde la base del inspector, prioridad (alta, media, baja), si hace inspecciones hoy (sí, parcial, no, a confirmar) y referente de HyS (este último, a definir).

## 4. Destinatarios del mail (por sector)

- Se cargan **por empresa y por sector**: los informes de PNT pueden ir a una persona, los de MANT a otra, y así. Al cargar un destinatario se **elige el sector**.
- Cada destinatario lleva **nombre de la persona y correo**.
- De 1 a 4 personas por sector, con copia fija a la consultora.
- Los correos y nombres son datos de la base de datos del sistema, nunca de este repositorio.
- **No hay destinatarios por sucursal:** los destinatarios se ponen en la lista de mails de la empresa, por sector. Si un caso (como el de CyR hoy) necesita un contacto de sucursal, se agrega como un destinatario más de la lista.
- A quién se avisa un bloqueo sigue abierto (ver «Puntos abiertos» de `Relevamiento formulario.md`).

## 5. Configuración por empresa

- Métodos MTS que usa (del catálogo de 10; se pueden crear nuevos).
- Matriz de herramientas y de vehículos.
- Matriz de inspección de DESA (todavía no definida).

## 6. Nómina de personal y vehículos

- **No es obligatorio** tener la nómina de personal ni de vehículos al dar de alta la empresa. Se pueden ir cargando con las visitas (al vuelo), y **siempre deben validarse**.
- **Carga individual:** una persona o un vehículo por vez.
- **Carga masiva por Excel:** el sistema ofrece **una planilla definida para descargar**, con el formato exacto; la empresa (o el administrador) la completa y la **sube** para cargar toda la nómina junta. Lo mismo para vehículos.
  - Personal: apellido y nombre, DNI y cargo (oficial, ayudante o chofer).
  - Vehículos: dominio, marca, modelo y tipo.
  - Antes de confirmar, el sistema muestra una vista previa y señala por fila los errores (datos faltantes, DNI o dominio repetidos, cargo o tipo no válido).
  - **La importación la hace el administrador general y lo importado queda ya validado.** Lo que se agrega al vuelo en una visita sigue quedando pendiente de validar.
- **Claves:** persona por DNI y vehículo por dominio, siempre dentro de la empresa (sin mezclar datos entre empresas).

## 7. Usuarios y niveles de acceso

Cada empresa con modalidad **Licencia** tiene sus **usuarios**, y cada usuario tiene un **rol**. Las empresas de modalidad «Consultora» (2.1) no tienen usuarios: todo lo carga la consultora. El **inspector de la consultora** no pertenece a ninguna empresa y puede cargar visitas para cualquiera; el **inspector de empresa** pertenece a una sola y **solo inspecciona a su propia empresa**. El administrador de la consultora se llama **administrador general**.

| Rol | Quién es | Qué ve o hace |
|---|---|---|
| Administrador general | Gestiona el sistema (consultora). Por ahora **2 personas** | **Todo:** da de alta usuarios de cualquier tipo y hace el **ABM de empresas, personas, vehículos e inspectores**; además importa nóminas, valida inspectores, administra catálogos y corrige visitas |
| Administrador de empresa | Responsable de una contratista (solo en Licencia) | Lo suyo, de todas sus distribuidoras; da de alta inspectores y visores de su empresa; da de baja y reactiva personas, vehículos, inspectores y visores. **No hace visitas**, pero puede **modificar una visita dentro de los 7 días de creada** (queda registrado) |
| Inspector de la consultora | Inspector de la consultora | Ve **todas las empresas** y **solo modifica sus propios trabajos**. **No puede trabajar hasta que el administrador general lo valide** |
| Inspector de empresa | Inspector de una contratista (solo en Licencia) | **Solo inspecciona a su propia empresa**; ve lo que hizo y lo de su empresa; corrige las suyas hasta 7 días. **No puede trabajar hasta que el administrador general lo valide** |
| Visor de la consultora | Usuario de solo lectura de la consultora | **Ve todo y no puede hacer nada** |
| Visor de empresa | Usuario de solo lectura de una contratista (solo en Licencia) | Ve datos e informes **solo de su empresa**, sin cargar ni modificar nada |
| Grupo DESA | Usuario del cliente final | **Es un visor que ve todo** (como el visor de la consultora): todas las empresas, y su dashboard se filtra por las **4 distribuidoras** del grupo (EDEN, EDEA, EDELAP y EDES). Por ahora no modifica nada |

**Un usuario en dos empresas:** un inspector puede trabajar en dos empresas, pero **se trata como uno distinto en cada empresa**: para que entre en las dos hacen falta **dos usuarios, uno por cada empresa**. Se toma igual para los demás roles de empresa.

**Roles del sistema anterior** (administrador, auditor o inspector y revisor): se **descartan**; los roles vigentes son los de esta tabla.

**Cómo se crean los usuarios:**
1. Al dar de alta la empresa, el **administrador general crea todos los usuarios iniciales**.
2. Después, **cada empresa puede dar de alta a sus inspectores y visores** (el administrador de empresa).
3. El administrador general **puede seguir dando de alta usuarios** para cualquier empresa.
4. **Inspectores:** quedan **por validar** y no pueden trabajar hasta que el administrador general los valida. Cada validación dispara el mail del punto 9.
5. **Visores:** los puede crear el administrador general (de la consultora o de cualquier empresa) o el administrador de la empresa (en su empresa). Solo ven datos.

**Cantidad de administradores generales:** por ahora 2 personas.

**Cantidad de usuarios por empresa (por ahora):** **1 administrador, 2 visores y 2 inspectores**. Si una empresa necesita más, **debe pedir autorización** (se asume que al administrador general; a confirmar).

**Primer ingreso:** el usuario debe **cambiar su clave** la primera vez que entra.

**Recuperar la clave:**
1. La pantalla de ingreso tiene la opción **«Recuperar clave»**.
2. Al usarla, **se envía un mail al administrador general**.
3. Cuando el administrador general **actualiza la clave**, el sistema **responde un mail al usuario avisándole que ya puede entrar**.
4. La clave que fija el administrador general es **provisoria**: al entrar por primera vez, el usuario debe cambiarla (igual que en el primer ingreso).

### 7.1 Tabla de permisos (versión con las respuestas del usuario)

Esta tabla rige para empresas con modalidad **Licencia**. En las de modalidad «Consultora» solo cuentan las columnas de administrador general, visor de la consultora y Grupo DESA, y el inspector de la consultora. La columna de la derecha vale para el visor de la consultora y para Grupo DESA (ven todo, sin hacer nada). Referencias: **✔** puede hacerlo · **V** solo lo ve · **—** no lo ve ni lo hace. «Su empresa» significa que solo ve lo de la empresa a la que pertenece.

| Qué | Admin. general | Admin. de empresa | Inspector | Visor de empresa | Visor de la consultora y Grupo DESA |
|---|:---:|:---:|:---:|:---:|:---:|
| **Empresas** | | | | | |
| Dar de alta una empresa | ✔ | — | — | — | — |
| Editar datos de la empresa (nombre, logo, sectores, sucursales y zonas) | ✔ | V | — | V | V |
| Cargar o cambiar destinatarios del mail | ✔ | ✔ (su empresa) | — | — | V |
| Configurar métodos, herramientas y vehículos de la empresa | ✔ | V | — | — | V |
| Dar de baja o reactivar una empresa | ✔ | — | — | — | — |
| Ver empresas dadas de baja | ✔ | — | — | — | — |
| **Usuarios** | | | | | |
| Crear administradores de empresa | ✔ | — | — | — | — |
| Crear inspectores | ✔ (cualquier empresa) | ✔ (su empresa; quedan por validar) | — | — | — |
| Crear visores | ✔ (cualquier empresa) | ✔ (su empresa) | — | — | — |
| Validar un inspector | ✔ | — | — | — | — |
| Dar de baja o reactivar inspectores y visores | ✔ | ✔ (su empresa; reactivar un inspector exige nueva validación) | — | — | — |
| Atender una recuperación de clave | ✔ | — | — | — | — |
| **Personal y vehículos** | | | | | |
| Ver la nómina | ✔ | V (su empresa) | V (su empresa) | V (su empresa) | V |
| Cargar una persona o un vehículo (uno por uno) | ✔ | ✔ | ✔ (al vuelo, en la visita; queda pendiente) | — | — |
| Importar la nómina por Excel (queda validada) | ✔ | — | — | — | — |
| Validar lo pendiente de la nómina (personas y vehículos) | ✔ | ✔ (su empresa) | — | — | — |
| Dar de baja o reactivar personas y vehículos | ✔ | ✔ (su empresa) | — | — | — |
| **Visitas e informes** | | | | | |
| Cargar una visita (solo si está validado) | ✔ | — | ✔ | — | — |
| Corregir una visita (hasta 7 días de creada; queda registrado) | ✔ | ✔ (su empresa) | ✔ (las propias) | — | — |
| Ver visitas e informes en PDF | ✔ (todas) | V (su empresa) | V (las que hizo y las de su empresa) | V (su empresa) | V (todas, también de empresas dadas de baja) |
| Ver dashboard y ranking | ✔ | V (su empresa) | — | V (su empresa) | V (todas) |
| **Registro** | | | | | |
| Ver el registro de cambios (quién y cuándo) | ✔ | — | — | — | — |


## 8. Bajas y reactivaciones

- **Baja de empresa:** la hace solo el administrador general. Al darla de baja se da de baja **todo lo referido a esa empresa**: personal, vehículos e inspectores.
- Una baja significa que **no se ve más en el sistema**, salvo para el administrador general. **Excepción:** los **informes de una empresa dada de baja siguen disponibles para el Grupo DESA**. **La historia queda guardada** y el administrador general puede **volver a activar** la empresa.
- **Personas, vehículos e inspectores:** cada empresa puede darlos de baja y volver a activarlos. **Reactivar un inspector exige una nueva validación del administrador general.**

## 9. Mails de confirmación

- **Al dar de alta una empresa:** se envía **al administrador de la empresa** un mail que detalla **todos los datos tal como se cargaron** (empresa, CUIT, código, sectores, sucursales y zonas, destinatarios, usuarios iniciales) y la **fecha de confirmación**.
- **Cada vez que el administrador general valida un inspector:** se envía un mail confirmando que **ya puede empezar a trabajar**.
- **Los textos de abajo se toman así por ahora** y se pueden ajustar más adelante. **El mail de validación de un inspector va al inspector, con copia al administrador de la empresa.**
- **Recuperación de clave:** el sistema también envía un mail (al administrador general al pedirla y al usuario cuando se actualiza); ver el punto 7.

### 9.1 Textos de los mails (tono formal; se toman así por ahora)

Los campos entre `<<` y `>>` los completa el sistema. Los mails son de ejemplo, sin datos reales.

**Alta de la empresa** (a los destinatarios cargados, o al administrador de la empresa si la tiene)
> **Asunto:** Alta de <<empresa>> en MTS Control
>
> Estimados:
>
> Se confirma el alta de <<empresa>> en MTS Control, con los siguientes datos:
> - CUIT: <<cuit>> · Código: <<codigo>> · Modalidad: <<modalidad>>
> - Sectores: <<sectores>>
> - Sucursales y zonas: <<sucursales_zonas>>
> - Destinatarios de los informes: <<destinatarios_por_sector>>
>
> Fecha de confirmación: <<fecha>>. Si algún dato no es correcto, le solicitamos responder este mail.

**Inspector validado** (al inspector, con copia al administrador de la empresa)
> **Asunto:** Ya puede comenzar a trabajar en MTS Control
>
> Estimado/a <<nombre>>:
>
> Se informa que el administrador general validó su usuario de <<empresa>>. Ya puede ingresar al sistema y cargar visitas. Fecha de validación: <<fecha>>.

**Pedido de recuperación de clave** (al administrador general)
> **Asunto:** Pedido de recuperación de clave
>
> Se informa que <<nombre>> (<<empresa>>) solicitó recuperar su clave el <<fecha>>. Le solicitamos actualizarla desde el sistema para que pueda volver a ingresar.

**Clave actualizada** (al usuario)
> **Asunto:** Ya puede ingresar a MTS Control
>
> Estimado/a <<nombre>>:
>
> Se actualizó su clave. Al ingresar, el sistema le solicitará que la cambie por una nueva.

## 10. Registro de cambios (quién y cuándo)

**Todos estos cambios se guardan con la fecha en que se hicieron y quién los hizo**: altas, bajas, reactivaciones, validaciones, importaciones, cambios de datos de la empresa y de los destinatarios, y creación de usuarios.

## 11. Hacia dónde va (contexto)

En el futuro, el personal y los vehículos se van a **controlar como en el proyecto Sicop-cumplimiento**, y la idea es **unificar** ambos sistemas. Por ahora es solo el contexto de hacia dónde se va: no cambia lo relevado aquí, pero conviene que el modelo de personas y vehículos pueda crecer en ese sentido.

## 12. Puntos abiertos

- [ ] **Qué más puede hacer Grupo DESA** más adelante (por ahora ve todo y no modifica nada).
- [ ] **Unificación con Sicop-cumplimiento:** qué datos de personas y vehículos se van a controlar y cómo se vinculan (ver después).
