# Reports: un menú con los informes que cada persona puede ver

Boceto: http://localhost:4317/nqsphere-reports.html (partes `#list`, `#coordinator`, `#report`, `#report-coordinator`).

## Lo que pidió Irene (05/12/2026)

"creo que voy a necesitar un menu Reports para coordinadores y fdc admin. algunos será para los dos roles, otros solo para admin. por ejemplo, un report sería todos los digital devices de todas las educadoras […] la idea es tener una lista con los reports disponibles para los que tienen autorización".

## Propuesta de Claude

**Estado: Decidido el sitio y el formato** (Irene, 05/12/2026: "me gusta que este antes de analytics y me gusta el formato. construye."). Lo demás de esta sección es Opción de Claude, ya construida (ver "Construido").

### Dónde va
- Una entrada suelta **Reports** al final del menú, bajo la línea, **antes de Analytics** (Decidido). No va dentro de ningún bloque porque un informe puede cruzar varios (por ejemplo, niños + educadoras + documentos).
- Solo la ve quien tiene al menos un informe autorizado. La educadora, la familia y el assistant no la ven.
- Alternativa: juntar Reports y Analytics en una sola entrada con dos pestañas (Lists y Charts). Pros: una entrada menos en el menú. Contras: son cosas distintas (una lista para mirar o exportar; unos gráficos), y mezclarlas complica los permisos.

### La pantalla Reports
- La lista común (`components/list/data-list.tsx`), con una fila por informe: Report (nombre y una línea de qué contiene), Area (el bloque, con su color) y **Who can see it** ("Coordinators and FDC admin" o "FDC admin only"). La coordinadora no ve esa columna: solo le salen los suyos.
- Al abrir uno: título, unas cifras arriba, la lista común (ordenar, filtrar y buscar), **Export (Excel)** y **Print**, y en cada fila un enlace a la ficha de donde sale el dato.

### Cómo se decide quién ve cada informe
- Cada informe tiene **su propio código** (por ejemplo, `REPORTS.DIGITAL_DEVICES`), que se da a los roles en Roles and Authorizations, como cualquier otra pantalla. Lo de "para los dos roles o solo para admin" se decide ahí, sin tocar código.
- **Quién lo decide: solo Irene, por ahora** (Decidido, Irene, 05/12/2026: "ok 1 por ahora"). Irene da los códigos de los informes a los roles en Roles and Authorizations, y vale para todos los servicios. El FDC admin no decide quién ve cada informe: solo da roles a las personas en The Team, como dice `base-usuarios-autorizaciones.md`. La columna "Who can see it" solo informa. Quedan para cuando un servicio lo pida:
  - Que el FDC admin dé o quite informes sueltos a una persona desde su ficha (excepciones solo de códigos de informes).
  - Que el FDC admin elija qué roles ven cada informe en su servicio, desde la columna "Who can see it". Es la más clara para él, pero habría dos sitios que deciden permisos, y hay que cambiar en Supabase la función que calcula qué puede abrir cada persona.
- Si el informe es de un módulo que el servicio no tiene contratado, no sale.
- **Un solo informe para todos los roles, con distinto alcance**: la coordinadora ve solo sus educadoras (`team_links`) y el FDC admin todo el servicio (`SERVICE.ALL_DATA`). Es la misma regla de datos que ya usa la app. No se hace un informe por rol.
- Los informes viven en un registro en el código (como el menú y los proveedores de To do): cada informe nuevo es una pieza que se añade, sin tocar la pantalla Reports.

### Ejemplos del boceto (no son una lista cerrada)
- Master Data: Digital devices, Animals in the homes, Vehicles and car seats, Other adults in the homes, Children by educator, Team documents expiring.
- Care: Children with medical needs.
- Safety: Risk assessments due, Home assessments this year, Incidents (solo admin).
- People: Training and first aid (solo admin).
- Governance: Staff record (solo admin).

## Cosas a tener en cuenta (Claude, 05/12/2026)

