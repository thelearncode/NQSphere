# base-transport — Transport (Master Data > Transport de la educadora)

Creado: 05/12/2026, hilo "Master Data – Transport". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: `docs/mockups/nqsphere-transport.html` (http://localhost:4317/nqsphere-transport.html). Vistas: `#list`, `#dots`, `#archived`, `#vehicle`, `#vehicle-edit`, `#seat`, `#paper`, `#todo`, `#design`, `#file`, `#her`, `#assistant`, `#relief`, `#print`. El borde amarillo marca lo nuevo.

**Construido** el 05/12/2026 (Irene: "quizás ya puedes empezar tú"), sin probar con datos: ver "Construido (05/12/2026)" al final.

## Ya decidido (antes de este hilo)
- **Decidido** (Irene, 04/12/2026, respuesta 8 de `base-the-team.md`): la educadora edita lo suyo; sus coordinadoras, lo de sus educadoras; el Service Admin, todo. Las assistants y las reliefs que trabajan con ella solo ven.
- **Decidido** (Irene, 04/12/2026): la entrada del menú es solo para el Transport **propio** de la educadora. El Service Admin y la coordinadora lo ven desde la ficha de la educadora ("Her records"). Irene ya quitó la cadena de Transport a Service Admin y Coordinator (05/12/2026).
- **Decidido** (Irene, 04/12/2026): Transport **sí** aplica a la relief educator (no depende de la casa).
- **Decidido** (Irene, 04/12/2026): cada servicio diseña sus campos con el motor de formularios (`base-formularios.md`).
- **Decidido** (Irene, 04/12/2026): desde la ficha se elige qué imprimir, en un solo documento.

## Respuestas de Irene (05/12/2026)
Irene vio el boceto: "me gusta".
- **Decidido** (pregunta 1): las sillas, "como lo veo en el mockup". Son una lista propia, enlazada a los coches con "Used in" (punto 1).
- **Decidido** (pregunta 2): el carné de conducir va en **Documents**. Es **obligatorio si tiene coches**. Cómo se hace: la B, "en principio" (punto 3). Es Required para Educator, y a quien no tiene coche se le quita a mano con "Don't ask her".
- **Decidido** (preguntas 3 y 4): la caducidad en las fechas y su To do. Se aprobaron en el hilo de Other Adults (punto 4).
- **Decidido** (pregunta 6): **nadie revisa** un coche ni una silla nuevos. Solo avisa To do de lo que caduca.
- **Decidido** (pregunta 5): las preguntas de partida, como están en el punto 2 (Irene, 05/12/2026: "me gusta"). Incluye las dos preguntas nuevas y quitar "Usually for".

## Qué se tomó de `riskcare` (solo contenido)
Leído el 05/12/2026: tablas `educator_vehicles`, `educator_restraints`, `educator_driver_licences`, `educator_transport_settings`; avisos de rego, seguro y revisión de sillas; la RA de excursiones.
- Contenido útil: marca y matrícula, registro (fecha y certificado), seguro (fecha y póliza), las sillas como cosa de la educadora y no del coche (la misma silla se mueve entre sus coches), foto de la etiqueta con la fecha de fabricación, revisión periódica de la silla, los tipos de silla según las normas de tráfico (Australian Road Rules, regla 266), el carné de conducir con fecha.
- Lo que **no** se trae: los procedimientos de subir y bajar del coche (en `riskcare` se pasaron a la RA de cada excursión, y allí deben seguir); los días de aviso configurables por servicio; las tablas con columnas fijas.
- La ley, de memoria (conviene comprobarlo): el servicio hace una evaluación de riesgos del transporte y pide la autorización de los padres (National Regulations 101, 102B a 102D); las sillas deben cumplir AS/NZS 1754 y ser las de la edad del niño (regla 266). La normativa no fija qué datos del coche se guardan: eso lo decide cada servicio, por eso va con el motor.

## Propuesta (Opción, 05/12/2026)

### 1. Dos listas en una pantalla: Vehicles y Car seats
**Decidido** (Irene, 05/12/2026: "como lo veo en el mockup"). Transport tiene dos tipos de registro del motor, cada uno con su diseño en Forms: **Vehicle** ("Vehicle Registration Form") y **Car seat** ("Child Restraint Form"). La pantalla enseña las dos listas, una debajo de otra, cada una con la lista común (`DataList`), su botón (Add vehicle, Add car seat) y su Active | Archived (n).
- La silla es de la educadora, no del coche. Una pregunta del sistema, **"Used in"**, elige uno o varios de sus vehículos activos. En la lista de sillas, la columna "Used in" enseña las matrículas, con "In 2 vehicles" si está en dos.
- En la lista de vehículos, la columna **Car seats** la cuenta la app (no es una pregunta). En la hoja del vehículo, una banda final **"Car seats in this vehicle"**, solo para ver y para el papel.
- Pros: una silla compartida se registra una vez y caduca una vez; las dos listas filtran y ordenan como todas; la RA del futuro sabrá qué sillas hay en cada coche.
- Contras: "Used in" es la primera pregunta que lee otros registros (el motor no lo hace hoy). Es pequeña: solo existe en el diseño de Car seat, con candado.
- Alternativas descartadas:
  - Sillas dentro del vehículo (grupo que se repite): el motor no tiene grupos, y la silla compartida se apuntaría dos veces.
  - Sillas sin enlace al coche: más simple, pero se pierde qué coche lleva qué silla.
- **Por qué no las tarjetas del boceto viejo** (una tarjeta por coche con sus sillas debajo): se ven bonitas con 2 coches, pero no ordenan ni filtran, y la regla es que toda lista usa la lista común (`base-listas.md`). Lo que daban las tarjetas (qué sillas van en cada coche) lo dan la columna "Used in" y la banda del vehículo.
- **Nombre en pantalla**: "Car seats" (lenguaje sencillo) y la hoja se llama "Child Restraint Form" (el nombre legal, que incluye los boosters). **Opción**, como ya se propuso el 03/12/2026.

### 2. Qué pregunta (diseño de partida; cada servicio lo cambia en Forms)
**Decidido** (Irene, 05/12/2026). Preguntas del sistema (con candado: se renombran y se mueven, no se quitan): las que la app necesita para nombrar el registro y para el enlace.

**Vehicle Registration Form**
1. The vehicle: Make and model (sistema), Registration number (sistema), Year, Number of seats (with the driver).
2. Registration: Registration expires (fecha que caduca, obligatoria), Registration certificate (ficheros).
3. Insurance: Insurer, Type of cover (Comprehensive, Third party property, CTP only), **nueva** "Does your insurer know you carry children for work?" (algunas pólizas no cubren el coche usado para trabajar), Insurance expires (fecha que caduca, obligatoria), Certificate of currency (ficheros).
4. Safety and service: Last service (caduca 12 meses después), Service record (ficheros), First aid kit in the vehicle?, Air conditioning that works?, Child safety locks on the rear doors?
- En la lista: Registration number, Registration expires, Insurance expires, Last service (y Car seats, que cuenta la app).

**Child Restraint Form**
1. The car seat: Brand and model (sistema), Type (Rearward-facing, Forward-facing (harness), Convertible, Booster seat; con la ayuda de la regla 266), Does it meet the Australian Standard (AS/NZS 1754)?, Date of manufacture (caduca 10 años después; casi todos los fabricantes dicen 10), Photos of the date label and the seat.
2. In the car: Used in (sistema), Fitted by an authorised restraint fitter?, Fitting certificate (solo si Yes), **nueva** "Has it ever been in a crash?" (una silla que ha tenido un accidente se cambia).
- En la lista: Type, Used in, Date of manufacture, Fitted by an authorised fitter (y Files).
- Las fotos usan el tipo **Photos**, que Irene aprobó en Animals y se está construyendo allí (nota del hilo de Animals, 05/12/2026).

**Fuera, a propósito** (Decidido, 05/12/2026):
- "Usually for" (qué niño usa cada silla), que salía en el boceto viejo: cambia cada pocos meses al crecer los niños y nadie lo mantendría al día. La RA de cada salida dice qué niños van.
- Los procedimientos de subir y bajar del coche: van en la RA de transporte o de excursión, que es donde la ley los pide.

### 3. El carné de conducir va a Documents, no a Transport
**Decidido** (Irene, 05/12/2026): en Documents, y **obligatorio si tiene coches**. Lo que sigue explica por qué va en Documents. El apartado "Obligatorio solo si tiene un coche" explica cómo se hace.

El carné es de la **persona**, no del coche: el servicio lo pide en Documents ("Ask for a document": Driver licence, a quién se pide, obligatorio u opcional por rol, la persona escribe la fecha de caducidad). Transport enseña arriba una línea de solo lectura: "Driver licence · from My Documents · Valid until 12/08/2028 · Checked", con un botón a My Documents. Si el servicio no lo pide, la línea no sale.
- Pros: nada repetido; ya tiene revisión por la coordinadora, caducidad, To do, excepciones por persona y la cuadrícula By person (todo construido el 05/12/2026).
- Contras: quien busque el carné en Transport lo encuentra en My Documents (la línea de arriba lo explica y lleva allí).
- La otra opción: una pregunta de ficheros y fecha en cada vehículo (se repite si tiene dos coches) o una tercera hoja solo para el carné (una pantalla más que hacer y sin revisión).

#### Obligatorio solo si tiene un coche
**Decidido, en principio** (Irene, 05/12/2026: "vamos a por la B en principio"). Se usa lo que Documents ya tiene, sin código nuevo:
- En Documents, el Driver licence va como **Required para Educator**. La relief también es Educator, así que también se le pide.
- A la educadora que no tiene coche, el FDC admin (o la coordinadora con la cadena `MASTER_DATA.DOCUMENTS.MANAGE`) se lo quita con la excepción **"Don't ask her"**, en su ficha → Documents.
- Todo lo demás es Documents como está: My Documents, la confirmación, By person, To do y la caducidad.
- Transport solo enseña arriba el estado del carné. Si falta, la línea sale en rojo ("Missing") con el botón a My Documents.
- Pro: no hay nada que construir.
- Contra: hay que mantenerlo a mano. Si una educadora a la que se le quitó compra después un coche, nadie se lo vuelve a pedir, salvo que alguien se acuerde. **Decidido** (Irene, 05/12/2026: "sí, pon el aviso naranja"), sin código nuevo en Documents: si tiene un vehículo activo y el carné está en "Don't ask her", la línea de Transport sale en naranja ("Driver licence not asked of her") para su coordinadora y el Service Admin. No avisa en To do.

Descartadas (05/12/2026):
- (A) Una fila "Anyone with a vehicle in Transport" en "Who gives it". Irene: saldría en todos los documentos para servir a uno solo.
- (C) Opcional en Documents y que avise Transport: dos sitios que no coinciden.

### 4. Caducidades: una pieza del motor, no de Transport
**Decidido** (Irene, 05/12/2026, en el hilo de Other Adults: "Sí, construye"; `base-other-adults.md`, apartado "Decidido", punto 6). La pieza la está construyendo **el hilo de Other Adults** en el motor (diseñador, lista, hoja, papel y una fuente de To do genérica para los maestros con lista). Transport **no** la construye: la usa tal cual cuando le toque. Lo que sigue es lo que se decidió.

Hoy el motor no sabe qué fecha "caduca". Como cada servicio diseña sus preguntas, la caducidad se marca **en la pregunta**: en el diseñador, una pregunta de tipo Date gana "Does it expire?" con tres respuestas, las mismas ideas y palabras que un documento en Documents:
- **No** (como hoy).
- **Yes, on this date** (registro, seguro, una WWC).
- **Yes, a time after this date**: N meses o años (último servicio + 12 meses, fabricación + 10 años, última revisión del veterinario + 12 meses).

Con eso, sin código por maestro:
- **La lista** pinta esa fecha: nada si está bien, naranja "in 11 days" 30 días antes, rojo "overdue since…" cuando ha caducado. En la hoja, igual. En el papel, entre paréntesis.
- **To do** (una sola fuente para todos los maestros con lista: Transport, Animals, Other Adults, Digital Devices). Misma regla que Documents:
  - La educadora: una fila por cosa, naranja 30 días antes y roja al caducar. Botón Open.
  - Sus coordinadoras y el Service Admin: solo lo caducado, **una fila por educadora** ("Sarah Jones: 1 thing expired in Transport"), que abre su Transport. Las assistants y las reliefs que trabajan con ella, nada (no pueden cambiarlo).
  - Lo archivado no avisa. Una fecha opcional vacía no avisa.
- **Car seats: avisan en todo en cuanto están a punto de caducar** (**Decidido**, Irene, 23/12/2026: "si los restrains estan due debe dar aviso en todo. a los diez anos desde la fabricacion por ahora").
  - Caducan 10 años después de la fabricación, "por ahora". Está en el diseño de partida y se cambia en el diseñador.
  - Desde 30 días antes, en naranja: la lista, la hoja, el To do y el Calendar de la educadora (ya estaba), y además el To do de sus coordinadoras y del Service Admin, el botón Transport de su ficha y el aviso de arriba de la ficha.
  - Los coches no cambian: a la coordinadora solo le llega lo caducado.
  - **Readiness** (**Decidido**, Irene, 23/12/2026: "Sí, añádelos"): tarjeta "Car seats in date" en People, un hecho por educadora con alguna silla; vale la peor. Los coches siguen fuera.
- Los 30 días son fijos, como en Documents. En `riskcare` eran configurables por servicio; se quitan por sencillez (si se echan de menos, se añaden en el motor, para todos a la vez).
- Pros: Animals ("vet check due", que quedó fuera de su versión), Other Adults (WWC) y Digital Devices lo tienen gratis; el servicio decide qué avisa.
- Contras: si el servicio quita la pregunta o la caducidad, no hay aviso (es su diseño). Hay que hacer esta pieza una vez en el motor (diseñador, lista, hoja, papel y To do).
- **Es la misma pieza que propone Other Adults** (`base-other-adults.md`, punto 10: casilla "It is an expiry date" en las fechas). Transport añade la tercera respuesta ("a time after this date"), que necesitan el servicio del coche y la fabricación de la silla. Se construye una sola vez en el motor, por quien llegue primero, y vale para los dos.
- Diferencia con el Service Admin de Documents: allí recibe una fila resumen; aquí propongo **una fila por educadora**, porque no hay una pantalla de Transport de todo el servicio a la que llevar un resumen. Con muchas educadoras caducadas serían muchas filas; si molesta, se cambia por un resumen que abra The Team filtrada.

### 5. La lista
**Opción.** Ver el apartado 1. Además:
- Pulsar una fila abre la hoja en una ventana flotante (`FormSheet`, la misma de todo), con Edit y Print / Download PDF.
- Tres puntos: Edit, Print / Download PDF y Archive; en archivados, Restore y Delete. Borrar solo lo archivado (la regla de los registros).
- Archivar un vehículo: sus sillas dejan de enseñarlo en "Used in" y To do deja de avisar. Las sillas no se archivan solas.
- Sin cuadro "Needs you" arriba: cada aviso sale en un solo sitio (To do, `base-todo-aprobaciones.md`). La fecha en color de la lista es el estado de la fila, no otro aviso.
- El número junto a Transport en el menú sale del To do, como en todos.

### 6. Lo que ve la coordinadora desde la ficha
**Opción.**
- En "Her records", la línea Transport deja de decir "Not built yet": "2 vehicles · 4 car seats" y, si algo ha caducado, una etiqueta roja "1 expired".
- Abre la misma pantalla (`/master-data/the-team/<id>/transport`) con "← Sarah Jones" y el aviso de quién puede qué:
  - Coordinadora suya o Service Admin: edita, igual que la educadora.
  - Assistant o relief que trabaja con ella: solo ve, sin Add ni tres puntos.
- Relief educator: en su ficha salen Transport y Digital Devices (no Home, Animals ni Other Adults). En su menú tiene Transport, la misma pantalla.

### 7. Imprimir
**Opción.**
- Desde la hoja de un vehículo o de una silla: esa hoja.
- Botón **Print / Download PDF** arriba en Transport: todas las hojas activas (primero los vehículos, después las sillas), cada una en su página. Es la misma ventana y el mismo código que la ficha.
- Desde la ficha de la educadora: nueva casilla **Transport** en "What do you want to print?" ("2 vehicles and 4 car seats, archived ones left out").
- La hoja del vehículo lleva al final la banda **"Car seats in this vehicle"** (marca, tipo, fabricación, caducidad, montador), útil en una visita o inspección.

### 8. Datos (para cuando se construya, después de Animals)
**Opción.** Dos tablas como la de Animals: `vehicles` y `car_seats` (`id`, `service_id`, `educator_id`, `answers`, archivado, quién y cuándo). "Used in" se guarda en `answers` de la silla como la lista de ids de vehículos (la app comprueba que son de la misma educadora; los vehículos nunca se borran sin archivarse antes). RLS con `can_see_team_member` y `can_edit_team_member`, como Animals. Nada de SQL hasta que toque construir.

## Preguntas para Irene
1. **Contestada** (Irene, 05/12/2026): sillas en lista propia, enlazada con "Used in", como en el boceto.
2. **Contestada** (Irene, 05/12/2026): el carné va en Documents y es obligatorio si tiene coches. Falta elegir cómo (pregunta 7).
3. **Contestada** (Irene, 05/12/2026, en Other Adults): la caducidad en las preguntas de fecha va en el motor, con las tres respuestas. La construye el hilo de Other Adults.
4. **Contestada** con la 3: la coordinadora y el Service Admin solo ven lo caducado, una fila por educadora, como se propuso en el punto 4. Si con muchas educadoras molesta, se cambia en el motor para todos los maestros a la vez.
5. **Contestada** (Irene, 05/12/2026: "me gusta"): las preguntas de partida se quedan como están en el punto 2.
6. **Contestada** (Irene, 05/12/2026): nadie revisa un coche ni una silla nuevos.
7. **Contestada** (Irene, 05/12/2026): la B, "en principio". Es Required para Educator, con "Don't ask her" a quien no tiene coche.

## Construido (05/12/2026)
`npm run typecheck` y `npm run lint` pasan sin errores. Irene ejecutó el SQL de `vehicles` y `car_seats` el 05/12/2026.

**Probado en pantalla** (Claude, 05/12/2026, como Service Admin de Koolanga, con la educadora Adriana):
- Desde su ficha: la línea Transport abre la pantalla, con las dos listas vacías.
- Añadir un coche (Toyota Kluger, TEST-123) con el registro caducado: sale "Added" y la fecha en rojo ("expired 15 days ago").
- Añadir una silla (Britax Graphene) con una foto de prueba y el coche en "Used in":
  - "Used in" ofrecía "Toyota Kluger (TEST-123)";
  - la columna Car seats del coche pasó a 1;
  - la fabricación salía como "01/01/2017 · expires 01/01/2027 · in 27 days".
- En su ficha, la línea dice "1 vehicle · 1 car seat" con la etiqueta "1 expired".
- En To do del Service Admin sale "Adriana: 1 thing expired in Transport", con Open a su Transport. El detalle decía "Expired, or missing at 18", que solo tiene sentido en Other Adults. Se corrigió: ahora dice "Expired: open her Transport", y Other Adults sigue igual.
- Print / Download PDF ofrece "Vehicles (1)" y "Car seats (1)", las dos marcadas. No se mandó a imprimir.
- Archivar el coche: la silla deja de enseñarlo en "Used in". Restore lo devuelve.
- Master Data → Forms → Car seat enseña el diseño de partida.
- El primer intento de guardar dio "An unexpected response was received from the server", justo después de una recarga del servidor de desarrollo. Al recargar la página, guardó bien.
- **Datos de prueba que quedan en Adriana**: el coche TEST-123 (activo) y la silla Britax Graphene. Se pueden archivar y borrar.

**No probado**:
- entrar como educadora (su menú y su To do naranja), como coordinadora o como assistant (solo ver);
- la línea del carné, porque Koolanga no tiene ningún documento "Driver licence";
- el diseñador de Vehicle y Car seat en Platform → Forms;
- abrir y editar una hoja ya guardada;
- el papel impreso.

**Pantallas**
- **Master Data → Transport** (`/master-data/transport`): la educadora, también la relief, ve lo suyo.
- **The Team → su ficha → Transport** (`/master-data/the-team/<id>/transport`): es la misma pantalla.
  - Pueden cambiarla ella, sus coordinadoras y el Service Admin.
  - La assistant y la relief que trabajan con ella solo la ven.
- Las dos rutas usan una sola pieza, `components/transport/transport-screen.tsx`. Muestra, de arriba abajo:
  - el título, con "Print / Download PDF" (marca Vehicles y Car seats);
  - la línea del carné;
  - la lista **Vehicles**;
  - la lista **Car seats**.

  Las dos listas son la lista común de registros: Active | Archived, los tres puntos y la hoja en una ventana.
- La lista de vehículos tiene la columna **Car seats**. No es una pregunta: la cuenta la app con las sillas activas que lo tienen en "Used in".
- `?open=<id>` abre un registro, como cuando se llega desde To do.

**Formularios** (`lib/forms/kinds.ts`)
- Dos tipos nuevos, cada uno con el diseño de partida decidido en el punto 2:
  - `vehicles`, "Vehicle Registration Form";
  - `car_seats`, "Child Restraint Form".
- Cada servicio los cambia en Master Data → Forms. Mientras ni Irene ni el servicio publiquen nada, se usa el diseño de partida.
- Preguntas del sistema:
  - Make and model y Registration number (coche);
  - Brand and model y **Used in** (silla).
- Fechas que caducan, con la pieza de Other Adults:
  - Registration expires y Insurance expires caducan en esa fecha;
  - Last service caduca 12 meses después;
  - Date of manufacture caduca 10 años después.

**Pieza nueva del motor: pregunta enlazada** (la usa "Used in")
- `SystemField.linked`: la pregunta es de varias opciones y sus respuestas son los registros activos de otra lista de la misma persona. Se ven como "Toyota Kluger (ABC-123)", gracias a `ListShape.detailKey`.
- La app rellena las opciones al leer la lista (`fillLinked` en `lib/forms/records.ts`). Al guardar, quita lo que ya no se ofrece (`keepLinkedPicks`).
- Un coche archivado deja de ofrecerse y desaparece de lo que enseña la silla.
- En el diseñador, esa pregunta no tiene "Answers to choose from". En su lugar dice que la app las rellena.
- `RecordListView` tiene la prop nueva `counts`: un número por registro, como columna. Es la columna Car seats.
- Iconos nuevos de la lista: `car` y `armchair`.

**To do** (`lib/todo/providers/list-records.ts`)
- Vehicles y Car seats entran en la misma fuente de fechas que Animals, Other Adults y Digital Devices.
- La educadora tiene una fila por cosa, con Open.
- Sus coordinadoras y el Service Admin ven solo lo rojo, en **una fila por educadora para todo Transport**. Los coches y las sillas van juntos, porque la fila se agrupa por pantalla y no por tipo. Para las demás listas no cambia nada.

**Ficha de la educadora** (`components/people/person-file.tsx`)
- En "Her records", la línea Transport abre su pantalla y dice "2 vehicles · 4 car seats". Si una fecha de algo activo ha caducado, lleva la etiqueta roja "1 expired". También sale para la relief.
- Al imprimir hay una casilla nueva, "Transport (n vehicles and m car seats)": todas las hojas activas, primero los coches.

**Carné de conducir** (`lib/transport/licence.ts`)
- Solo lee Documents; no cambia nada allí.
- Busca el documento del servicio por su nombre ("Driver licence", "Driver's license"…). Si el servicio no lo tiene, la línea no sale.
- Sale para ella, sus coordinadoras y el Service Admin. No sale para la assistant ni la relief que trabajan con ella, que no ven sus documentos.
- Estados:
  - Valid;
  - Expires soon;
  - Expired;
  - Missing (si es obligatorio);
  - Sent back;
  - Waiting to be checked;
  - **Not asked of her** (naranja): tiene un coche activo y el carné está en "Don't ask her". Solo lo ven sus coordinadoras y el Service Admin.

**Lo que falta, a propósito**
- La banda "Car seats in this vehicle" en la hoja del coche y en el papel (punto 1). Por ahora, qué sillas van en cada coche se ve en la columna "Used in" de las sillas y en el número de la lista de coches. **Pendiente**: hacerla si Irene la echa de menos.

**Para probar (Irene, después del SQL)**
1. Como educadora: Master Data → Transport. Añadir un coche, añadir una silla, marcar el coche en "Used in" y ver que la columna Car seats cuenta 1.
2. Archivar el coche: ya no sale en "Used in" de la silla.
3. Poner una fecha de registro pasada: sale en rojo en la lista, en su To do y en el To do de su coordinadora ("1 thing expired in Transport").
4. Desde The Team → su ficha: la línea Transport y la casilla al imprimir.
5. Carné: si el servicio pide "Driver licence", la línea sale arriba. Si se le pone "Don't ask her" y tiene un coche, su coordinadora la ve en naranja.


## Pendiente
- Irene: probar como educadora y como coordinadora. Crear "Driver licence" en Documents para ver la línea del carné.
- La banda "Car seats in this vehicle" en la hoja del coche (ver arriba).
- La RA de transporte y de excursión leerá los coches y las sillas (y si el registro está al día) cuando se hagan los Risk Assessments.
- Qué pasa en la RA con un coche con el registro o el seguro caducado (¿se puede elegir?).
