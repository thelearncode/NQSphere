# base-safe-care — Care > SAFE care (la parrilla de "¿está todo en orden con cada niño?")

Creado: 16/12/2026. Hilo "Care – SAFE care". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga. De momento **no se construye nada**: Irene avisará cuando los documentos que alimentan la pantalla estén terminados. Este documento recoge qué hacía Safe Control en `riskcare`, qué hay ya en NQSphere, qué falta, dónde Claude cree que `riskcare` no era lo mejor y las preguntas para Irene.

Lo leído (solo lectura): en `riskcare`, `lib/safe-outing/grid-rules.ts`, `grid.ts`, `core.ts`, `components/safe-outing/*`, `app/dashboard/{educator,coordinator,admin}/safe-outing/*` y `lib/menus/definition.ts`; en NQSphere, `base-care.md`, `base-ninos-padres.md`, `base-medical-condition.md`, `base-individual-support.md`, `base-court-order.md`, `base-parent-requirements.md`, `base-risk-assessments.md`, `base-listas.md`, `base-usuarios-autorizaciones.md` y el código de `lib/care-plans`, `lib/children`, `lib/menu`, `lib/todo`, `lib/calendar`.

## Decidido (Irene, 16/12/2026, en el chat)
1. **Los niños van en columnas y es una cuadrícula, no una lista** (no usa `components/list/data-list.tsx`): hace falta ver **de un vistazo lo que no está hecho**. Es una excepción de `base-listas.md`, que ya dice que solo quedan fuera las cuadrículas (anotado también allí).
2. **Escala**: una educadora tiene normalmente **10 niños, no más**. Por eso las columnas son viables y no hace falta pensar en cientos de niños.
3. **La coordinadora ve la cuadrícula de UNA educadora en concreto (elegida)**, no de todas a la vez.
4. **La coordinadora entra desde la ficha de la educadora.** En esa ficha hacen falta los enlaces a sus Medical Conditions, Support Plans, Parent Requirements, Court Order, Risk Assessments y SAFE care.
5. **En la ficha van todos los botones ya**, construidos o no, para ver el diseño y corregirlo: todo Care (también Medication, Daily Routine y Weekly Menu), SAFE care y **todo el menú Safety**. **Construido** el 16/12/2026 (ver `base-the-team.md`).
6. **Desde el menú, la coordinadora ve a todas sus educadoras**; desde la ficha, solo a esa. **Pendiente** para SAFE care: su cuadrícula es de una educadora (punto 3), así que al entrar por el menú habrá que elegir una (**Opción**: lista corta de educadoras con cuántas celdas rojas tiene cada una).

Todo lo demás de este documento sigue en **Opción** o **Pendiente** (el resto de roles, el amarillo, las fases, los RA…).

## Sobre el boceto de la cuadrícula (23/12/2026)

Boceto: http://localhost:4317/nqsphere-ra.html#careready (en el boceto se llama **CareReady**). Donde choque con lo de más abajo, vale esto.

**Decidido** (Irene, 23/12/2026):
- Se **organiza en excursiones, otros risk assessments y care documents**.
- **Sin morado** ("lo morado me confunde"): si ya está todo, **en verde**.
- Los bloques **se pueden plegar** y **salen desplegados** al entrar (puede haber muchas excursiones).
- **Your home and transport enseña cada RA** que tiene, sin agruparlos.
- Al pulsar, **se abre una ventana a la derecha** con el detalle y se puede **enviar el aviso**.

**Opción** (Claude):
- Cuatro colores, con los mismos nombres que Readiness: Valid, Expiring, In progress y Gap; gris = no hace falta. Si un padre dice que no, sale en rojo con la palabra "Declined". (Sustituye a los siete colores del punto 3.)
- ~~Un RA de casa que los padres **no** firman es una sola barra a lo ancho de todos los niños.~~ Sustituido el mismo día (segunda ronda, abajo).
- Un bloque plegado sigue enseñando el peor color de cada niño: plegar no esconde problemas.

**Pendiente**:
- El **nombre**: CareReady (propuesta de Claude; Irene lo ha usado al hablar, sin decir que sea el nombre) o SAFE care (así lo llamó en la segunda ronda).