- **Digital Devices**: `base-digital-devices.md` (pregunta 5) ya dejó la lista de todos los aparatos "más adelante como informe". Reports es justo ese sitio. Pero `base-menu-basico.md` dice que el Digital Devices de la coordinadora es "la lista de los aparatos de todas sus educadoras". Las dos cosas no encajan: hay que decidir cuál vale.
- **Regla para no repetir pantallas**: un informe es solo lectura, para mirar, cruzar o exportar. Si la persona necesita trabajar sobre la lista (aprobar, editar), eso va en la pantalla del menú, no en Reports.
- **Nombre**: en Child Learning hay un menú "Reporting" (informes para las familias). "Reports" y "Reporting" pueden confundirse. Si molesta, otra opción es llamarlo "Registers" o "Lists".

## Construido (05/12/2026)

- **Menú**: entrada `Reports` (`/reports`) al final, antes de Analytics (`lib/menu/definition.ts`).
- **Códigos** (Opción de Claude): `REPORTS.VIEW` abre la entrada, y cada informe tiene el suyo detrás, `REPORTS.VIEW.<INFORME>`. Así en Roles and Authorizations salen juntos, el de cada informe justo debajo de "Reports", como las acciones de una pantalla. Hay que dar los dos: `REPORTS.VIEW` y el de cada informe. Alternativa: que la entrada salga sola con cualquier código de informe (un código menos que dar, pero cambia cómo funciona el menú, que hoy es una entrada = un código).
- **Registro**: `lib/reports/registry.ts` (nombre, descripción, área, icono y código de cada informe) y `lib/reports/data.tsx` (los datos de cada uno).
- **Pantalla Reports** (`app/(app)/reports/page.tsx`): la lista común con Report, Area y Who can see it. Esa última columna solo la ve quien ve todo el servicio (`SERVICE.ALL_DATA`), y dice los roles que tienen el código.
- **Cada informe** (`app/(app)/reports/[slug]/page.tsx`): cifras arriba, "Covers: The whole service" o "Your educators only", y la lista común con **Export to Excel** y **Print**.
- **Export y Print son de la lista común** (`components/list/data-list.tsx`, propiedad `output`; `components/list/list-output.ts`): sacan lo que la lista enseña en ese momento (filtros, búsqueda y orden). Export es un fichero `.csv` que Excel abre tal cual; Print es una hoja apaisada hecha para papel (o PDF) con el servicio, a quién cubre, la hora de los datos y los filtros puestos. Cualquier otra lista puede usarlos.
- **Alcance**: la misma función que la pantalla Documents (`peopleICheck`): todo el equipo con `SERVICE.ALL_DATA`; si no, las educadoras que coordina. Un informe nunca enseña más que las pantallas.
- **Primeros informes, con datos que ya existen** (Digital devices no tiene tabla todavía: se construye después de Animals):
  1. **Team documents** (`REPORTS.VIEW.TEAM_DOCUMENTS`): una fila por documento pedido a cada persona. Columnas: Person, Roles, Document, Asked as, Status, Expires, Number. Mismos estados que la ficha (Valid, Expires soon, Expired, Missing, Sent back, Waiting to be checked).
  2. **Who works with whom** (`REPORTS.VIEW.TEAM_LINKS`): una fila por relación. Columnas: Educator, Works as, Person, From, Until, Status (Current, Starts later, Ended). Es la versión en lista (exportable) de la cuadrícula de The Team.
- Propuesta de reparto (SQL en el chat): el FDC admin, los dos; la coordinadora, solo Team documents.

- SQL de los códigos ejecutado por Irene (05/12/2026): Service Admin tiene los dos informes; Coordinator, solo Team documents.
- **Probado en pantalla como FDC admin (05/12/2026)**:
  - La lista de Reports, con "Who can see it" ("Service Admin, Coordinator" y "Service Admin").
  - Team documents: 6 personas y 8 documentos. Filtrar por Status = Missing y ordenar por Person de la Z a la A. Con eso, Export sacó solo esas 7 filas en ese orden, y Print sacó la hoja con el servicio, la hora de los datos, el filtro y el orden (sin abrir el diálogo de impresión).
  - Who works with whom: 2 relaciones.
  - El enlace "← Reports" vuelve a la lista.
- **La hoja impresa no lleva la cabecera ni el pie del navegador** (Irene, 05/12/2026: "no quiero ni la web abajo ni la extra cabecera arriba del todo"). Se hace igual que en los formularios (`base-hojas-pdf.md`): la página no tiene margen, así el navegador no tiene sitio para poner la fecha, la dirección ni el número de página, y una fila vacía arriba y abajo de cada página hace de margen.
- Arreglado al probar: "Who can see it" se leía con la clave de servicio, que no tiene permiso en `role_authorizations`. Ahora se lee con la sesión, que cualquiera con sesión puede leer.

