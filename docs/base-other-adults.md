# base-other-adults — Other Adults (Master Data de la educadora)

Creado: 05/12/2026, hilo "Master Data – Other Adults". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Fase actual: **solo propuesta con boceto**. No hay nada construido. Se construye después de Animals, que es el hilo que define cómo el motor de formularios maneja **listas** (varios registros por educadora).

Boceto: `docs/mockups/nqsphere-other-adults.html` (http://localhost:4317/nqsphere-other-adults.html). Vistas: `#list`, `#add`, `#edit` (menor de 18), `#file`, `#coordinator`, `#check`, `#print`, `#assistant`, `#relief`, `#todo` y `#design`.

## Ya decidido (de otros documentos)
- **Decidido** (Irene, 04/12/2026, `base-the-team.md`, respuesta 8): la educadora edita los suyos; sus coordinadoras, los de sus educadoras; el Service Admin, todos. Las assistants y las relief solo ven. Funciones `public.can_edit_team_member` y `public.can_see_team_member`.
- **Decidido** (Irene, 04/12/2026): la entrada del menú es solo para los adultos de la propia educadora. El Service Admin y la coordinadora los ven desde la ficha de cada educadora, en "Her records". **Hecho por Irene** (05/12/2026): quitar la cadena de Other Adults a Service Admin y Coordinator.
- **Decidido** (Irene, 04/12/2026): una relief educator (sin casa propia) no tiene Other Adults.
- **Decidido** (Irene, 04/12/2026): cada servicio diseña sus campos con el motor de formularios (`base-formularios.md`, "NQSphere: un solo motor de campos por servicio").
- **Decidido** (Irene, 04/12/2026): desde la ficha se elige qué imprimir, también Other Adults, en un solo documento.

- Irene vio el boceto (05/12/2026): "ok, me gusta". Preguntó si los campos estarán en Forms, como los demás, para que cada servicio los personalice: sí (es lo decidido el 04/12/2026, arriba). Las preguntas para Irene siguen sin contestar, así que la propuesta sigue en Opción.

## Qué pide la ley (contenido, de memoria; conviene comprobarlo)
De las National Regulations (no de `riskcare`):
- **Reg 163**: el servicio tiene que asegurarse de que cada persona de **18 años o más que vive** en la casa de la educadora es "fit and proper". En la práctica: una Working with Children Check (WWC) válida. Cada estado la llama distinto: Blue Card en Queensland, WWVP en ACT, Ochre Card en NT…
- **Reg 164**: la educadora tiene que **avisar al servicio** de toda persona nueva de 18 o más que vive en la casa o que **suele estar** mientras cuida niños, y de cualquier cambio que afecte a eso.
- **Reg 165 y 166**: las visitas ocasionales van en un **registro de visitas**, y un niño nunca se queda solo con una visita. Eso es **Visitor Records** (Safety), otro menú, no Other Adults.

## Decidido (Irene, 05/12/2026: "Sí, construye", a "¿Acepto mis recomendaciones en las 6 preguntas y construyo?")
1. **Los menores de 18 que viven en la casa entran**, para avisar antes de que cumplan 18.
2. **La base pide solo la WWC.** Un servicio puede añadir el Police check como pregunta suya.
3. **La assistant y la relief que trabajan con la educadora ven solo la lista** (nombre, relación, vive o visita, edad y si la WWC está al día). No abren la hoja. La base de datos les da solo ese resumen. Esto cambia, solo para Other Adults, el "solo ven" del 04/12/2026. **Cambiado** (Irene, 05/12/2026: "la asistenta no verá datos de la educadora"; la relief, "nada, como la assistant"): la assistant y la relief no ven nada, ni el resumen. El resumen queda para quien tiene `SERVICE.ALL_DATA` sin gestionar el equipo. Ver `base-the-team.md`.
4. **Cada persona nueva se aprueba en Approvals**, como Digital Devices (forma B). Cualquier cambio vuelve a pedir aprobación. Si guarda su coordinadora o el Service Admin: "Save and approve".
5. **Imprimir desde la ficha**: las dos casillas, "The list, on one page" y "Each person's sheet".
6. **El motor gana** la caducidad en las preguntas de fecha ("Does it expire?", la de Transport, con sus tres respuestas y su To do) y la condición **"18 or older"**. Con esto queda contestada también la pregunta 3 de `base-transport.md`.

Lo que sigue es la propuesta, que pasa a Decidido con estas respuestas. Donde dice "Confirmed by", "To check", "Confirm" y "Send back" (forma A), ahora es Approvals: columna Approval, "Waiting", "Approved", "Changes requested" y "Rejected".

## Propuesta de Claude (05/12/2026)

**Estado: Decidido** (ver arriba), salvo lo que dice Pendiente.

### 1. Qué es y qué no es
- **Opción**: Other Adults son las personas que **viven** en la casa o que **van con regularidad** mientras la educadora cuida niños. Por ejemplo, la abuela que va martes y jueves.
- **No entran**:
  - Las assistants y las relief educators: son del equipo (`team_links`) y sus WWC van en Documents. En `riskcare` se mezclaban aquí; en NQSphere no.
  - Las visitas sueltas (el fontanero, un amigo un día): van en Visitor Records.
  - Lo dice una nota debajo de la lista, para que la educadora no dude.
- **Pendiente (pregunta 1)**: ¿entran también los **menores de 18 que viven en la casa**, por ejemplo un hijo de 17? Claude recomienda **sí**, porque así la app puede avisar cuando va a cumplir 18 y necesita su WWC. Pro: nadie llega a los 18 sin WWC por despiste. Contra: el menú se llama "Other Adults" y saldrían menores. Si se decide que sí, la nota de la pantalla dice "People who live at your home…" (ya está así en el boceto).

### 2. Quién lo rellena (`#list`, `#coordinator`)
- La educadora, desde su menú Master Data → Other Adults.
- Su coordinadora y el Service Admin, desde la ficha de la educadora (The Team → Sarah Jones → Her records → Other Adults). Ven **la misma pantalla y la misma hoja**, con "← Sarah Jones" arriba. Es el mismo componente con otra educadora, no una pantalla por rol.
- En "Her records", la línea de Other Adults dice cuántas personas hay y si algo necesita atención ("4 people · 1 to check · 2 need attention").
- **Relief educator** (`#relief`): la entrada del menú existe porque tiene el rol Educator, pero la pantalla dice que no tiene casa propia. Lo mismo que ya hace My Home. En su ficha no sale la línea. Alternativa: esconder la entrada del menú a la relief. Contra: el menú sale de los paquetes de roles, y habría que añadir una excepción solo para esto.

### 3. Qué pregunta (la hoja "Adult Registration Form", `#add`, `#edit`, `#design`)
El diseño base lo hace Irene en Platform → Forms; cada servicio lo adapta. Por ejemplo, en Queensland lo renombra a "Blue Card".
1. **The person**: First name, Last name, Relationship to you (Partner, Son or daughter, Parent, Other family, Boarder or lodger, Friend, Other) y Date of birth, con la edad al lado.
2. **At the home**: "Lives at the home or visits?" (Lives at the home / Visits regularly); "When is the person usually at the home?" (solo si va de visita); "At the home while children are in care?" (Yes/No).
3. **Working with Children Check**, **solo si tiene 18 o más**: número, fecha de caducidad y la tarjeta (foto o PDF).
4. **Contact**: teléfono y email, opcionales.

**Preguntas del sistema** (con candado: se pueden renombrar y mover, no quitar):
- Nombre y apellidos: la lista y To do los necesitan.
- Fecha de nacimiento: decide si se pide la WWC.
- Fecha de caducidad de la WWC: es el mínimo legal y el aviso de To do depende de ella.

Todo lo demás lo decide el diseño.

**Pendiente (pregunta 2)**: ¿basta la WWC, o se acepta **WWC o Police check**? `riskcare` aceptaba cualquiera de las dos. Claude recomienda que la base pida **solo la WWC**, que es lo que piden hoy todos los estados para vivir en una casa de FDC. Un servicio puede añadir un Police check como pregunta suya, con su propia caducidad. Pro: más sencillo, y "una de las dos" no existe en el motor. Contra: si algún estado acepta el Police check en lugar de la WWC, habría que añadir "una de las dos" al motor.

### 4. Cómo se ve la lista (`#list`)
- Usa la lista común (`components/list/data-list.tsx`): ordenar y filtrar desde la cabecera, y el buscador "Search in every column".
- **Columnas**: Name (con iniciales), Relationship, At the home, Age, WWC expires y "Confirmed by" (punto 5). Salen de las preguntas marcadas "Show in the list".
  - La fecha de nacimiento se enseña como **edad**.
  - La caducidad, como en Transport: la fecha sola si está bien, naranja "in 25 days" 30 días antes, roja cuando ha caducado.
  - Un menor de 18 enseña "Turns 18 in N days" (naranja en los 30 días de antes).
- Interruptor Active | Archived (n). Cuando alguien se va de la casa, se **archiva**: no se borra, porque es un registro del servicio. Borrar solo un archivado, como ya está en Opción en `base-formularios.md`.
- Pulsar la fila abre la hoja en ventana flotante, con Print / Download PDF (como Animals).
- Botones: "Add a person" y "Print the list".

### 5. La coordinadora revisa a cada persona nueva (`#check`)
- **Opción**: cada persona nueva sale como **"To check"** para sus coordinadoras y el Service Admin.
  - Se abre la hoja con un aviso arriba y los botones **Confirm** y **Send back** (con el motivo, obligatorio).
  - Son las mismas palabras que Documents, porque es lo mismo: comprobar una WWC.
  - La columna **"Confirmed by"** de la lista guarda quién y cuándo ("Anna Lee · 10/02/2026").
- Si cambian el número o la caducidad de la WWC (por ejemplo, una tarjeta renovada), vuelve a "To check".
- Pro: cubre el aviso al servicio de la Reg 164 y deja constancia de que el servicio comprobó la WWC en el registro del estado.
- Contra: una tarea más para la coordinadora, y algo más de código (estado, quién y cuándo).
- **Dónde se revisa**, dos formas (**recomendación cambiada el 05/12/2026 por la tarde**, ver "Al releer el código compartido"):
  - **A**: desde la fila de To do, que abre la hoja en Other Adults de esa educadora, como Documents.
    - Pro: el concepto y las palabras de Documents.
    - Contra: la coordinadora revisa en un sitio distinto de Approvals. **Y hay que hacer una pieza nueva en el motor** (estado, quién y cuándo, Confirm / Send back en la hoja, su To do).
  - **B** (Claude recomienda ahora): en la bandeja **Approvals**, como Digital Devices (Waiting, Approved, Changes requested, Rejected).
    - Pro: **ya está construida** en el motor de listas para Digital Devices: Other Adults la usa con una línea. Una sola bandeja. Si guarda su coordinadora o el Service Admin, "Save and approve" (Decidido en Digital Devices).
    - Contra: "aprobar" o "rechazar" a la pareja o a la madre de la educadora suena mal; lo que se hace es comprobar su tarjeta. Y en Digital Devices **cualquier cambio** vuelve a pedir aprobación (Decidido allí): aquí, cambiar un teléfono también la pediría. Que solo la pidan los cambios de la WWC sería código nuevo.
- Alternativa más sencilla: sin revisión; solo To do de lo que caduca. Es lo que recomienda Transport para coches y sillas. Aquí Claude recomienda la revisión porque es una persona en la casa con los niños, y la ley pide al servicio que lo compruebe.

### 6. To do (`#todo`)
**Lo que caduca** lo hace la pieza del motor que propuso Transport (`base-transport.md`, punto 4), sin código propio de Other Adults:
- La educadora: una fila por cosa, naranja 30 días antes y roja al caducar ("Margaret Jones's WWC expires in 25 days").
- Sus coordinadoras y el Service Admin: solo lo caducado, una fila por educadora ("Priya Patel: 1 thing expired in Other Adults").

**Lo nuevo de Other Adults**:
- **Turns 18**: la educadora, naranja 30 días antes ("Emily Jones turns 18 in 17 days"). Si ya tiene 18 y no hay WWC, roja también para sus coordinadoras y el Service Admin, como lo caducado.
- **To check** (punto 5): sus coordinadoras, "1 person to check in Other Adults"; el Service Admin, lo mismo, de todo el servicio. Azul, y roja a los 3 días, como Documents.

### 7. Qué ven la assistant y la relief (`#assistant`)
Está decidido que "solo ven". Claude cree que **no es lo mejor** dejarles ver todo:
- Ver la fecha de nacimiento, el número de WWC, la tarjeta y el teléfono de la familia de la educadora es más de lo que necesitan.
- **Opción**: ven la lista (nombre, relación, si vive o va de visita, edad y si la WWC es válida), pero la fila no abre la hoja.
- Para que sea seguro de verdad, la base de datos les tiene que dar solo esas columnas (una función que devuelve el resumen), no `answers` entero.
- Pro: saben quién puede estar en la casa, que es lo que importa para la seguridad de los niños.
- Contra: una regla más en la base de datos.
- Alternativas: ven todo, como dice lo decidido hoy (más sencillo); o no ven nada (pierden saber quién está en la casa).
- **Pendiente (pregunta 3)**.
- ~~**Pendiente** también: por dónde llega la assistant a los registros de su educadora~~. Ya no hace falta (Irene, 05/12/2026): la assistant no ve los registros de su educadora.

### 8. Imprimir (`#print`)
- Cada persona: su hoja, con Print / Download PDF.
- Desde la lista: **"Print the list"**, una página con todas las personas activas: nombre, relación, vive o visita, fecha de nacimiento, número y caducidad de la WWC, y quién la revisó. Es lo que se enseña en una visita de compliance.
- Desde la ficha de la educadora (el selector ya decidido): Other Adults con dos casillas, "The list, on one page" (marcada) y "Each person's sheet".
- No se imprimen los ficheros (las tarjetas): la hoja dice cuántos hay. Los archivados no se imprimen.

### 9. Datos (cuando se construya)
- Una tabla `other_adults`: servicio, educadora, `answers` (jsonb, como todos los maestros), archivado, quién y cuándo lo revisó (si se aprueba el punto 5), y quién lo creó.
- RLS con `can_see_team_member(educadora)` y `can_edit_team_member(educadora)`, más la regla del punto 7 si se aprueba.
- Las tarjetas se guardan en el almacén privado `form-files` del motor.
- Cómo se guardan varios registros por educadora lo define el hilo de Animals. Other Adults lo usa tal cual.

### 10. Lo que el motor de formularios tendría que ganar (para todos, no solo para Other Adults)
Se hace una vez en el motor (`lib/forms`), no en Other Adults. Hay que hablarlo con los hilos de Animals y Transport para no hacerlo dos veces.
- **Listas**: varios registros por educadora. Lo está definiendo Animals.
- **Caducidad en las preguntas de fecha** ("Does it expire?": No / Yes, on this date / Yes, a time after this date). La propuso Transport (`base-transport.md`, punto 4). Other Adults la usa tal cual para la WWC ("Yes, on this date"). No hace falta nada más.
- **"Show only if" por edad** (nuevo, de Other Adults): una sección o pregunta que sale solo si una fecha de nacimiento da 18 o más. Y To do avisa 30 días antes del cumpleaños si dentro hay preguntas obligatorias.
- **Revisión de un registro** (punto 5): To check, Confirm y Send back, con quién y cuándo. **Opción**: lo activa el código por tipo de registro, no cada servicio en su diseño. Si Irene elige la forma B, es la de Approvals de Digital Devices.

## Al releer el código compartido (05/12/2026, por la tarde)
Animals, Documents y Digital Devices ya están construidos. Lo que cambia para Other Adults:
- **La lista por educadora ya existe** (`lib/forms/records.ts`, `ListShape`; `components/forms/record-list.tsx` y `record-list-view.tsx`, con la lista común `DataList`). Other Adults será un tipo más: su línea en `kinds.ts` y en `records.ts`, su tabla y sus dos páginas, como Animals. Nada que copiar.
- **La aprobación de registros de una lista ya existe** (`ListShape.approval`, de Digital Devices). Por eso Claude cambia la recomendación del punto 5 a la forma **B**.
- **La caducidad de las fechas ("Does it expire?") todavía no existe**: es una propuesta de Transport que Irene no ha contestado (pregunta 3 de `base-transport.md`). Sin ella, la WWC de Other Adults no avisa. Si Irene la aprueba aquí, la construye quien llegue antes, una sola vez en el motor y con las tres respuestas, para que Transport la tenga ya hecha.
- La condición "18 or older" (punto 10) sigue sin existir: "Show only if" solo mira una respuesta de Yes / No o de una elección.

## Preguntas para Irene (05/12/2026)
1. ¿Entran los menores de 18 que viven en la casa (para avisar cuando cumplen 18)? Claude: sí.
2. ¿Solo WWC, o WWC o Police check? Claude: solo WWC en la base; el servicio puede añadir Police check.
3. Assistant y relief: ¿ven todo, solo la lista sin detalles, o nada? Claude: solo la lista.
4. ¿La coordinadora revisa cada persona nueva (Confirm / Send back)? ¿Desde To do y la lista (A) o en Approvals (B)? Claude: sí, y **B** (cambiado el 05/12/2026 por la tarde: B ya está construida; A sería una pieza nueva).
   Y si es B: ¿vale que cualquier cambio (también un teléfono) vuelva a pedir aprobación, como en Digital Devices?
5. Imprimir desde la ficha: ¿la lista en una página, cada hoja, o las dos casillas como en el boceto?
6. ¿Vale lo que tendría que ganar el motor (punto 10)? La caducidad es la de Transport. Lo único nuevo de Other Adults es la condición "18 or older".
   La caducidad aún no está hecha: si dices que sí, también contestas la pregunta 3 de Transport.

## Qué se probó (05/12/2026)
- El boceto se abrió en el navegador a 1536 × 864, sin errores en la consola. Se miraron todas las vistas: `#list`, `#add`, `#edit`, `#file`, `#coordinator`, `#check`, `#print`, `#assistant`, `#relief`, `#todo` y `#design`, y la hoja de una persona desde la lista de la coordinadora (`#c-margaret`).
- Después de alinear con Transport (To do y "Does it expire?"), se volvieron a mirar `#list`, `#check`, `#todo` y `#design`.
- No se tocó código de la app, ni el menú, ni la base de datos. Solo `docs/`.

## Construido (05/12/2026), sin probar con datos
Irene contestó "Sí, construye" a las seis recomendaciones (ver "Decidido" arriba). **Falta que Irene ejecute el SQL** (dado en el chat el 05/12/2026): la tabla `other_adults`, su RLS, `submit_other_adult`, el trigger de Approvals y la función `other_adults_summary`. **Hasta entonces, la ficha de cualquier educadora y el To do de The Team dan error** (la app ya lee la tabla).

**Piezas del motor nuevas** (valen para todos los maestros, no solo Other Adults):
- **"Does it expire?"** en las preguntas de fecha (`FieldDef.expires`, `lib/forms/dates.ts`): No / Yes, on this date / Yes, a time after this date (N meses o años). Se marca en el diseñador. La lista pinta la fecha en naranja 30 días antes ("in 25 days") y en rojo cuando ha caducado; la hoja y el papel lo dicen también. Es la pieza de `base-transport.md`, punto 4: Transport la usa tal cual cuando se construya.
- **"Show only if" por edad**: una pregunta puede salir solo si una fecha da **18 or older** (o **under 18**). Se elige en el diseñador como cualquier "Show only if". El servidor también la cumple.
- **To do de las fechas** (`lib/todo/providers/list-records.ts`), una sola fuente para Animals, Other Adults y Digital Devices (Transport se añade con una línea):
  - La dueña: una fila por cosa, naranja 30 días antes y roja al caducar, con Open. Y, si hay preguntas obligatorias que salen a los 18 sin contestar: naranja "X turns 18 on …" 30 días antes, roja "X is 18 or older: details missing" después.
  - Sus coordinadoras y el Service Admin: solo lo rojo, **una fila por educadora y menú** ("Sarah Jones: 1 thing expired in Other Adults"), que abre su lista en The Team. Solo de las educadoras que pueden cambiar.
  - Assistants y reliefs: nada. Lo archivado no avisa.
- **Aprobación con textos por tipo** (`ApprovalTexts`): Digital Devices sigue con "Conditions of use" y la línea "Review"; Other Adults aprueba sin condiciones.
- **Lista en una página** en el papel (`PrintInput.table`, `printListOf`) y casillas de imprimir que nacen sin marcar (`PrintOption.off`).
- **Columnas de la lista** (`lib/forms/list-columns.ts`): la edad sale de la fecha de nacimiento (columna Age, con "turns 18 in N days" en naranja) y las fechas que caducan llevan su aviso. Lo usan la pantalla y el papel.

**Other Adults**:
- Tipo de Forms `other_adults` (`lib/forms/kinds.ts`): sale en Platform → Forms y en Master Data → Forms, personalizable por servicio. Preguntas del sistema: First name, Last name, Date of birth y WWC expiry date. Diseño de partida: el del boceto (The person, At the home, Working with Children Check solo a partir de 18 años, Contact). La caducidad de la WWC es "Yes, on this date".
- Lista (`lib/forms/records.ts`): dueña `educator_id`, nombre = nombre y apellidos, edad, solo educadoras con casa (no relief), aprobación `submit_other_adult`, resumen `other_adults_summary`.
- Pantallas: **Master Data → Other Adults** (`/master-data/other-adults`) y **The Team → educadora → Other Adults** (`/master-data/the-team/<id>/other-adults`), la misma pantalla. Columnas: Person, Age, Relationship to you, Lives at the home or visits?, WWC expiry date y Approval. Botones Export y Print (la lista tal como se ve) y "Add person". Debajo, la nota de quién va aquí y quién no. Desde Approvals o To do se abre con `/master-data/other-adults/open/<id>`.
- **Aprobación** (como Digital Devices): la educadora guarda → "Save and send for approval"; su coordinadora o el Service Admin → "Save and approve". Cualquier cambio vuelve a pedir aprobación. Se decide en Approvals o en la propia hoja. Lo aprobado una vez no se borra: queda archivado.
- **Quien solo ve** (su assistant, sus reliefs, y quien ve todo el servicio sin gestionar el equipo): la base de datos no le deja leer la tabla. Ve el resumen: nombre, relación, vive o visita, edad (no la fecha) y caducidad de la WWC. Las filas no abren y no hay archivados. **Opción de Claude**: también quien tiene SERVICE.ALL_DATA sin gestionar el equipo ve solo el resumen, para que la regla sea una sola: la hoja entera, solo quien la puede cambiar.
- **Ficha de la educadora**: "Her records → Other Adults" enlaza y cuenta ("3 people · 1 waiting for approval"). En "Print / Download PDF": "Other Adults: the list, on one page" (marcada) y "Other Adults: each person's sheet" (sin marcar). La lista en papel lleva nombre, las columnas de la lista y quién lo aprobó; si un servicio quiere el número de la WWC en el papel, lo marca "Show in the list".
- **Opción de Claude** (sin preguntar, fácil de cambiar): las palabras de la nota y de los avisos; la columna se llama "Person" (como "Animal" y "Device").
- El boceto sigue enseñando "Confirmed by" (la forma A): la app usa Approvals (la forma B, decidida).

Irene ejecutó el SQL el 05/12/2026.

**Probado en pantalla** (Claude, 05/12/2026, como Service Admin de Koolanga, con la educadora Adriana):
- The Team → Adriana → Other Adults: lista vacía con sus columnas, Export y Print, la nota de abajo.
- "Add person": sin fecha de nacimiento no sale la WWC; con 41 años sale. Guardar sin WWC: el servidor contesta "Answer "WWC number"". Con WWC: "Added and approved", "Approved · Koolanga · 05/12/2026", edad 41 y "in 20 days" junto a la caducidad.
- Un menor de 17 que cumple 18 en 15 días: no pide WWC; la lista dice "17 · turns 18 in 15 days".
- Edit de la caducidad a una fecha pasada: "expired 5 days ago" en la lista y en la hoja. To do del Service Admin: "Adriana: 1 thing expired in Other Adults", que abre su lista.
- Ficha: "Her records → Other Adults · 2 people". Print / Download PDF: las dos casillas (la lista marcada, las hojas sin marcar). Se leyó el papel sin abrir el diálogo: la lista en una página (con "expired" y "turns 18") y una hoja por persona ("30/11/2026 (expired)"; el menor, sin sección WWC). Sin "Conditions of use".
- Archive de las dos: Archived (2); un archivado aprobado solo deja Restore (no Delete). El aviso rojo sale del To do.
- Digital Devices de Adriana sigue igual (su aviso de espera y "Conditions of use"). Sin errores en la consola ni en el servidor.
- Master Data → Forms enseña "Other Adults · Uses the Standard design". En la vista previa, la sección WWC no sale hasta escribir una fecha de nacimiento (como todo "Show only if").

**Probado como educadora** (Adriana, 05/12/2026): Master Data → Other Adults. Añadió "Test Gran" (68 años, visita, WWC que caduca en 23 días): "Added and sent for approval", la fila en Waiting. Su To do enseña la fila naranja de la caducidad y Open abre la hoja, sin el panel de decidir.

**Probado como coordinadora** (Helen, 05/12/2026): Approvals lista "Test Gran · Other adult". Review abre la lista de Adriana en The Team con la hoja abierta; el panel de decidir no tiene "Conditions of use". Approve: la lista queda "Approved · Helen · 05/12/2026" (comprobado tras recargar).

**Probado como assistant** (05/12/2026: Emily, puesta un rato como assistant de Adriana, con el permiso de Irene; después se quitó y el equipo quedó como estaba):
- En la app no llega a la lista de Adriana: no tiene The Team, y su ficha y su Other Adults dicen "Page not found". Es el punto pendiente de arriba (por dónde llega la assistant a los registros de su educadora).
- Su To do solo enseña su WWC: nada de la gente de Adriana. Correcto.
- En la base de datos, como Emily (SQL de Irene con `rollback`): la tabla `other_adults` le da 0 filas, y `other_adults_summary` le da solo Test Gran con nombre, apellido, relación, vive o visita, caducidad de la WWC y edad 68. Sin fecha de nacimiento, número, tarjeta ni contacto.

**No probado**: como relief (el resumen es la misma función que para la assistant), ni la pantalla del resumen en la app (no hay camino para llegar). Tampoco el diseñador ("Does it expire?" y "18 or older"): solo lo edita Irene en Platform → Forms o un servicio con su copia. Ni subir la tarjeta.

**Datos de prueba**: "Test Partner" y "Test Teen" quedan archivados en Other Adults de Adriana; "Test Gran" queda activa y aprobada. Como se aprobaron, la app no los deja borrar; se pueden borrar con SQL (dado en el chat).