**Segunda ronda** (Irene, 23/12/2026):
- **Decidido**: **sin los círculos de los niños** en la cabecera.
- **Decidido**: **cada niño tiene su propio cuadro en todas las filas** ("aunque todos hayan firmado que cada uno tenga su cuadro"), también en los RA de casa.
- **Opción** (Claude): el cuadro dice el estado corto ("Signed", "Due in 12 days", "To sign"…) y la fecha o el motivo van debajo del nombre de la fila y en la ventana de la derecha. En los RA de casa que los padres no firman, "Signed" son las firmas de la educadora y la coordinadora.

**Tercera ronda** (Irene, 23/12/2026): leyenda de colores y orden rojas, renewal soon, in progress y verdes (`base-risk-assessments.md`).
- **Opción** (Claude): en la cuadrícula, las filas de cada bloque van en ese orden (manda el peor color de la fila), y los filtros dicen Action needed, Renewal soon, In progress, All good y Not needed. "Renewing" pasa de naranja a azul: ya hay alguien haciéndolo.

---

## 1. Qué hacía Safe Control en `riskcare` (resumen)

**Para qué**: ver de un vistazo, sin abrir nada, que cada niño tiene todo lo que necesita. Pantalla de la educadora (la carpeta sigue llamándose `safe-outing` porque antes solo comprobaba las firmas de una excursión).

**La parrilla**: niños en columnas, filas en tres grupos, una celda de color por niño y fila.
- **Mandatory**: los Risk Assessments (RA) obligatorios del servicio (más Animals si tiene animales). Si la educadora aún no tiene el RA aprobado, la fila sale igualmente, toda en rojo ("not created yet" / "not approved yet").
- **Excursions**: sus excursiones aprobadas.
- **Others**: **cuatro líneas fijas, siempre visibles y en este orden** (Irene, 23/11/2026): Medical condition plan, Individual support plan, Parent requirement, Court order / parenting plan; después, el resto de RA por nombre.
- Solo salen RA **aprobados** (un borrador o uno caducado no es algo en lo que apoyarse). Los RA de un solo niño salen como fila propia con su nombre debajo.

**Colores** (Irene, 09/10/2026 y 23/11/2026):

| Color | Significa |
|---|---|
| Morado | Un padre rechazó el RA |
| Verde | Aprobado y firmado por todos los padres que lo reciben |
| Naranja | Enviado, esperando firma |
| Azul | Borrador / aún sin enviar a algún padre / el niño no tiene padre vinculado |
| Amarillo | El niño no está asignado a ese RA |
| Rojo | Falta algo obligatorio: el RA es obligatorio y el niño no está (o no está aprobado); o el niño **tiene la marca** del documento y **no existe**. |
| Blanco | No lo necesita |

Prioridad cuando hay varios padres: rechazado, luego sin enviar, luego esperando, luego firmado. Cuando un niño tiene **varios planes** de un tipo (dos condiciones médicas), la celda enseña **el peor estado** (borrador, luego esperando firmas, luego activo) y el texto lista todos.

**Las cuatro líneas fijas** (la regla que Irene quería):
- Existe el documento → color de su estado (azul borrador, naranja esperando firmas, verde activo).
- No existe pero el niño tiene la **marca** → **rojo**.
- No existe y no tiene la marca → **blanco**.
- (Solo en `riskcare`: si no hay plan pero hay un RA antiguo aprobado de ese tipo, cuenta ese RA. En NQSphere no hace falta: ver 4.9.)

**Interacción**: filtros (niños, tipo, un RA), grupos que se pliegan, y al **pulsar una celda** una ventana con el color, el motivo, grupo, tipo, fecha y el botón "Open Risk Assessment" (en las líneas fijas **no había enlace** porque no son un RA: en NQSphere sí lo queremos, ver 4.7). La leyenda de colores estaba escondida en la (i) de la cabecera.

**Por rol**: la educadora ve **su** parrilla. Coordinadora y admin ven la **de una educadora elegida en la barra lateral**, solo lectura (tres páginas casi iguales). La educadora además creaba los RA desde ese menú (se llamaba "Risk Assessment"): en NQSphere eso va en Safety > Risk Assessments.