- **Probado en pantalla como coordinadora (Helen, 05/12/2026):**
  - En Reports solo le sale Team documents, sin la columna "Who can see it".
  - Team documents dice "Covers: Your educators only" y solo enseña a Adriana (3 documentos).
  - `/reports/who-works-with-whom` le da "Page not found".

## Excel con todas las columnas y columnas a elegir (05/12/2026, hilo Digital Devices)
- **Decidido** (Irene, 05/12/2026): "en el csv deberían bajarse todos los campos de la tabla. Todos. Entiendo que al imprimir no se pueda, pero en el Excel pon todos".
  - **Construido**: la lista común admite columnas **solo para Excel** (`exportOnly`): no se ven ni se imprimen, pero Export to Excel las saca. Las filas son las mismas que enseña la lista (filtros, búsqueda y orden). Print sigue sacando lo que se ve.
  - Digital devices: el Excel lleva las 11 columnas de la lista y además todas las preguntas del formulario del servicio (también las declaraciones, "Agreed"), Conditions of use, Last decision by, Decision comment y Archived by. Probado (05/12/2026): 3 aparatos, 31 columnas en el fichero, y la lista sigue con 11.
  - **Vale para cada informe** (Irene, 05/12/2026: "la idea es que cada report ofrezca esto"). Regla escrita en `lib/reports/registry.ts`: cada informe da **todos** sus datos; lo que la lista no enseña va como columna oculta.
  - Team documents: el Excel añade Issued on, Files, Uploaded by, Uploaded on, Checked by, Checked on, New one waiting since y Sent back because. Probado (05/12/2026, como Helen): 7 columnas en la lista y 15 en el fichero.
  - Who works with whom: el Excel añade Educator's roles y Person's roles. Sin probar en pantalla: Helen no tiene ese informe.
- **Columnas a elegir** (Irene, 05/12/2026: "¿qué nos costaría añadir la configuración de las columnas que se ven en el report? Que salgan todas (las que aparecerán en el csv) y que se seleccionen las que se ven en la lista y las que se imprimirán… sería igual con cada report").
  - **Decidido** (Irene, 05/12/2026, a las dos preguntas de Claude): **una sola casilla "Show"** por columna (lo que se ve es lo que se imprime; el Excel siempre lleva todas) y se guarda **en el usuario** (lo encuentra igual en cualquier ordenador).
  - **Construido**: botón **Columns** junto a Export y Print, en todos los informes (va en la lista común: cualquier lista con `output` lo puede tener). Salen todas las columnas del Excel; las de siempre vienen marcadas. **Usual columns** vuelve a las de siempre. Se guarda solo lo que la persona cambia: si un informe gana columnas (por ejemplo, una pregunta nueva en el formulario), salen con su elección de siempre. Tabla `list_columns` (persona, lista, elección), cada persona solo la suya. Código: `lib/list/columns.ts` y `lib/list/column-actions.ts`.
  - Probado (05/12/2026, antes del SQL): el informe carga, el botón abre la ventana con las 31 columnas (11 marcadas), y Save sin la tabla da "Could not save" sin romper nada. Irene ejecutó el SQL de `list_columns` el mismo día. **Probado como Helen en Digital devices** (05/12/2026):
    - Quitar Roles y Sent on, y añadir Serial number or IMEI: la lista cambia al guardar y sigue igual al recargar.
    - Print saca las mismas columnas que la lista; Export to Excel sigue llevándolas todas.
    - Usual columns vuelve a las 11 de siempre, también al recargar.
