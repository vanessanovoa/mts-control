# MTS Control · Relevamiento del servicio para el Grupo DESA

Este documento recoge lo que suma el servicio de inspecciones del **Grupo DESA** al sistema, a partir del archivo de relevamiento del grupo (hojas Relevamiento, Zonas, Matriz de inspección, Requisitos legales, Evaluación, Ranking y Resumen) y de lo decidido con el usuario. Complementa a `Relevamiento inicial.md` y a `Relevamiento formulario.md`. **No es un diseño técnico**: describe qué tiene que hacer el sistema y qué falta definir. Se incorpora **parte por parte**.

> El archivo de origen está en `source/templates/` (no se sube al repositorio). Aquí no se copian nombres de sucursales, direcciones ni datos de contacto.

## 1. Para qué sirve

El sistema sirve para **informar al Grupo DESA el estado de sus contratistas**. Lo que en este proyecto se llama **empresa** es la contratista. Todavía no se sabe si estarán todas las contratistas del grupo.

## 2. Estructura

- **Grupo DESA** → **distribuidoras** (4) → **zonas** → **sucursales** (75 en la hoja de relevamiento; 13 zonas).
- Una **zona puede tener más de una distribuidora**; la facturación sigue siendo por sucursal.
- Una **empresa puede trabajar para más de una distribuidora**. Se carga **una sola vez**: sus datos (nómina, vehículos, logo, mails, código) son únicos y no se duplican por distribuidora.
- **Toda esta clasificación se carga al dar de alta la empresa:** a qué distribuidoras presta servicio y en qué zonas y sucursales.
- Cada visita queda asociada a una sucursal y, por eso, a una distribuidora.

## 3. Quién ve qué

| Quién | Qué ve |
|---|---|
| Grupo DESA y consultora | Todo: todas las empresas, distribuidoras y zonas. |
| Una empresa | **Solo lo suyo**, de **todas** las distribuidoras a las que está asociada (si tiene dos, ve los datos de las dos, pero únicamente de su empresa). |

**Decidido:** el acceso de DESA es único para todo el grupo. DESA controla a las 4 distribuidoras (EDEN, EDEA, EDELAP y EDES) y su dashboard se filtra por ellas. Es un visor que ve todo, como el visor de la consultora, y por ahora no modifica nada.

## 4. Matriz de inspección

- **Se define por empresa** (qué se verifica a cada una). Todavía no está definida.
- El archivo propone 9 bloques (A a I): personal y documentación, planificación, trabajos sin tensión, con tensión, proximidad, señalización y vía pública, EPP, altura y equipos, emergencias. Es una referencia, no una decisión.
- **Catálogo único de ítems:** cada ítem lleva bloque, peso, criticidad y base legal. La matriz de una empresa es una selección de ese catálogo.

## 5. Criticidad

- **Criticidad y peso son atributos distintos.** El peso (Alto 3, Moderado 2, Bajo 1) sirve para el puntaje; la criticidad (Crítico, Mayor, Menor) clasifica el desvío. En la matriz de MANT casi todos los ítems pesan 3: si peso fuera criticidad, casi cualquier «No» sería crítico.
- Solo algunos ítems son críticos. El archivo propone que un ítem crítico incumplido ponga el semáforo en **rojo** sin importar el puntaje.
- **El criterio para decidir qué ítem es crítico todavía no está definido.**
- Escala de referencia del archivo: **Crítico** = riesgo grave e inminente (alerta inmediata a DESA; se detiene la tarea si el contrato lo prevé); **Mayor** = incumplimiento sin riesgo inmediato (corrección en 48 horas); **Menor** = falencia de forma u orden (corrección en 7 días).

## 6. Desvíos y alertas (versión inicial)