**Piezas imprescindibles** (lo que tiene que existir para que la pantalla tenga sentido):
1. Las **marcas del niño** ("necesita"): en NQSphere, `child_needs`.
2. El **estado de cada documento del niño** (borrador / esperando firmas / firmado / renovación) y su enlace.
3. Los **RA aprobados** con, por niño, **qué hicieron los padres** (sin enviar / enviado / firmado / rechazado).
4. Qué RA son **obligatorios** (y que falte uno se vea).
5. **Quién ve qué niños** (educadora: los suyos; coordinadora y admin: los de su ámbito).
6. Las **reglas de color puras** (un módulo sin React ni base de datos, que se prueba solo): es lo único que merece copiarse casi tal cual.

No hay que traer: `core.ts`, `safe-outing-client.tsx` y `actions.ts`. Son la comprobación antigua "excursión + niños que van hoy" y **ya no se usa** (la página solo usa `grid.ts` y `safe-outing-grid.tsx`).

---

## 2. Qué hay ya en NQSphere y qué falta (revisado el 16/12/2026)

| Pieza | Estado hoy |
|---|---|
| **Marcas del niño** | **Hecho.** Tabla `child_needs` (una fila abierta por niño y documento; al desmarcar se cierra con motivo), claves `medical_condition`, `individual_support`, `parent_requirements`, `court_order` (`lib/children/types.ts`, `NEEDS`; lectura `needsOf`). Ya hay `childrenNeedingPlan` que da "el niño lo necesita y no lo tiene". Ojo: la clave de la marca es `parent_requirements` (plural) y la del tipo de plan será `parent_requirement`. |
| **Medical Conditions** | **Construido** (`/care/medical-conditions`, kind `medical_condition`). Código de lista/hoja/firmas en `components/care-plans`. Hay cambios sin commitear de otro hilo. |
| **Support Plans** (Individual support) | **Construido** (`/care/support-plans`, kind `support`). Mismos comentarios. |
| **Parent Requirements** | **Sin construir.** Solo hay boceto y `base-parent-requirements.md`; en `lib/care-plans/kinds.ts` falta su línea; en el menú la entrada existe y abre "not built yet"; el botón del niño no tiene `href`. |
| **Court Order** | **Sin construir** (igual que el anterior). |
| **Risk Assessments** | **Sin construir.** Irene dijo el 03/12/2026 "lo que tenemos para RA no va a continuar". Solo hay bocetos y `base-risk-assessments.md` (estados Draft, With coordinator, Active, Renewal due, Expired…). La entrada Safety > Risk Assessments abre "not built yet". Faltan: el modelo de datos, la lista de RA aprobados, "obligatorio", los **authority forms por padre y niño** (enviado / firmado / rechazado). |
| **Estados comunes de plan** | **Hecho.** `lib/care-plans/model.ts`: Draft, Waiting for signatures, Signed, Renewal due (30 días), Archived (`stateOf`). Es lo que Safe care necesita para las 4 líneas. |
| **To do y Calendar de los planes** | **Hecho.** Un proveedor `care-plans` ya avisa "X needs a … plan and has none" y las revisiones. Safe care **no crea avisos propios**. |
| **Roles y lectura** | La lectura de niños y planes va con la sesión del usuario y RLS (`children_access`: edit / view / care / parent). Educadora = `view` de sus niños; coordinadora y admin, según `team_links` / `SERVICE.ALL_DATA`. NQSphere no tiene el "educador elegido en la barra lateral" de `riskcare`; la elección de educadora se hace con un selector en la propia página (3, 4.2). |
| **Código de acceso** | **Falta** `CARE.SAFE_CARE` en `lib/auth/codes.ts` y su SQL de `authorizations` (Irene lo ejecuta). |
| **Menú y ruta** | **Falta.** El bloque Care tiene siete entradas y ninguna es esta. Propuesta de ruta: `/care/safe-care`. |
| **Lista común** | **Hecha** (`components/list/data-list.tsx`), pero **no se usa aquí**: la parrilla es una cuadrícula (Decidido, 16/12/2026). Se reutilizan sus piezas pequeñas si sirven (chips de filtro, estilo). |