- **Orden de las columnas** (Irene, 05/12/2026: "ya veo que se pueden elegir las columnas, pero no el orden"; vale para todos los informes).
  - **Construido**: en la ventana Columns, cada columna tiene dos flechas (subir y bajar). El orden vale para la lista, para Print y para Export to Excel (el Excel lleva todas las columnas, en ese orden). Se guarda en el usuario junto con las casillas; Usual columns vuelve también al orden de siempre. Si el informe gana columnas, salen al final de las que la persona colocó. No hizo falta SQL: la misma tabla `list_columns` guarda el orden. Código: `lib/list/column-choice.ts`.
  - Por qué flechas y no arrastrar: son más sencillas, funcionan igual con ratón, con el dedo y con teclado, y no añaden ninguna librería. Con 31 columnas, mover una lejos lleva varios clics; si molesta, se puede añadir arrastrar después.
  - **Probado como Helen** (05/12/2026):
    - Digital devices: Approval primero, Serial number or IMEI tercero y Roles quitada. Al guardar y al recargar, la lista sale en ese orden; Print, igual; el Excel lleva todas las columnas en ese orden (Roles incluida).
    - Usual columns vuelve al orden y a las columnas de siempre, también al recargar.
    - Team documents: bajar Person una posición cambia la lista; Usual columns la deja como estaba.
  - No probado: Who works with whom (Helen no lo ve), el aspecto de la ventana en pantalla grande (el panel del navegador era demasiado pequeño para una captura útil) y la elección guardada antes de que existiera el orden. El código la sigue leyendo, pero ya no queda ninguna guardada: las dos pruebas acabaron con Usual columns.

## Children y Parents and contacts (05/12/2026, hilo "Master Data – Children and Parents")
- Pedido por Irene (05/12/2026): "me puedes añadir dos reports más? uno para los padres y otro para los niños".
- **Construido** en código (`lib/reports/registry.ts` y `lib/reports/data.tsx`). Leen lo mismo que las pantallas Children y Parents, así que no enseñan más que ellas: el Service Admin, todos los niños; la coordinadora, los de sus educadoras.
- **Children** (`REPORTS.VIEW.CHILDREN`): una fila por niño.
  - En la lista: Child, Date of birth, Age, Status, Educators, Days, Parents and guardians, Emergency contacts (con teléfono), Must not collect (en rojo) y Documents it needs (las cuatro casillas del niño).
  - Solo en Excel: Can collect, el porqué de Must not collect, Cared for by entero (educadora, días, horas y fechas), Started, Last day y todas las preguntas del Child Registration Form del servicio.
  - Cifras: niños, active, starting, leaving, sin educadora, sin emergency contact y los que necesitan un documento. Solo en Excel también "Needed since".
- **Parents and contacts** (`REPORTS.VIEW.PARENTS`): una fila por adulto y niño.
  - En la lista: Person, Child, Child's status, Relationship, las seis casillas, Must not collect, Phone y App.
  - Solo en Excel: Email, Lives with the child, el porqué de Must not collect, el último día del niño, desde cuándo está en la app o invitado, y todas las preguntas del Parent Registration Form.
  - Cifras: personas, parents and guardians, in the app, invitados sin aceptar, padres que no están en la app y Must not collect.
- **Opción** (de Claude): una fila por adulto y niño, no una por adulto. Las casillas son de cada niño: la misma madre puede ser emergency contact de un hijo y no de otro. Una madre con dos hijos sale dos veces; para ver cada adulto una sola vez ya está la pantalla Parents.
- **Propuesta de reparto** (SQL en el chat, pendiente de ejecutar): Service Admin y coordinadora, los dos.
- **Probado**: typecheck y lint. **No probado**: nada en pantalla.

## Pendiente
- Abrir de verdad el fichero exportado en Excel, y la hoja impresa en papel o en PDF.
- **Digital devices**: **construido** en código el 05/12/2026 (hilo "Master Data – Digital Devices"; `REPORTS.VIEW.DIGITAL_DEVICES`, SQL en el chat, pendiente de ejecutar y sin probar en pantalla). Lo de abajo es la historia. **Decidido** que se hace (Irene, 05/12/2026: "un report… para dar todos los digital devices que se han dado de alta, con los datos básicos, el estado y cuándo se aprobó"). Las columnas propuestas están en `base-digital-devices.md`, punto 11. El ejemplo `#report` del boceto de Reports se puso al día el 05/12/2026 (hilo Digital Devices): solo aparatos autorizados o del servicio; los estados Waiting, Approved, Changes requested y Rejected; y las columnas Approved by, Approved on, Sent on y Active.
- Qué otros informes hacen falta primero, y cuáles son solo para el FDC admin.
- ~~Decidir la contradicción de Digital Devices de arriba~~. Resuelta (Irene, 05/12/2026, en `base-digital-devices.md`): Digital Devices en el menú es solo para los aparatos de cada persona, y la lista de todos es este informe.
- Opción abierta: si basta con un código por informe para que salga la entrada del menú (ver "Códigos").
