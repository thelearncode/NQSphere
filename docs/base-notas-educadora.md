# Notas y comunicaciones sobre la educadora (las escribe la coordinadora)

Creado: 19/12/2026 (hilo GENERAL). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga. **Nada está construido ni hay SQL**: solo propuesta y boceto.

Boceto: `docs/mockups/nqsphere-educator-log.html` (http://localhost:4317/nqsphere-educator-log.html). Partes: `#quick` (nota "to clarify"), `#situation`, `#task` (to do para ella), `#email`, `#call`, `#meeting`, `#file` (ficha de la educadora; también `#file-notes`, `#file-contacts`, `#file-todo`), `#educator-todo` (el To do de Sarah), `#headsup` (nueva Compliance Visit), `#assessment` (nuevo Home Assessment), `#todo`, `#educator` (lo que ve Sarah).

## Pedido de Irene (19/12/2026)
- Un sistema para que las **coordinadoras anoten distintos tipos de notas sobre las educadoras** y compartan información con el resto.
- Tiene que **saltar en distintos sitios**: al crear una Compliance Visit, un Home Assessment, etc.
- En la ficha de la educadora, una sección de **Comunicaciones** y otra de **Notas relevantes**. Las notas llevan links a las compliance visits y home assessments; las comunicaciones, meetings, llamadas y **mails enviados desde la app**.
- Como las coordinadoras lo harán a menudo: algo en la **esquina superior derecha** para comunicar: elegir la educadora, decidir si es nota o comunicación y, si es un mail, enviarlo; si es una llamada, anotarla; o **cualquier otra cosa que enviemos a la educadora en el futuro** (por ejemplo el aviso de non-compliance).

## Decidido (Irene, 19/12/2026, tras la primera propuesta)
- **Las notas son para las coordinadoras.** La educadora no las ve.
- **Al empezar una visita deben salir las notas** (no solo las que se marquen para recordar).
- **Hay dos clases de nota más, además de la nota normal**: **situación** (por ejemplo "va a cerrar en junio") y **cosas que se deben aclarar con ella**. Las de aclarar **se pueden marcar y se escribe el outcome**.
- **Todo esto se guarda en Notes.**
- **"Before you go in" enseña solo To clarify abiertas y Situation vigentes** (más el último contacto y la última visita). Las notas normales no salen: están en la ficha (Irene, 19/12/2026: "Sí, solo esas dos").
- (Los Chats no se meten en el registro: no lo pidió Irene; en la primera propuesta Claude lo puso como aviso y sobraba.)

## Decidido (Irene, 20/12/2026)
- **La coordinadora puede crear un to do para la educadora**, que va al To do de la educadora.
- **Desde la ficha de la educadora, la coordinadora ve todos sus to do**: los generados automáticamente y los que ella (u otra coordinadora) ha creado.
- Pidió un boceto de cómo se dan de alta las notas y de cómo se accede a todo desde la ficha (hecho, versión 3 del boceto).

## Qué he mirado (19/12/2026)
- La cabecera ya tiene sitio (`components/app-shell/header-actions.tsx`: campana y foto). No hay icono de mensajes: Chats está en la barra de comunicación.
- Los emails salen ya por `lib/email/notify.ts` y `resend.ts` con el diseño común y el nombre del servicio. `sendEmail` admite `replyTo`.
- Compliance Visits, Home Assessments y Non-compliance **solo existen en el menú**: aún no tienen pantalla en NQSphere. Su diseño está en `base-compliance-visits.md` (de `riskcare`, para consultar, no para copiar).
- La ficha de la educadora ya tiene secciones plegables (`base-the-team.md`, "Diseño de la ficha"), y Meetings, Calendar y To do ya existen.

## Propuesta (Claude, 19/12/2026, versión 2) — Estado: Opción salvo lo Decidido arriba

### 1. Una sola cosa, con dos lecturas
**Un único registro de "entradas" sobre una educadora**, y dos secciones en su ficha que leen del mismo sitio:
- **Notes**: las notas (normal, situación, a aclarar, confidencial).
- **Communications / Contacts**: emails enviados desde la app, llamadas, meetings, **los enlaces a Compliance Visits y Home Assessments** (que se crean solos) y, en el futuro, avisos formales (notice de non-compliance).
- Cada entrada va a una sola de las dos según su tipo. No se escribe nada dos veces.
- **Decidido** (Irene, 20/12/2026: "en contact deben aparecer links a los documentos de compliance visit o home assessments. Cualquiera de ellos porque esos son visitas que se hacen. No se duplica, pero el link debe estar"): **las Compliance Visits y los Home Assessments salen en Contacts, como enlace**, porque son un contacto con ella (una visita que se hace). Se ve el enlace, no una copia: el contenido sigue en la visita o el assessment.

### 2. Las notas: tres clases (Decidido las clases; el resto de detalles, Opción)
- **Note**: una nota normal. Se queda como registro.
- **Situation**: cómo está la educadora ahora ("va a cerrar en junio de 2027", "tiene un bebé en febrero"). **Opción**: lleva una fecha "relevant until" opcional y se mantiene **vigente** hasta que alguien la marca "no longer true" (la antigua se queda en la ficha). Si cambia la situación, se escribe otra nueva.
- **To clarify**: algo que hay que preguntarle ("¿ha arreglado el pestillo?"). Está **Open** hasta que alguien la marca **Clarified** y **escribe el outcome** (qué dijo, qué se acordó). El outcome es obligatorio al marcarla. La nota original y su outcome se quedan en la ficha.
- **Confidential** (casilla, **Decidido**, Irene, 19/12/2026: "Sí, Confidential"): solo la ven el Service Admin y quien la escribió. Las otras coordinadoras de la educadora no. Claude recomienda que **sí**: sin ella, una preocupación delicada (salud, circunstancias personales) pasaría por todas las coordinadoras. Contra: una coordinadora que cubre a otra puede no ver algo importante; el aviso "Confidential" lo deja claro. En "Before you go in" la ven los que tienen derecho a ella.

### 3. Dónde se escribe: botón **Log**, arriba a la derecha
- Junto a la campana, en todas las pantallas, para los que tengan la cadena (coordinadora y Service Admin; la educadora no).
- **Abre un panel lateral**, no una página nueva: no pierdes lo que estabas haciendo (una visita a medias, por ejemplo). Es lo que mejor funciona en el móvil, donde la coordinadora lo hará al salir de una casa.
- Tres pasos en el mismo panel: **1** educadora (ya elegida si vienes de su ficha o de una visita; si no, buscador con las suyas primero y las últimas usadas), **2** qué es (Note, Email, Phone call, Meeting, Other y, más adelante, Notice), **3** los campos de ese tipo. En Note se elige además la clase: Note, Situation o To clarify.
- Botones también dentro de la ficha ("Add note", "Email", "Call", "Log contact"): abren el mismo panel con la educadora puesta.
- **Tipos de contacto**:
  - **Email**: dos modos. "Send from NQSphere" (diseño común y nombre del servicio; **si la educadora contesta, la respuesta va al correo de la coordinadora**, con `replyTo`) o "I sent it from my own mail" (solo se anota). Se guarda copia de lo enviado y si salió bien o falló.
  - **Phone call**: quién llamó, cuándo, resultado (habló, no contestó y dejé mensaje, no contestó), qué se dijo.
  - **Meeting**: cuándo, dónde, qué se habló, y se enlaza a la cita del Calendar si existe.
  - **Other** (mensaje de texto, en persona…): igual que una llamada con una etiqueta libre.
- Todas las entradas pueden llevar un **to do** (para mí o para ella; ver 4 bis) y ficheros o fotos por la subida común (`lib/files`).
- **Lo que la app no puede saber**: una llamada o una charla las escribe la coordinadora.

### 4. Dónde salta
- **Al crear una Compliance Visit o un Home Assessment** (cuando se construyan): arriba, un recuadro **"Before you go in: her notes"**, por este orden: (1) notas **To clarify** abiertas, (2) **Situation** vigentes (y las Confidential que esa persona puede ver), (3) el último contacto y la última visita. Las "to clarify" se pueden **marcar como aclaradas con su outcome allí mismo, durante la visita**. Las aclaradas dejan de salir (siguen en la ficha). Un enlace lleva a "See everything about Sarah". Las notas normales no salen: están en la ficha (**Decidido**, Irene, 19/12/2026). Si una nota normal importa para la visita, se escribe como Situation.
- Es **un componente** que usa cada pantalla con la educadora elegida.
- **Al cerrar la visita o el assessment**, la propia pantalla escribe una línea en Contacts con el enlace ("Compliance visit CV-0005 · signed"). **Solo guarda el enlace y el título, no copia el contenido**: el contenido sigue en la visita, con sus reglas de quién lo lee.
- **Non-compliance (cuando se haga)** — **Decidido** (Irene, 20/12/2026: "non compliance se ve arriba en safety, lo que sí tendrá el non compliance son to do. Cuando lo hagamos esos to do se tienen que añadir a la lista, haciendo referencia al non compliance"): el Non-compliance **ya se ve arriba en la ficha, en Safety**, así que **no lleva enlace propio en Contacts** (se quita la Opción anterior). Lo que sí genera son **to dos**: cuando se construya, esos to dos **se añaden a la lista de la pestaña To do** (y a Everything) con una referencia, con enlace, al Non-compliance que los originó. Es un tercer origen de to do, junto a los "Set by" una coordinadora y los automáticos. **Decidido** (Irene, 20/12/2026: "sí, es verdad, es una entrada en Contacts"): **el aviso de non-compliance enviado a la educadora es una entrada de tipo Notice en Contacts** (con el enlace al Non-compliance). Como es un email de la app, la educadora lo ve en su correo, igual que los demás.
- **To do y Calendar**: un to do (para quien escribe o para la educadora, ver 4 bis) sale en el To do y en el Calendar de quien lo tiene. Una nota "to clarify" abierta avisa en To do el día antes de la visita (reutiliza `lib/todo/providers`).
- **Ficha de la educadora** (boceto `#file`, versión 3; **Decidido**, Irene, 20/12/2026: "Una con pestañas"; cambia lo dicho antes de "dos secciones"): **una sola sección plegable, Follow-up**, con **pestañas** que leen la misma lista: **Everything** (por fecha), **Notes**, **Contacts** y **To do**. Lista común `DataList` (fecha, tipo, qué, quién, quién la ve; ordenar, filtrar y buscar por columna). En la cabecera, un resumen ("6 notes · 4 contacts · 2 to dos open") y los botones **Note, Email, Call, To do for her**, que abren el panel Log con ella ya elegida. Cada pestaña enseña un contador (Notes: "1 to clarify"; To do: "2 open", en rojo si algo vence).
  - **Por qué una sección con pestañas y no tres secciones**: la ficha ya tiene ocho secciones (Contact, Professional, Her team, Documents…); tres más la alargan y lo que importa queda enterrado. Con pestañas, **Everything** responde a "¿qué está pasando con Sarah?" sin abrir nada, y cada pestaña sirve para trabajar un tipo.
  - **Encima de todas las secciones** (lo que no puede esperar): la **Situation** vigente fijada en un recuadro azul (la confidencial solo si quien mira puede verla); los **avisos** que la ficha ya tenía (documentos que caducan…); y una línea que cuenta lo abierto en Follow-up con enlace ("1 note to clarify · 2 to dos open (1 due tomorrow)").
  - **Pestaña To do**: filtro Open / Done / All; cada fila lleva una etiqueta **Set by Helen** o **Automatic** y, la de Helen, Edit y Mark done. La automática lleva un enlace "See in Documents" (o al menú que la genera).
  - Las coordinadoras acceden a todo esto **desde la ficha** y **desde el botón Log**; no hace falta un menú nuevo.

### 4 bis. To do para la educadora (Decidido que existe; el cómo es Opción, Claude, 20/12/2026)

- **Decidido** (Irene, 20/12/2026: "el to do que se le pide necesita que se pueda incluir fotos para demostrar la evidencia… quien hace ese to do tiene que indicar si la foto es obligatoria o no"): **el to do para la educadora admite fotos como evidencia**. Quien lo crea elige **No photo / Photo optional / Photo required**. Con "required", la educadora no puede marcarlo Done hasta añadir al menos una foto; con "optional" puede añadirlas. Las fotos se ven en la ficha (pestaña To do). Boceto: `#task`, `#educator-todo`, `#educator-done`, `#educator-done-photo`. **Pendiente de decidir:** cuántas fotos como máximo, y si se guardan siempre (mismo sistema de ficheros que Documents, `lib/files`) y cuánto tiempo.
**CAMBIO al construir (Claude, 20/12/2026): se hizo una tabla propia, `educator_tasks`, y NO se reutilizaron las Actions.** Motivos: (1) las Actions son del módulo Governance, y esto es módulo Basic: una coordinadora sin Governance no podría ponerlas (y la facturación es por módulos); (2) las fotos obligatorias exigen cambiar la tabla y las funciones `md_action_*`, que son de otro módulo y de las que el repositorio no guarda el SQL; (3) los to dos de Non-compliance (que llegarán después) necesitan guardar de dónde vienen y hoy las Actions solo conocen reunión o decisión. Sigue saliendo en el To do y en el Calendar de la educadora, con la misma apariencia. Lo que sigue es la propuesta original (ya sustituida):

~~Se reutilizan las Actions de Meetings and Decisions, no se crea otra cosa.~~ Ya existen (`lib/meetings/actions.ts`, `saveAction`; `base-reuniones.md`, "Actions"): qué, quién y para cuándo, con fecha; salen en el To do y en el Calendar de esa persona aunque no tenga el menú; ella misma la marca hecha; y se pueden crear sueltas, sin reunión. Una persona del equipo con el menú de Meetings (coordinadora y Service Admin) ya puede asignársela a cualquiera. Mismo concepto, mismo nombre: en el sistema se llama **Action**; en el panel Log pongo "To do for her" (lo que ve Sarah en su To do dice "Set by Helen Clark"). Pendiente de que Irene diga qué nombre quiere.
- **Cómo se da de alta** (boceto `#task`): desde el panel Log, tipo **To do for her**: qué tiene que hacer, detalles (opcional) y fecha. Y dentro de cualquier nota, llamada, email o meeting, el bloque **"Add a to do (optional)"** con "For me / For Sarah" (sustituye a la antigua "fecha de seguimiento": un seguimiento propio es una Action asignada a una misma).
- **Lo que ve Sarah** (`#educator-todo`): una fila más en su To do, con "Set by Helen Clark · by Fri 04/12", botón **Done**, y el hueco en su Calendar. Tendrá que leerse como una instrucción, no como una nota sobre ella (aviso en el panel).
- **Lo que ve la coordinadora**: en la ficha, pestaña **To do** del Follow-up (ver punto 4): sus Actions (abiertas y hechas, con quién la puso) **y** las automáticas. Las hechas se conservan; las automáticas no dejan historial (desaparecen al resolverse, porque To do se calcula, `base-todo-aprobaciones.md`).
- **Las automáticas, cómo**: To do se calcula solo para quien tiene la sesión abierta (`getMyTodos`, `runMenuSources`). Para enseñarlo de otra persona hay dos caminos:
  1. **Primera versión (recomendada)**: enseñar las que la ficha ya calcula como avisos (`file-notices.tsx`: documentos que caducan o por revisar, fechas caducadas, pendientes de aprobar, Home sin rellenar). Sin tocar el motor.
  2. **Después**: que el motor sepa calcular el To do "de otra persona" (sus entradas y su fecha de hoy). Más completo, pero **no está comprobado**: cada fuente lee con la sesión de la coordinadora (RLS), y hay filas que son de quien mira ("N waiting for your approval") y no de la educadora; hay que revisar las fuentes una a una.
- **Por comprobar al construir** (Claude no ha visto esas funciones de la base de datos): que la coordinadora puede leer las Actions de la educadora por RLS, que guardan quién las creó (hoy `readActions` no lo trae) y que `md_action_done` deja marcar hecha a quien no es la asignada (la coordinadora).
- **Quién la ve**: la educadora, el Service Admin y todas las coordinadoras de la educadora (la misma regla de siempre). No es confidencial.

### 5. Quién ve qué
- **Notas**: las ven el Service Admin (`SERVICE.ALL_DATA`) y **todas las coordinadoras de esa educadora** (varias pueden tener la misma, Decidido 04/12/2026: así una cubre a la otra), con la función que ya existe `works_with(educadora, true)`. Las Confidential, solo el Service Admin y quien la escribió.
- **No ven nada**: la assistant y la relief (Decidido 05/12/2026), la educadora (Decidido hoy) ni Irene desde Platform (son datos del servicio).
- **Contactos** (**Opción**, simplificada tras la respuesta de Irene): llamadas y meetings, igual que las notas, solo para coordinadoras. **La única entrada que ve la educadora es el email enviado desde la app** (lo recibió; sale en su perfil como "Emails from my coordinators"). Desaparece la casilla "Sarah can see it too" de la primera propuesta.
- Cada entrada guarda quién la escribió y cuándo. **No se borra**: una errata se corrige y queda la versión anterior (como en Chats y Decisions); si hay que retirarla, la archiva el Service Admin con un motivo. Es un registro de lo que se dijo, no una libreta.
- Aviso en el formulario de nota: escribir hechos, no opiniones, porque una persona puede tener derecho a pedir ver lo que hay escrito sobre ella, aunque la app no se lo enseñe. **Conviene confirmarlo con quien os asesora; Claude no es asesor legal.**

### 6. Qué datos guarda (idea, sin SQL todavía)
Una tabla por servicio con: educadora, tipo y clase (nota, situación, a aclarar…), título, texto, cuándo ocurrió, quién y cuándo la escribió, si es confidencial, estado (open / clarified; current / no longer true), outcome y quién y cuándo lo escribió, "relevant until", fecha de seguimiento (y si se hizo), enlace al registro cuando es una visita o assessment (tipo + id), y, en un email, destinatario y si salió bien. Una segunda tabla guarda las versiones anteriores de lo editado. El SQL va en el chat cuando Irene dé el visto bueno. La regla de quién ve cada fila va en la base de datos (RLS), no solo en la pantalla.

### 7. Módulo y autorizaciones
- Cadena nueva (nombre por decidir, por ejemplo `SERVICE.EDUCATOR_LOG`) para Coordinator y Service Admin. La visibilidad sale de las relaciones ya hechas, sin ajustes aparte.
- **Módulo Basic** (como Documents): si fuera de pago, un servicio sin él perdería el "Before you go in" de las visitas.

## Cosas que cambian respecto a la primera propuesta
- Se quita que la educadora pueda ver notas, llamadas o meetings; solo ve sus emails.
- "Before you go in" ya no depende de marcar "remember": sale lo que está abierto (To clarify) o vigente (Situation).
- Entran las clases Situation y To clarify con outcome.
- La nota Confidential pasa de "segunda vuelta" a esta versión (confirmado por Irene).
- (20/12/2026) Entra el **to do para la educadora** (reutiliza las Actions de Meetings) y la ficha pasa de dos secciones a **una sección Follow-up con pestañas** (Everything, Notes, Contacts, To do).

## Preguntas que siguen abiertas
0. ~~Ficha: una sección con pestañas o secciones separadas.~~ Contestada: una con pestañas (Irene, 20/12/2026).
0b. **Nombre del to do.** El sistema ya llama **Action** a esto (Meetings, Calendar, "Your action"). Irene dice "to do". Propuesta: en el panel y en la ficha, **To do**; en la fila que ve la educadora, "Set by Helen Clark". Si prefieres "Action" en todas partes, se cambia en un sitio. Lo importante es que sea el mismo nombre en todas las pantallas.
0c. **To do automáticos en la ficha: primera versión con los avisos que la ficha ya calcula** (rápido) o esperar a que el motor calcule el To do completo de otra persona (más completo y más trabajo). Recomiendo lo primero.
1. ~~¿Confidential, sí?~~ Contestada: sí (Irene, 19/12/2026).
2. ~~¿Las notas normales deben salir en "Before you go in"?~~ Contestada: no, solo To clarify y Situation (Irene, 19/12/2026).
3. **Nombres.** "Communication" ya es un bloque del menú (Noticeboard, Chats, Helpdesk…). Propuesta: secciones **Notes** y **Contacts** en la ficha, y el botón **Log**. Si Irene prefiere "Communications", se cambia en un sitio.
4. **¿Las citas del Calendar con la educadora** crean sola una entrada en Contacts, o la coordinadora la enlaza a mano? Propuesta: a mano, para no llenar la lista de reuniones de grupo.
5. **Avisar si la educadora no abre un email**: segunda vuelta (necesita el proceso que corre solo y saber si Resend lo da fiable).

## Construido (Claude, 20/12/2026, pedido de Irene: "empieza a construir todo el sistema")

Todo programado, **pero sin SQL ejecutado ni probado en pantalla**: no funciona hasta que Irene ejecute el SQL que va en el chat.
- **Base de datos** (SQL en el chat): tablas `educator_log`, `educator_log_changes` (historial de correcciones) y `educator_tasks`; funciones `el_*`; autorización nueva `MASTER_DATA.EDUCATOR_LOG` (módulo Basic; Service Admin y Coordinator); visibilidad por RLS (educadoras que trabajan con ella o todas con `SERVICE.ALL_DATA`; la nota Confidential solo Service Admin y quien la escribió; la educadora solo ve los emails enviados desde la app y sus propios to dos).
- **Botón Log** arriba a la derecha (`components/educator-log/log-button.tsx`, panel `log-panel.tsx`): educadora, tipo (Note, Situation, To clarify, Email, Phone call, Meeting, Other, To do for her) y campos. Email: enviar desde NQSphere (Reply-To al correo de quien escribe; copia en Contacts) o solo anotarlo. Es una **ventana** (el `Modal` de la app), no un panel lateral como en el boceto: reutiliza lo que ya hay.
- **Ficha de la educadora**: recuadro azul con la Situation vigente + línea con lo abierto, y sección **Follow-up** con pestañas Everything / Notes / Contacts / To do (DataList), con botones Note, Email, Call, To do for her. Cada fila: Clarify / No longer true, Correct, Mark done, Delete, Archive (solo Service Admin). Los avisos automáticos de la ficha salen como filas "Auto" en la pestaña To do (primera versión recomendada).
- **To do para la educadora, con fotos**: elige quien lo pone No photo / Photo optional / Photo required. Ella lo ve en su To do y en su Calendar, y lo marca hecho en `/calendar/my-to-dos` (ventana con fotos; con "required" no se puede cerrar sin foto, y la base de datos lo comprueba también).
- **My profile de la educadora**: sección "Emails from my coordinators" a todo el ancho.
- **"Before you go in"** (`components/educator-log/before-you-go-in.tsx`): hecho, pero **sin engancharlo a ninguna pantalla** (ver Pendiente).

### Cambios tras probarlo (Irene, 20/12/2026) — **Decidido**
1. **Resumen arriba de la ficha**: una línea con lo abierto ("5 situations · 4 notes · 2 to clarify · 3 to do open"). Se enseñan como mucho las dos Situations vigentes más recientes; el resto, en Follow-up.
2. **Cerrar un to do** (coordinadora o educadora, la misma ventana): siempre se escribe el **outcome** (qué se hizo) y se añaden fotos o un fichero (PDF); con Photo required hace falta al menos uno. La base de datos lo comprueba también.
3. **Other es una nota**, no un contacto: un contacto es algo muy concreto (email, llamada, meeting y, cuando se conecten, Notice y los enlaces a visitas).
4. **To clarify tiene su propia pestaña** en Follow-up (Everything, Notes, To clarify, Contacts, To do), y se cierra escribiendo el outcome, como un to do.
5. **El Service Admin ve Follow-up y el botón Log igual que una coordinadora** (con `SERVICE.ALL_DATA`, sin depender de que el rol tenga la cadena `MASTER_DATA.EDUCATOR_LOG`).
6. **Las notas, las situaciones y "other" pueden dejar de aplicar**: se cierran con un check y un texto opcional; no se borran, salen como cerradas (casilla "Show the ones that no longer apply") y no cuentan arriba.

### To do de la educadora en Follow-up (Irene, 21/12/2026) — **Decidido**
La pestaña To do enseña los to dos que ponen las coordinadoras **y todo lo que sale en el To do de la educadora en la app**, de todos los menús, con enlace. Cómo funciona y qué está conectado: `docs/base-todo-aprobaciones.md` ("To do de otra persona"). Los avisos de la ficha que ya dice su To do (documentos y Transport caducados) no se repiten.

### Pestaña Helpdesk en Follow-up (Irene, 21/12/2026) — **Decidido**
Otra pestaña en Follow-up con los **tickets de Helpdesk de esa educadora** (abiertos por defecto; casilla para ver los resueltos). Cada fila abre el ticket en Helpdesk. Solo se ven los que la persona que mira ya puede ver en Helpdesk (su coordinadora, o el Service Admin): los de tipo "service office" no llegan a la coordinadora. **Pendiente:** `helpdesk_list` da el nombre de quien pidió, no su id; se filtra por nombre. Mejor que la lista dé el id.

### Situation con fecha (Irene, 21/12/2026) — **Decidido**
Cuando una Situation tiene "Matters until", al pasar esa fecha deja de fijarse arriba de la ficha, pero **no se cierra sola**: a quien la escribió le sale un **to do** en su To do (Calendar): "Confirm it is over: <situation>" con un enlace a la ficha de la educadora. Se cierra con el check "No longer applies" (texto opcional). Mientras tanto sigue abierta en Follow-up con el estado "Date passed: confirm". Se calcula al leer (sin tabla ni SQL nuevos). Lo archivado o cerrado deja de salir en el To do.

### Pendiente de engancharlo (Irene, 20/12/2026)
Cuando se construyan, hay que **enganchar al registro**:
1. **Non-compliance**: sus to dos (se crean con `educator_tasks.source_label` y `source_href`, y salen solos en la pestaña To do con enlace al Non-compliance) y el aviso enviado como entrada **Notice** en Contacts (`kind = notice`, con `link_label` / `link_href`).
2. **Compliance Visits** (y otras visitas): al cerrarse, una entrada **Link** en Contacts (`kind = link`) con el título y el enlace, sin copiar el contenido; y poner `<BeforeYouGoIn>` arriba de la pantalla de nueva visita.
3. **Home Assessments**: lo mismo que las visitas.
La tabla ya admite `notice` y `link`; falta una función que los escriba desde esas pantallas (se hará con ellas).

### Otras cosas que quedan
- Editar un to do ya enviado (hoy se borra y se crea otro).
- Aviso por email a la educadora cuando se le pone un to do (hoy solo le sale en el To do y el Calendar).
- Aviso si un email no se abre (segunda vuelta).
- Las citas del Calendar con la educadora no crean solas una entrada en Contacts.
- Los to dos automáticos solo son los avisos que ya calcula la ficha; el motor "To do de otra persona" queda para después.

## Qué se probó y qué no
- Boceto visto en pantalla (versión 3, 20/12/2026, a 1536 × 864): `#file`, `#file-todo`, `#task` y `#educator-todo`; sin errores en la consola. En la versión 2: `#headsup` y `#situation`; en la 1: `#email` y `#quick`.
- Sin comprobar a mano: `#file-notes`, `#file-contacts`, `#call`, `#meeting`, `#assessment`, `#todo` y `#educator`, aunque usan las mismas piezas. Las pestañas se cambian por enlace (`#file-notes`…); no probé hacer clic en ellas.
- **Código no tocado**; solo he leído `lib/todo/*`, `lib/menu/sources.ts`, `lib/meetings/actions.ts` y `components/people/file-notices.tsx`. Lo dicho de las Actions (asignar a cualquiera, marcar hecha sin el menú) sale de los comentarios y del código de la app, no de la base de datos.
- **Código del 20/12/2026**: `npm run typecheck` y `npm run lint` sin errores. **No probado**: el SQL (Irene lo ejecuta), las pantallas (la app pide login y las tablas no existen aún), el envío de emails, la subida de fotos, los permisos por RLS, ni el aspecto en móvil. No se ejecutó `next build`.

## Pendiente
- Que Irene conteste las preguntas y diga qué pasa a Decidido.
- Si se aprueba: primero **Log + Follow-up en la ficha (con To do for her) + email** (no dependen de nada más). Después el "Before you go in" y el enlace automático, que esperan a que se construyan Compliance Visits y Home Assessments.