**Consecuencia clave**: hoy se puede construir **la parte de los cuatro documentos del niño** (las dos primeras líneas ya con datos reales, las otras dos en cuanto existan sus planes). **La parte de RA no se puede construir** hasta que el proceso nuevo de RA tenga datos y authority forms. Se puede dejar el diseño preparado y entregarlo en dos fases (4.12).

**Deudas que recogen otros documentos** (todas Pendiente, todas se cierran aquí):
- `base-court-order.md`: "línea Court order en rojo si hay marca y no hay plan: Safe Control no existe todavía en NQSphere; Pendiente, enganchado a `child_needs`".
- `base-ninos-padres.md`: "los avisos de Safe Control cuando exista".
- `base-individual-support.md` y `base-medical-condition.md`: el check no crea el plan; el niño queda pendiente (aviso + **celda roja** en Safe Control).
- `base-parent-requirements.md`: lo mismo, y "la línea Parent requirement toma el estado de aquí".
- `base-care.md` (punto 3): "Safe Control, To do, Calendar y el botón del niño salen de un solo sitio". Safe care debe leer el estado desde la **misma función** (`stateOf`) que To do y Calendar.

---

## 3. Propuesta de pantalla (Opción de Claude)

**Una sola página para todos los roles** en `/care/safe-care`, entrada **SAFE care** en el bloque Care, código `CARE.SAFE_CARE`.
- **Educadora**: ve la cuadrícula de **sus** niños (RLS, como en el resto de Care).
- **Coordinadora**: ve la de **una educadora elegida** y **entra desde la ficha de la educadora** (Decidido, 16/12/2026). **Opción**: el enlace abre `/care/safe-care?educator=…`; si entra por el menú Care sin educadora, se le enseñan sus educadoras para que elija una (ver 4.2).
- **Service admin**: **Pendiente**; mismo comportamiento que la coordinadora (ver 6).
- Solo lectura: no se crea nada desde aquí (las celdas rojas llevan a "Start the plan" del menú de cada plan, que ya existe).

**Contenido** (lo mismo que `riskcare`, con las mejoras de 4):
- Cuatro documentos fijos (Medical condition plan, Individual support plan, Parent requirement, Court order / parenting plan) + grupos Mandatory, Excursions y Others de los RA aprobados.
- Mismos siete colores y misma regla roja/blanca (marca sí/no).
- Celda = **color + icono + una palabra** ("Signed", "Waiting", "Draft", "Missing", "Not needed"…), con los **mismos nombres que los planes** (Draft, Waiting for signatures, Signed, Renewal due: `base-care.md`, "mismo concepto, mismo nombre").
- Pulsar una celda: ventana con el porqué, quién falta por firmar, desde cuándo se necesita (de `child_needs.since`) y **botón que abre el documento** (el plan, o "Start the plan" si no existe, o el RA).
- Leyenda visible y clicable como filtro por color (ver 4.3).

---

## 4. Decisiones de `riskcare` que Claude no cree que sean las mejores (se las digo a Irene explícitamente)

Todo esto es **Opción** (Irene decide), salvo lo marcado como Decidido. Se han quitado las críticas basadas en que una coordinadora vería muchos niños: **cada cuadrícula es de una educadora, con unos 10 niños** (Decidido, 16/12/2026).

### 4.1 Niños en columnas: cuadrícula, no lista (Decidido, Irene, 16/12/2026)
- **Decidido**: niños en columnas, documentos y RA en filas, y **es una cuadrícula** (no `data-list`): Irene la quiere para **ver de un vistazo lo que no está hecho**. Es una excepción de `base-listas.md`, que ya deja fuera las cuadrículas (anotado allí).
- Con unos 10 niños por educadora, las columnas caben sin problema. (En la primera versión de este documento Claude recomendaba niños en filas con la lista común porque pensaba en muchos niños por pantalla; con 10 por educadora ese argumento no vale y se retira.)
- **Lo que se pierde al no usar `data-list`** (para que Irene decida si le hace falta): ordenar y filtrar por columna y Export / Print gratis. Lo que sí se mantiene o se hace a mano: el filtro por niños, grupos que se pliegan, chips de color que filtran (4.3) y, si Irene quiere imprimirla para una visita de compliance, una hoja de impresión propia (pregunta 9).
- **Opción de Claude**: cabecera con foto y nombre del niño y primera columna (los documentos) fijas al desplazar, como en `riskcare`; filas de altura fija; el texto largo va en la ventana de la celda.

