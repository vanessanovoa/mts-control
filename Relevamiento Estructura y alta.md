# MTS Control · Relevamiento de la estructura y el alta de empresas

Este documento recoge **qué datos hacen falta para dar de alta una empresa** y cómo se organiza la estructura (distribuidoras, sucursales y zonas), según lo decidido con el usuario. Complementa a `Relevamiento Grupo DESA.md` (punto 1 del orden propuesto), a `Relevamiento formulario.md` y a `Relevamiento inicial.md`. **No es un diseño técnico.**

> Repositorio público: aquí no se escriben datos de personas, correos, direcciones ni nombres de sucursales reales. Los ejemplos son inventados.

## 1. Quién da de alta

- El alta de una empresa la hace **el administrador de la consultora**. La empresa no se da de alta sola.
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
- **Orden de definición:** primero se define la **sucursal** y después **las zonas de esa sucursal**. Al dar de alta la empresa se indica en qué sucursales trabaja (y, por la sucursal, a qué distribuidora presta servicio) y luego sus zonas.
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
- **Claves:** persona por DNI y vehículo por dominio, siempre dentro de la empresa (sin mezclar datos entre empresas).

## 7. Usuarios y niveles de acceso

Cada empresa tiene sus **usuarios**, y cada usuario tiene un **nivel de acceso**. La lista de roles que se conoce hasta ahora es:

| Rol | Quién es | Qué ve o hace (propuesta, a confirmar) |
|---|---|---|
| Administrador de la consultora | Gestiona el sistema | Todo: altas de empresas, usuarios, nóminas, catálogos y correcciones |
| Inspector / consultor | Inspector de la consultora | Carga visitas de cualquier empresa; corrige las suyas hasta 1 semana |
| Revisor | Consulta | Ve datos y informes, sin cargar ni modificar |
| Empresa | Usuario de una contratista | Solo lo suyo, de todas sus distribuidoras; valida lo pendiente de su nómina |
| Grupo DESA | Usuario del cliente final | Ve todas las empresas, distribuidoras y zonas |

Qué puede hacer cada rol está **por definir** (ver puntos abiertos).

## 8. Puntos abiertos

- [ ] **Zonas de una sucursal:** confirmar si una sucursal pertenece a una sola zona (como en el archivo de DESA) o puede tener varias.
- [ ] **Validación de lo cargado en masa:** si lo que se importa por Excel queda validado o pendiente hasta que alguien lo confirme, y quién lo valida.
- [ ] **Permisos por rol:** qué ve y qué hace cada uno (en especial empresa, revisor y DESA), y cuántos usuarios puede tener cada empresa.
- [ ] **Alta de usuarios:** quién los crea y cómo reciben el acceso.
- [ ] **Destinatarios por sucursal:** si algún caso (como el de CyR hoy) necesita destinatario por sucursal además de por sector.
- [ ] **Baja de una empresa:** qué pasa con sus visitas y su nómina cuando se da de baja o se inactiva.
- [ ] **Código de empresa:** formato y quién lo asigna.