- Cada «No» (y «Mal» en EPP y herramientas) de un ítem con criticidad genera un **desvío** con su criticidad y plazo.
- La **alerta a DESA queda registrada con su criticidad**, fecha y hora, destinatarios y quién la emitió. Detener la tarea es una obligación contractual: el sistema solo la registra.
- **Seguimiento:** por ahora se toma así, sin más detalle. Se propone verificar los desvíos abiertos en la próxima visita a la empresa. Queda por definir si la empresa informa la corrección y quién la valida.
- En el informe, el recuadro de hallazgos mostrará la criticidad y el plazo.

## 7. Ranking e índice de contratistas (provisorio)

- El dashboard muestra un **ranking y un índice por contratista**. Por ahora se usa la ponderación del archivo: **inspecciones de campo 50 %, obrador 20 %, siniestralidad 30 %**, con un mínimo de 4 visitas para entrar al ranking y semáforo 90 % / 75 %.
- **Provisorio:** el cálculo se tiene que definir bien más adelante. Puntos que quedan abiertos: promediar porcentajes por visita (como hace el archivo) o sumar puntos (como en el resto del sistema), cómo se calcula el índice mientras no existan obrador y siniestralidad (propuesta: mostrarlo «parcial») y cómo comparar empresas con matrices distintas.

## 8. Planificación de visitas

- Cada inspector tiene visitas programadas (empresa, sucursal, fecha) y el sistema muestra el **avance contra el objetivo**.
- Referencia del archivo: **2 inspecciones por día y 10 por semana por inspector** (aprox. 2 horas por inspección más traslados). Zona **núcleo**: a 80 km o menos de la base del inspector; **gira**: a más de 80 km, en viajes de 2 o 3 días, cada 15 días o una vez al mes.
- Una visita programada pasa a realizada al enviar el formulario. Hace falta un estado «no realizada» con motivo.
- Por definir: quién arma el plan, y si se programa por empresa o por sucursal.

## 9. Visita de obrador y siniestralidad

- La inspección del obrador (documentación y depósito de la contratista) y la **siniestralidad** se cargan como **una visita de campo al obrador**: un tipo de visita nuevo junto a MANT, PNT y PODA, con su propia lista de ítems y su propio código.
- La siniestralidad (accidentes de los últimos 12 meses) es **dato estadístico, sin información médica**.
- Esta visita completa el índice del punto 7.

## 10. Base legal

- El sistema tiene que tener **cargada y actualizada la base legal**: norma y artículo, qué exige, a quién obliga, si el servicio lo cubre (en campo, documental o fuera de alcance, con el motivo) y cómo se verifica.
- Cada ítem de la matriz cita su base legal, y se ve qué requisitos tienen ítem que los cubra.
- **Recordatorios:** cuando una norma se actualiza, el sistema le avisa a todos (inspectores y empresas) y registra que lo leyeron. Alguien tiene que mantener el catálogo (pendiente: quién, y consulta con asesor legal para las normas que el archivo marca a confirmar).

## 11. Orden propuesto

1. Estructura y alta de empresa (distribuidoras, zonas, sucursales, empresa vinculada a varias).
2. Catálogo de ítems con peso, criticidad y base legal, y matriz por empresa.
3. Desvíos y alertas con criticidad.
4. Dashboard: ranking e índice (primero solo con campo).
5. Planificación de visitas.
6. Visita de obrador y siniestralidad.
7. Base legal con recordatorios.

## 12. Puntos abiertos

- [ ] Criterio para definir qué ítem es crítico.
- [ ] Seguimiento de desvíos: quién informa la corrección, quién la valida y cómo se avisa el vencimiento.
- [ ] Cálculo definitivo del ranking e índice (promedio o suma; índice parcial; comparación entre matrices).
- [ ] Matriz de inspección de cada empresa.
- [ ] Planificación: quién arma el plan y a qué nivel se programa.
- [ ] Lista de ítems de la visita de obrador, con peso y criticidad.
- [ ] Base legal: responsable del catálogo, vigencia de las normas pendientes y forma de los recordatorios.
- [ ] Si participan todas las contratistas del grupo.
- [ ] Cruce con el sistema externo de habilitaciones del personal que menciona el archivo: si aplica y cómo.