### 4.2 Tres páginas por rol y "educadora elegida en la barra"
- `riskcare`: tres páginas casi iguales y un selector de educadora en la barra lateral. **Va contra "una sola pantalla"** de NQSphere (no hay portales por rol, `base-usuarios-autorizaciones.md`).
- **Decidido** (Irene, 16/12/2026): la coordinadora ve **una educadora elegida**, no todas a la vez.
- **Decidido** (Irene, 16/12/2026): la coordinadora **entra desde la ficha de la educadora**, y allí están los enlaces a sus Medical Conditions, Support Plans, Parent Requirements, Court Order, Risk Assessments y SAFE care.
- **Opción**: **una página** de SAFE care para todos (la educadora ve la suya directamente). Se retira el selector arriba de la página que se proponía antes: basta con la ficha, y si se entra por el menú sin educadora, una lista corta de educadoras para elegir.
- **Construido** (16/12/2026): los botones de la ficha abren **las mismas pantallas** de cada menú filtradas con `?educator=<id>` (como ya se filtra por niño con `?child=`), sin pantallas nuevas.

**Cómo estaba en `riskcare`** (leído el 16/12/2026): la tira de botones de la educadora en The Team (`components/the-team/educator-data-tiles.tsx`) tenía Animals, Transport, Other Adults, los de Safety (Risk Assessments, Emergency, Incidents, Home Assessments, Compliance Visits, Daily Checklist, Visitor Records, Non-compliance, Changes at the Residence, Weekly Menu) y los de People. **En el código de hoy no tiene botones propios** de Medical Conditions, Support Plans, Parent Requirements, Court Order ni Safe Control; Medical condition, Parent requirement y Court order, cuando eran Risk Assessments, salían dentro de su lista de Risk Assessments, en el grupo "Medical condition / Parent requirements / Court order". La página de Safe Control de la coordinadora existe, pero Claude no ha encontrado en el código ningún enlace a ella.

**En NQSphere** no estaba previsto (la ficha solo enlazaba sus maestros); desde el 16/12/2026 sí (Decidido, puntos 4 a 6).

### 4.3 La leyenda escondida en la (i)
- `riskcare` la dejó en la (i) por la regla "sin frases explicativas en pantalla". Para una pantalla donde **solo cuentan los colores**, es escondida de más: quien no la conoce no sabe qué es naranja.
- Propuesta: una **tira de siete chips** (color, nombre, contador) encima de la tabla, que además **filtran** ("Red 4"). El texto largo se queda en la (i). Es el mismo patrón que los contadores de la lista de RA (`base-risk-assessments.md`).

### 4.4 Solo color para decir el estado
- Siete colores: no se distinguen para una persona con daltonismo y en una impresión en blanco y negro.
- Propuesta: **color + icono + palabra**. En `riskcare` la celda ya llevaba texto; se mantiene corto.

### 4.5 El amarillo ("niño no asignado a este RA"), replanteado
**Corrección de Claude (16/12/2026).** En la primera versión decía que en las excursiones el amarillo sería ruido "porque la mayoría de niños no va a casi ninguna". **Era una premisa errónea**: Irene explica que lo normal es que **todos** los niños firmen las excursiones. Se retira la propuesta de bajarlo de volumen.

**Replanteo**: si lo normal es que todos estén incluidos, un niño **sin asignar es una excepción que merece atención** (el caso típico: un niño nuevo al que se olvidó añadir). Entonces el amarillo hace justo su trabajo. Lo que queda por pensar es si basta tal cual o hay que ayudar a distinguir el olvido de lo hecho a propósito.

