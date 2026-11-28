# MTS Control · Relevamiento de la estructura y el alta de empresas

Este documento recoge **qué datos hacen falta para dar de alta una empresa** y cómo se organiza la estructura (distribuidoras, sucursales y zonas), según lo decidido con el usuario. Complementa a `Relevamiento Grupo DESA.md` (punto 1 del orden propuesto), a `Relevamiento formulario.md` y a `Relevamiento inicial.md`. **No es un diseño técnico.**

> Repositorio público: aquí no se escriben datos de personas, correos, direcciones ni nombres de sucursales reales. Los ejemplos son inventados.

## 1. Quién da de alta

- El alta de una empresa la hace **el administrador general**. La empresa no se da de alta sola.
- Agregar una empresa no debe requerir cambios de código.

## 2. Datos de la empresa

| Dato | Obligatorio | Para qué sirve |
|---|:---:|---|
| Razón social / nombre | Sí | Informe y selector del formulario |
| CUIT | Sí | Clave de la empresa; sale en el informe. **Una empresa tiene un solo CUIT** (y no se repite entre empresas) |
| Código de empresa | Sí | Forma el código de visita (`VC` + sector + `-` + código + `-` + número de 3 dígitos) |
| Logo | No | Encabezado del informe; si falta, se muestra el nombre en texto |
| Estado (activa / inactiva) | Sí | Una empresa inactiva no aparece para cargar visitas |
| Sectores que presta (MANT, PNT, PODA) | Sí | El consultor elige primero la empresa y después el sector; solo se ofrecen los de la empresa |

Por ahora **no se identifica al responsable de HyS** de la empresa.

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

Cada empresa tiene sus **usuarios**, y cada usuario tiene un **rol**. A partir de ahora, el administrador general se llama **administrador general**.

| Rol | Quién es | Qué ve o hace |
|---|---|---|
| Administrador general | Gestiona el sistema (consultora) | Todo: altas y bajas de empresas, usuarios de cualquier empresa, nóminas (incluida la importación), catálogos, validaciones de inspectores y correcciones |
| Administrador de empresa | Responsable de una contratista | Lo suyo, de todas sus distribuidoras; da de alta usuarios inspector y visor de su empresa; da de baja y reactiva personas, vehículos e inspectores |
| Inspector | Inspector de la consultora o de una empresa | Carga visitas; corrige las suyas hasta 1 semana. **No puede trabajar hasta que el administrador general lo valide** |
| Visor | Usuario de solo lectura | Ve datos e informes, sin cargar ni modificar nada |
| Grupo DESA | Usuario del cliente final | **Es un visor, pero de todas las empresas** (distribuidoras y zonas incluidas). Qué más puede ver o hacer se define después |

**Cómo se crean los usuarios:**
1. Al dar de alta la empresa, el **administrador general crea todos los usuarios iniciales**.
2. Después, **cada empresa puede dar de alta a sus inspectores y visores** (el administrador de empresa).
3. El administrador general **puede seguir dando de alta usuarios** para cualquier empresa.
4. **Inspectores:** quedan **por validar** y no pueden trabajar hasta que el administrador general los valida. Cada validación dispara el mail del punto 9.
5. **Visores:** los puede crear el administrador general o el administrador de la empresa (en su empresa). Solo ven datos.

**Primer ingreso:** el usuario debe **cambiar su clave** la primera vez que entra.

## 8. Bajas y reactivaciones

- **Baja de empresa:** la hace solo el administrador general. Al darla de baja se da de baja **todo lo referido a esa empresa**: personal, vehículos e inspectores.
- Una baja significa que **no se ve más en el sistema**, salvo para el administrador general. **La historia queda guardada** y el administrador general puede **volver a activar** la empresa.
- **Personas, vehículos e inspectores:** cada empresa puede darlos de baja y volver a activarlos. **Reactivar un inspector exige una nueva validación del administrador general.**

## 9. Mails de confirmación

- **Al dar de alta una empresa:** se envía un mail que detalla **todos los datos tal como se cargaron** (empresa, CUIT, código, sectores, sucursales y zonas, destinatarios, usuarios iniciales) y la **fecha de confirmación**.
- **Cada vez que el administrador general valida un inspector:** se envía un mail confirmando que **ya puede empezar a trabajar**.
- A quién se envía cada uno y el texto exacto quedan por definir.

## 10. Registro de cambios (quién y cuándo)

**Todos estos cambios se guardan con la fecha en que se hicieron y quién los hizo**: altas, bajas, reactivaciones, validaciones, importaciones, cambios de datos de la empresa y de los destinatarios, y creación de usuarios.

## 11. Hacia dónde va (contexto)

En el futuro, el personal y los vehículos se van a **controlar como en el proyecto Sicop-cumplimiento**, y la idea es **unificar** ambos sistemas. Por ahora es solo el contexto de hacia dónde se va: no cambia lo relevado aquí, pero conviene que el modelo de personas y vehículos pueda crecer en ese sentido.

## 12. Puntos abiertos

- [ ] **Qué más ve o hace Grupo DESA** (es un visor de todas las empresas; el resto se define después).
- [ ] **Permisos finos por rol** y cuántos usuarios puede tener cada empresa.
- [ ] **Recuperación de clave** y cómo recibe el usuario su acceso inicial.
- [ ] **Mails de confirmación:** destinatarios y texto de cada uno.
- [ ] **Destinatarios por sucursal:** si algún caso (como el de CyR hoy) necesita destinatario por sucursal además de por sector.
- [ ] **Baja de empresa con visitas ya enviadas:** si sus informes siguen disponibles para DESA o solo para el administrador general.
- [ ] **Código de empresa:** formato y quién lo asigna.
- [ ] **Unificación con Sicop-cumplimiento:** qué datos de personas y vehículos se van a controlar y cómo se vinculan (ver después).