- **Opción A: mantenerlo tal cual** (amarillo, como en `riskcare`, decidido el 09/10/2026).
  - Pros: ya lo conoces; un solo significado; un olvido nunca queda escondido; no se programa nada nuevo.
  - Contras: la celda amarilla no dice si es un olvido o algo a propósito (un niño que no puede ir, o que ya se ha ido); si hay amarillos "legítimos" todo el año, la educadora aprende a ignorarlos y se pierde el olvido de verdad.
- **Opción B: mismo amarillo, pero con un mensaje que ayuda a actuar** (recomendación de Claude).
  - La celda sigue igual de visible. Al pulsarla dice por qué: "Not in this excursion. Joined on 02/12/2026, after the excursion was approved" (cuando el niño es posterior) o solo "Not in this excursion" (cuando no hay explicación), con un botón que abre el RA en la pestaña de niños para añadirlo. En el nombre de la fila, un contador "2 children not included".
  - Pros: se distingue "niño nuevo olvidado" de lo demás sin cambiar colores ni reglas; lleva directo a arreglarlo.
  - Contras: necesita la fecha de alta del niño (ya existe en "Cared for by") y la fecha en que se aprobó el RA; el botón depende de cómo quede el proceso nuevo de RA (fase 2).
- **Opción C: tratarlo distinto en excursiones** (por ejemplo, naranja o rojo en lugar de amarillo).
  - Pros: llama más la atención.
  - Contras: **no la recomiendo**: el naranja y el rojo ya significan "esperando firma" y "falta algo obligatorio"; si una excursión excluye a un niño a propósito, tendría una alarma permanente, y los colores dejarían de tener un solo significado.
- **Opción D (añadible a B)**: poder marcar "not going, with a reason" para que esa celda deje de ser amarilla. Pros: el amarillo que queda es siempre un olvido real. Contras: función nueva y un dato más que mantener; solo vale la pena si hay muchos casos legítimos.
- **Pendiente de Irene**: ¿hay casos legítimos (niño que no va a esa excursión, que aún no tiene edad, que ya se ha ido)? ¿Y en **Others** (un RA que no es de todos los niños) el amarillo también es una excepción, o ahí es normal?
- **Recomendación de Claude: B** (mantenerlo visible tal cual y ayudar a entenderlo). Sigue como **Opción**.

### 4.6 Ver el estado también cuando falta poco ("Renewal due")
- `riskcare` pintaba verde un plan activo hasta el día que caducaba. En NQSphere ya hay **"Renewal due"** (30 días antes) para los planes y para los RA.
- Propuesta: la celda sigue **verde** pero con un aviso pequeño (icono de reloj + "Renewal due") y un filtro propio. Si no, la coordinadora se entera cuando ya está caducado. **No es un color nuevo** (la regla de siete colores no cambia).

### 4.7 Las líneas fijas no abrían nada
- En `riskcare` solo los RA tenían enlace. Irene pide ahora que al pulsar una celda **se abra el documento**.
- Propuesta: la celda guarda el id del plan o planes: uno → abre el plan; varios (dos condiciones médicas) → abre la lista del niño filtrada (`/care/medical-conditions?child=…`, que ya existe); ninguno y rojo → "Start the plan" del menú correspondiente; ninguno y en blanco → sin enlace.

### 4.8 Varios planes del mismo tipo en una celda
- `riskcare` mostraba el peor estado y un texto largo. Se mantiene el **peor estado** (es lo útil), pero con un contador visible ("2 plans") y la lista de cada uno en la ventana, cada uno con su enlace.

### 4.9 Dejar fuera el "RA antiguo cuenta como plan"
- `riskcare` miraba además si existía un RA aprobado antiguo del tipo (medical_condition_plan, court_order…) para no dar rojo. En NQSphere **no hay RA antiguos** (el proceso de RA se rehace; los planes son el único documento). Quitarlo ahorra código y confusión.
- Si Irene decide pasar RA viejos al proceso nuevo ("cómo se pasan las RA actuales", Pendiente en `base-risk-assessments.md`), se vuelve a ver.

### 4.10 Leer con la sesión del usuario, no con la clave de servicio
- `riskcare` usaba `service_role` y comprobaba el ámbito a mano. NQSphere lee con la sesión y RLS (`readPlans`, `needsOf`): no puede ver un niño que no le toca ni de otro servicio. Más seguro y menos código.

### 4.11 Lectura ligera
- Hoy `readPlans` trae preguntas, respuestas y firmas de cada plan. Para pintar celdas solo hacen falta `kind`, `child_id`, `status`, `review_on`, `title`, y quién falta firmar. Propuesta: una lectura corta propia (`readPlanStates`) que use las mismas `stateOf` y los mismos nombres; sin duplicar reglas.

### 4.12 Las dos fases
- **Fase 1 (se puede hacer cuando estén los planes)**: las cuatro líneas + marcas, con datos reales. Sin RA todavía: los grupos Mandatory / Excursions / Others quedan ocultos o vacíos con un aviso "Risk Assessments will appear here".
- **Fase 2 (cuando exista el proceso nuevo de RA)**: filas de RA, sus colores por padre y los obligatorios.
- Pros: se ve valor pronto y las cuatro líneas son lo que más persigue la coordinadora. Contras: dos entregas; Irene tendría la pantalla "a medias" una temporada.

---

## 5. Cosas que dependen de otros hilos (Pendiente)

1. **Los Risk Assessments nuevos**. Faltan para la fase 2:
   - ¿Qué es "obligatorio"? En el boceto nuevo, los de **Your home** (Residence environment, Water hazard, Sleep and rest, Digital devices, Animals, Transport) son **uno por educadora**, no por niño. ¿Su fila lleva una celda por niño? Solo tiene sentido en los que llevan **authority form** (Water hazard, Transport, las excursiones): ahí hay un estado por niño y padre. En los demás (Residence environment, Sleep and rest…) **la celda por niño no significa nada**: ¿en blanco, o un único estado en la cabecera de la fila? Es la duda más seria de la fase 2.
   - Estados de RA: ¿qué RA tienen fila? `riskcare`: solo aprobados. Nuevo: Active, Renewal due, Renewing (la anterior sigue activa). ¿Y Expired? Propuesta: un obligatorio caducado = fila **roja** (como "falta"); una excursión caducada o hecha no sale.
   - ¿Los authority forms van a **cada padre** con rechazo posible (morado)? Hoy en `base-risk-assessments.md` queda abierto "qué pasa con un niño cuyo padre no firma".
2. **El morado** ("un padre lo rechazó") **no existe en los planes**: el padre firma o no firma, no rechaza. Solo se usará en RA si Irene mantiene que se puede rechazar. Si no, el morado desaparece de la leyenda.
3. **Parent Requirements y Court Order**: faltan sus menús. Safe care les asigna su línea en cuanto tengan `kind` en `lib/care-plans/kinds.ts` (cada `PlanKind` ya dice su `need`: `individual_support`, `medical_condition`; faltan `parent_requirements` y `court_order`).
4. **Check "Has individual support plan"**: `base-care.md` dice que el hilo Support Plans propuso quitarlo y que lo decide Irene; `base-individual-support.md` (74) lo mantiene. Si se quita, la línea Individual support solo puede ser blanca (no existe el plan) o con estado, **nunca roja**. Ahora está pensada con la marca (roja si falta).
5. **El rol assistant / relief** (acceso `care`): los planes no les dan lectura hoy (sus botones tienen `forCare: false` salvo ficha, Medical y Medication). Que **exista un Court order de un niño es un dato sensible**; propuesta: Safe care **no se les abre** (sin código `CARE.SAFE_CARE` en esos roles). Lo decide Irene.
6. **Parents**: no tienen Safe care.
7. **Código y SQL**: `CARE.SAFE_CARE` en `lib/auth/codes.ts` y `authorizations`; ningún dato nuevo en tablas en la fase 1 (solo se lee `child_needs` y `care_plans`). El SQL lo ejecuta Irene (en el chat).
8. **Info (i)**: el texto de ayuda se escribe cuando se construya, igual que el de las otras pantallas de Care.

---

## 6. Preguntas para Irene

Cada una con mi recomendación, en lenguaje sencillo. Ya contestadas (Decidido, 16/12/2026): cuadrícula con niños en columnas, 10 niños por educadora, coordinadora con una educadora elegida y todos los botones de Care y Safety en la ficha.

1. **¿Sobran botones en la ficha?** Roster y Display no parecen cosas de una sola educadora. Recomiendo quitarlos cuando se vea que no aplican; hoy salen porque se pidió todo el menú.
2. **¿Dónde va en el menú Care?** Primera (es el resumen de todo) o última (después de los siete). Recomiendo **la primera**. ¿El nombre es "SAFE care" tal cual, con SAFE en mayúsculas?
3. **¿Qué roles la ven?** Decidido: educadora (la suya) y coordinadora (una elegida). Pendiente: service admin (recomiendo que sí, igual que la coordinadora). Recomiendo **no** assistant ni relief (por el Court order) y **no** padres.
4. **¿Desde esta pantalla se puede crear algo?** Recomiendo que no: solo ver y saltar al documento (o a "Start the plan").
5. **El amarillo (4.5)**: ¿mantenerlo tal cual (A) o mantenerlo y explicarlo mejor, con "niño nuevo" y un botón para añadirlo (B)? Recomiendo B. ¿Hay niños que a propósito no van a una excursión (D)?
6. **¿Añadimos "Renewal due" como aviso pequeño en celdas verdes?** Recomiendo que sí.
7. **¿Empezamos con la fase 1 (solo las cuatro líneas) en cuanto estén los cuatro planes, y los RA después?** Recomiendo que sí.
8. **Para la fase 2**: ¿cómo se pinta un RA de tu casa (Residence environment…) que es de la educadora y no de cada niño? ¿Y qué pasa con uno caducado?
9. **¿Hace falta imprimir la cuadrícula** (visitas de compliance)? Sin lista común no sale gratis: sería una hoja de impresión propia. Recomiendo que sí, pero en una segunda vuelta.
10. **¿Los padres pueden rechazar un RA** (morado) o solo firmar o no firmar?
11. **¿Se mantiene el check "Has individual support plan"?** De eso depende que la línea sea roja cuando falta.
12. **¿Pasamos las RA actuales al proceso nuevo?** Si sí, cuenta como historial; si no, la línea de los planes basta.

---

## 7. Cómo se construiría (Opción, cuando Irene lo diga)

1. Boceto en `docs/mockups/nqsphere-care-safe-care.html` (servidor "mockups"), con la cuadrícula (niños en columnas, una educadora de unos 10 niños) y los estados reales de Koolanga, incluida la entrada desde la ficha de la educadora y el amarillo de 4.5 (niños de `base-bocetos.md`). Se enseña a Irene **antes** de programar.
2. `lib/safe-care/rules.ts`: reglas puras (copiadas casi tal cual de `grid-rules.ts`, sin la parte de RA antiguo y sin morado si Irene lo quita) y su prueba.
3. `lib/safe-care/read.ts`: lee `child_needs` + estados de planes con la sesión (RLS) y entrega celdas.
4. `app/(app)/care/safe-care/page.tsx` + un componente propio de cuadrícula (no `DataList`: excepción de `base-listas.md`).
5. Menú (`lib/menu/definition.ts`), código `CARE.SAFE_CARE` y su SQL en el chat, y el bloque de enlaces en la ficha de la educadora (`components/people/person-file.tsx`).
6. Cada plan nuevo (Parent Requirements, Court Order) añade su línea sin tocar la pantalla: la lista de documentos sale de `builtPlanKinds()`.
7. Fase 2: los RA, cuando existan.

**Riesgos**: depender de cuatro hilos (planes y RA) que ahora mismo cambian; por eso las reglas son una función pura con una entrada simple (la lista de niños, sus marcas y sus planes) y se prueban solas.

## Estado

Decidido por Irene el 16/12/2026: los seis puntos de arriba. Todo lo demás: **Opción** (Claude, 16/12/2026) o **Pendiente** (de Irene o de otro hilo). **La cuadrícula de SAFE care no está construida** (su botón sale discontinuo).

**Ficha de la educadora** (16/12/2026): los botones están construidos; el diseño de la ficha (tres filas, avisos y secciones plegables) lo lleva el hilo "Master Data – The Team" (`base-the-team.md`, "Diseño de la ficha"), y desde entonces `person-file.tsx` y `educator-buttons.tsx` son suyos.
