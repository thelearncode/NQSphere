# base-documentos — tipos de documento (Master Data y Service Data), My Documents y su caducidad

Última actualización: 07/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude y se aplica de forma provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 07/11/2026)
- Al dar de alta un tipo de documento hay dos cosas distintas sobre la caducidad, y no se anulan entre sí:
  - **Set document expiration**: la fecha de caducidad se calcula sola a partir de la fecha de expedición más un periodo (meses o años).
  - **Expiration date is compulsory**: el documento tiene que tener fecha de caducidad.
- Si Set document expiration NO está marcado, la fecha de caducidad la escriben las educadoras (y el resto de personas que suben el documento).
- Si está marcado con un periodo, se calcula sola.
- En My Documents, cuando la caducidad la escribe la persona: "Expires on" es obligatoria y "Date issued" queda opcional (respuesta de Irene a la propuesta de Claude).
- Un tipo sin ninguna de las dos casillas deja la fecha de caducidad opcional: la persona la escribe si el documento la tiene. Ya no existe un "Does not expire" aparte (Irene, 07/11/2026, "Sí, confirmado"). Los tipos que ya existían y no caducaban quedan así.

## Opción (provisional, hasta que Irene lo confirme)
- Columna nueva `expiry_required` (boolean, por defecto false) en `service_documents` y `master_documents` (SQL `migration_service_documents_expiry_required.sql`). `master_documents_load` la copia a los servicios nuevos.
- Con Set document expiration marcado y Compulsory marcado a la vez no cambia nada: la fecha ya está siempre (se pide la fecha de expedición). Las dos casillas son independientes y se pueden marcar juntas.
- El texto de la lista Expiration muestra "Expiry date written by the person (optional)" o "(compulsory)". Un documento sin fecha escrita sigue sin caducar y sin alertas.
- En la ficha de la persona (`educator_documents`): un documento con fecha escrita guarda `expires = true`, sin periodo (`expiry_value` y `expiry_unit` nulos) y la fecha en `expires_on`. El CHECK se relaja para permitirlo. Así las alertas, estados (Expired, Expires soon), archivado de versiones antiguas y listas funcionan igual que con la fecha calculada.
- Si el tipo cambia, el trigger que copia el cambio a los documentos ya subidos nunca borra una fecha escrita por la persona. De calculada a escrita, la fecha que había se queda como fecha escrita. De escrita a calculada, se recalcula desde la fecha de expedición (sin ella queda "Date missing"). Un tipo que pasa a Compulsory marca los documentos sin fecha como "Add expiry date".
- Validación (To validate): con fecha calculada el responsable corrige solo la fecha de expedición, como hasta ahora. Con fecha escrita corrige también la fecha de caducidad (en un documento que ya expira es obligatoria).
- La fecha de caducidad escrita no puede ser anterior a la de expedición (si hay las dos).
- Alerta "Issue date missing" pasa a "Date missing" (puede faltar la de expedición o la de caducidad). Estado de la lista: "Add issue date" (calculada) o "Add expiry date" (escrita).
- Mientras no se ejecute el SQL, las pantallas de las educadoras siguen funcionando (leen sin la columna nueva); la pantalla de Service Data > Documents y la de Master Data muestran el aviso de migración pendiente.

## Pendiente
- Confirmar que Compulsory + Set document expiration marcados a la vez debe permitirse (hoy sí, sin efecto extra).
- Los tipos existentes que no caducaban pasan a "fecha opcional". No se les avisa a las personas.
- Los documentos ya subidos de un tipo que se marca Compulsory y no tienen fecha pasan a "Add expiry date" (alerta naranja) hasta que la persona la escriba.

## NQSphere: Documents y My Documents (04/12/2026, hilo "Master Data – Documents")

> **Decidido** (Irene, 08/12/2026): First aid y los demás certificados de cursos van en **Training** (`base-training.md`). Un servicio sin el módulo People puede pedirlos aquí como un documento más.

Lo de arriba (07/11/2026) son las reglas de caducidad de `riskcare`; siguen valiendo. Lo decidido en The Team (`base-the-team.md`, "Respuestas de Irene", puntos 11 a 13): los documentos son del módulo **Basic**; My Documents va en Master Data; lo subido se tiene que **confirmar**, y lo confirma cualquier coordinadora que tenga a esa educadora o el Service Admin.

### Propuesta de Claude (04/12/2026)
**Estado: Decidido** (Irene, 05/12/2026: "me encanta la propuesta… puedes seguir"). Boceto: `docs/mockups/nqsphere-documents.html` (http://localhost:4317/nqsphere-documents.html). Sustituye las vistas `#documents` y `#my-documents` del boceto de The Team.

**Una sola pantalla Documents para quien revisa** (`/master-data/documents`), con tres pestañas:
- **To check**: lo subido que espera revisión (persona, documento, cuándo y si sustituye a otro). "Check" abre una ventana con el fichero a la izquierda y, a la derecha, el número y las fechas (se pueden corregir) y dos botones: **Confirm** y **Send back** (con el motivo, obligatorio). Mientras el nuevo no se confirma, el anterior sigue contando.
- **By person**: una tabla personas × documentos con un icono por casilla (válido, caduca en 30 días o menos, falta o caducado, por revisar, opcional sin subir, no se le pide). Filtro por rol y "Only people with something to fix". "Open" lleva a la persona en The Team.
- **What we ask for**: la lista de documentos del servicio. Solo la cambia quien gestiona el equipo.
- La **coordinadora** usa la misma pantalla, solo con sus educadoras y sin "What we ask for". Los documentos de coordinadoras y assistants los revisa solo el Service Admin.

**Pedir un documento** ("Ask for a document"): nombre, qué subir (texto de ayuda), a quién se pide (roles del equipo; puede no marcarse ninguno: entonces solo a quien se le pida una a una; la casilla "Not relief educators" se quitó el 05/12, ver "Excepciones por persona"), Required u Optional, caducidad y "Ask for the document number" (por ejemplo, el número de la WWC).
- **Caducidad, una sola elección de tres** en lugar de las dos casillas del 07/11. Dice lo mismo que lo decidido:
  1. No caduca, o la persona escribe la fecha si la tiene (= ninguna casilla).
  2. La persona siempre escribe la fecha de caducidad (= "Expiration date is compulsory").
  3. Caduca un tiempo fijo después de la fecha de expedición (= "Set document expiration"; marcar las dos casillas era lo mismo).
- **Required**: si falta o caduca, sale en rojo en To do. **Optional**: se puede subir; nadie recibe avisos.
- Dejar de pedir uno ("Stop asking for it"; desde el 06/12/2026, "Archive") no borra lo ya subido.

**My Documents** (`/master-data/my-documents`, igual para todos los roles): lo que el servicio le pide a esa persona, con su estado (falta, por revisar, devuelto con el motivo, válido hasta…, caduca pronto, caducado) y un botón (Upload, Upload the new one, Replace, Upload again). Abajo, "Other documents" para papeles que no se piden (un curso, por ejemplo); también se revisan.
- **Subir**: uno o varios ficheros (PDF o imagen, por ejemplo la cara y el dorso), la fecha de expedición o de caducidad según el tipo, y el número si se pide. Mientras nadie lo revisa, la persona lo puede retirar ("Withdraw").
- La misma lista sale en la tarjeta Documents de la ficha de la persona en The Team. Desde ahí, quien revisa puede **subir un documento por la persona** (por ejemplo, una copia en papel): cuenta como revisado por quien lo sube.

**To do** (calculado, como el resto):
- La persona: una fila por documento (naranja 30 días antes de caducar; rojo caducado, falta si es obligatorio, o devuelto).
- Quien revisa: una fila resumen "N documents to check" (roja si el más antiguo lleva 3 días o más, como Approvals).
- La coordinadora: una fila por documento obligatorio que falta o ha caducado de sus educadoras. El Service Admin: una fila resumen de todo el equipo ("2 people with missing or expired documents").

**Ficheros**: el almacén privado `form-files` de `lib/forms` (la primera carpeta es el servicio), con enlaces firmados desde el servidor. Se guarda el historial: cada subida es una fila; la vigente es la última confirmada.

**Códigos** (SQL al construir): `PEOPLE.MY_DOCUMENTS` pasa a `MASTER_DATA.MY_DOCUMENTS`; `PEOPLE.DOCUMENTS` pasa a `MASTER_DATA.DOCUMENTS` (abrir Documents y revisar lo de las personas que ve); nuevo `MASTER_DATA.DOCUMENTS.MANAGE` (cambiar "What we ask for" y revisar a todo el equipo). Los tres, módulo Basic.

### Preguntas para Irene (04/12/2026)
1. **Dónde va Documents en el menú**. Claude recomienda **A**.
   - A, en Master Data, justo debajo de The Team. Pros: Basic, al lado del equipo, fácil de encontrar para la coordinadora. Contra: una entrada más en Master Data.
   - B, sin entrada propia: una pestaña dentro de The Team. Pros: menú más corto. Contra: menos visible, y "What we ask for" queda escondido.
   - C, en People (como hoy). Contra: People se factura aparte y los documentos son Basic.
2. **Dónde se confirma**. Claude recomienda **en Documents > To check, con su fila en To do**, y no en la bandeja Approvals. Pros: revisar un documento es mirar el fichero y corregir fechas, que es otra pantalla; el estado y quién lo revisó quedan en el propio documento. Contra: la coordinadora tiene dos sitios (Approvals para RA y demás, Documents para documentos); los dos le salen en To do.
3. **Caducidad**: ¿vale una elección de tres en lugar de las dos casillas (mismas reglas)?
4. **Documentos de coordinadoras y assistants**: ¿los revisa solo el Service Admin?
5. **Lista de partida**: Claude recomienda que cada servicio empiece **vacío** y añada lo suyo (son pocos y la ventana es rápida). La otra opción es una lista base de NQSphere que mantiene Irene en Platform y se copia al servicio (más trabajo ahora).
6. **Subir por otra persona** (admin o coordinadora, desde la ficha): ¿vale, contando como ya revisado?

### Respuestas de Irene (05/12/2026)
- Aprueba la propuesta ("me encanta"). Las preguntas 1 a 4 no las contestó una a una: Claude aplica lo que recomendó (Documents en Master Data debajo de The Team; se confirma en Documents > To check, no en Approvals; caducidad como una elección de tres; lo de coordinadoras y assistants lo revisa el Service Admin). **Opción** hasta que Irene lo confirme.
- **Decidido**, pregunta 5: hay una **lista de partida**, como en `riskcare` ("ya la teníamos"). La mantiene Irene en Platform → Documents y cada servicio la copia.
- **Decidido**, pregunta 6: el admin o la coordinadora pueden **subir documentos de otra persona**, y cuentan como revisados.
- **Decidido**: quién cambia "What we ask for" es **una cadena aparte** (`MASTER_DATA.DOCUMENTS.MANAGE`), porque unos servicios lo dejarán a sus coordinadoras y otros no.
  - Cómo se da hoy: los roles son los mismos para todos los servicios (paquetes que pone Irene). El Service Admin la lleva en su paquete. Para que las coordinadoras de **un** servicio la tengan, Irene se la da a cada una como excepción (Platform → Users). Si un día muchos servicios quieren cosas distintas, hará falta que cada servicio tenga sus propios paquetes (no existe todavía).
  - Esta cadena solo deja cambiar la lista. Revisar a todo el equipo va con `SERVICE.ALL_DATA`; una coordinadora con la cadena cambia la lista, pero sigue revisando solo a sus educadoras.

### Construido (05/12/2026), sin probar con datos
SQL dado en el chat. Typecheck y lint limpios. Sin probar en pantalla (Claude no tiene sesión en la app).
- **Tablas**: `document_types` (la lista; `service_id` vacío = la lista de NQSphere; `base_id` = de qué documento de la lista de NQSphere se copió) y `team_documents` (cada subida es una fila: el historial; la vigente es la última confirmada).
- **Quién hace qué** (la base de datos lo comprueba):
  - `can_check_documents_of(persona)`: tener `MASTER_DATA.DOCUMENTS` y, o bien `SERVICE.ALL_DATA` (todo el equipo), o bien ser su coordinadora (`works_with`). Solo personas no archivadas del servicio.
  - Ver los documentos de una persona: ella misma o quien puede revisarlos. Las assistants y las relief no los ven.
  - Subir: la persona, los suyos (`MASTER_DATA.MY_DOCUMENTS`; quedan "to check"); o quien puede revisarla (quedan confirmados a su nombre). Retirar: la persona, mientras nadie lo haya revisado.
  - Revisar: solo con la función `check_team_document` (Confirm, con las fechas y el número corregidos; o Send back con motivo).
  - La lista del servicio: `MASTER_DATA.DOCUMENTS.MANAGE`. La de NQSphere: `PLATFORM.DOCUMENTS.MANAGE` (Master Admin). ~~Nada se borra: "Stop asking for it" la archiva, y "Ask for it again" la recupera.~~ Cambiado el 06/12/2026: ver "Archive, Restore y Delete".
- **Pantallas**:
  - Master Data → **Documents** (`/master-data/documents`, debajo de The Team): To check, By person y What we ask for (esta última solo con MANAGE). "Copy the NQSphere list (N)" copia lo que el servicio aún no tiene (ni por origen ni por nombre).
  - Master Data → **My Documents** (`/master-data/my-documents`): la lista, Upload, Replace, Upload the new one, Upload again, Withdraw y "Upload another document".
  - **Ficha de The Team**: sección Documents, la misma lista, solo para la propia persona y para quien puede revisarla. Desde ahí se sube por ella y se revisa (botón Check).
  - Platform → **Documents** (`/platform/documents`): la lista de NQSphere, con la misma pantalla que "What we ask for".
- **To do**: My Documents (una fila por documento), Documents ("N documents to check"; para la coordinadora, una fila por documento obligatorio que falta o ha caducado de sus educadoras; para el Service Admin, una fila resumen).
- **Códigos**: `PEOPLE.MY_DOCUMENTS` y `PEOPLE.DOCUMENTS` se borran; sus roles pasan a `MASTER_DATA.MY_DOCUMENTS` y `MASTER_DATA.DOCUMENTS`. Nuevas: `MASTER_DATA.DOCUMENTS.MANAGE` y `PLATFORM.DOCUMENTS.MANAGE`. Paquetes (**Opción**): My Documents a Service Admin, Coordinator, Educator y Assistant; Documents a Service Admin y Coordinator; MANAGE a Service Admin; la de Platform al Master Admin. La entrada Documents salió del bloque People.
- **Ficheros**: `form-files/<servicio>/documents/…`, enlaces firmados de una hora.
- **Opción de Claude**, a confirmar:
  - El Service Admin puede revisar sus propios documentos (si no, con un solo admin nunca se confirmarían).
  - ~~Para "Required" vale un sí o no para todos los roles a los que se pide.~~ Cambiado el 05/12/2026: va por rol (ver "Obligatorio u opcional por rol").
  - Un documento de un tipo que se deja de pedir (o de un rol que la persona ya no tiene) no sale en la lista, pero se guarda.
  - Los ficheros subidos y no enviados (Cancel) quedan en el almacén sin dueño, como en el motor de formularios.

### Excepciones por persona (05/12/2026)
**Estado: Decidido** (Irene, 05/12/2026): fuera la casilla "Not relief educators". Solo se iba a usar para dos documentos (el seguro y el plan de la casa). En su lugar, **excepciones por persona, en los dos sentidos**, que gestiona el FDC admin. Una relief es una educadora: se le pide casi todo igual que a una educadora con casa, y lo que no, se quita con una excepción.
- **Pedirle uno más** (add): un documento de la lista que sus roles no piden. También sirve para documentos que no se piden a ningún rol, solo a personas concretas.
- **No pedirle uno** (skip): un documento que sus roles piden. Lo ya subido se guarda.
- **Dónde**: en la ficha de la persona en The Team, sección Documents. Debajo de su lista: "Ask her for another document" y "Not asked of her, although her roles ask it" (con quién y cuándo, y "Ask her again"). En cada fila: "Don't ask her", o "Asked of her one by one · Stop asking her".
- **Quién**: la cadena `MASTER_DATA.DOCUMENTS.MANAGE` (la misma que cambia "What we ask for"). Y solo para personas cuyos documentos puede revisar (`can_check_documents_of`): el Service Admin, a todo el equipo, también a sí mismo; una coordinadora con la cadena, a sus educadoras, nunca a sí misma. La persona ve el resultado en My Documents, pero no la excepción.
- **Opción de Claude**, a confirmar: no hace falta una cadena nueva. Si un día se quiere separar "cambiar la lista" de "excepciones por persona", se crea entonces.
- **Construido**: tabla `document_exceptions` (una fila por persona y documento, `kind` add o skip, con quién y cuándo). Se quitan `not_relief` de `document_types` y la regla de "al menos un rol". Lo usan My Documents, Documents (By person y los avisos), To do y la ficha.

### Copiar de la lista de NQSphere eligiendo (05/12/2026)
**Estado: Decidido** (Irene, 05/12/2026): "cuando le da al botón de traer, en lugar de traerlos tal cual debería mostrar una lista con lo que se pretende añadir, y el FDC admin decide qué copia finalmente".
- El botón se llama "Copy from the NQSphere list (N)", donde N es cuántos documentos de la lista de NQSphere no tiene el servicio. Abre una ventana con esos documentos (Document, Who gives it, Required, Expiry), cada uno con una casilla, y "Tick all". "Copy N documents" copia solo los marcados.
- Si Irene añade uno nuevo en Platform, el botón vuelve a salir con ese. Los que ya tiene el servicio (por origen o por el mismo nombre, también los que dejó de pedir) no se ofrecen.
- **Opción de Claude**, a confirmar: empieza sin nada marcado, para que decida ella.

### Listas de Documents (05/12/2026)
- "What we ask for" (también en Platform → Documents) y "To check" usan ya la lista común (`base-listas.md`). Pulsar la fila abre el documento (Edit) o la ventana de revisión (Check). Irene: "le tengo que dar a open para abrirlo, pero si le doy a la educadora debería abrirse también. Igual en la lista de documentos".
- By person es una cuadrícula, así que sigue fuera de la lista común. Pulsar la fila de una persona la abre en The Team, igual que "Open".
- Los documentos de una persona (My Documents y la ficha de The Team) también usan ya la lista común (Irene, 05/12/2026: "sí"). Son dos listas, "lo que se pide" y "Other documents", cada una con su cabecera de ordenar y filtrar. El buscador solo sale si hay más de 8 filas. Pulsar la fila hace lo que hace su botón: Check si espera revisión y la puedes revisar; si no, Upload, Replace, Upload the new one o Upload again. Si la fila no tiene botón, no hace nada. "View" abre el fichero en otra pestaña, como antes.

### Obligatorio u opcional por rol (05/12/2026)
**Estado: Decidido** (Irene, 05/12/2026): "tengo que tener la opción de decir que un documento le aparezca a un rol, pero para uno es obligatorio pero para otro rol es opcional". Es como lo tenía `riskcare`.
- En "Ask for a document", "Who gives it" es una fila por rol con tres opciones: **Not asked**, **Required** u **Optional**. El apartado "Required" de antes desaparece.
- En la lista, las columnas "Who gives it" y "Required" pasan a ser **"Required for"** y **"Optional for"**, y se pueden filtrar las dos.
- Una persona con dos roles (coordinadora y educadora, por ejemplo) lo tiene **obligatorio si alguno de sus roles lo pide como obligatorio**. **Opción de Claude**, a confirmar.
- **Pedírselo a una persona concreta**: al lado del documento se elige Required u Optional (por defecto, Required).
- **Construido**: `document_types.optional_roles` (los roles para los que es opcional; obligatorio para el resto de `roles`). Se quita `document_types.required`. Lo que ya era opcional pasa a opcional para todos sus roles. `document_exceptions.required`.

### Correct details (05/12/2026)
**Estado: Decidido** (Irene, 05/12/2026). Antes, un documento confirmado no se podía cambiar: había que subirlo de nuevo. Irene, como coordinadora: "no puedo modificar un documento ya creado, solo update". Pidió "Correct details" también para la dueña del documento: "si se da cuenta de un error debe corregirlo y de nuevo se tendrá que aprobar".
- **Botón "Correct details"** en cada documento confirmado de la lista de una persona: en lo que se pide y en "Other documents". Sale en My Documents y en su ficha de The Team, para quien puede revisarla. Abre la misma ventana de subir, con el fichero fijo y el número y las fechas ya rellenos. En un "Other document" también se puede corregir el nombre.
- **La dueña** (en My Documents): la corrección espera revisión, igual que una subida. Mientras tanto, sigue contando lo de antes. En su lista pone "Correction sent …, being checked". En To check aparece "Correction of the details, same file". La ventana de revisión enseña lo que ponía antes.
- **Quien la revisa** (sus coordinadoras o el Service Admin): cuenta como revisado por ella y vale al momento.
- **Nada se cambia encima**: la corrección es una subida nueva con los mismos ficheros, así que el historial guarda lo que ponía antes. No hace falta SQL: se reconoce porque usa los mismos ficheros que la anterior. Si no cambia nada, dice "Nothing has changed.". Si la dueña retira una corrección (Withdraw), los ficheros no se borran, porque los usa la confirmada.
- **Probado (Claude, 05/12/2026)**, como coordinadora y en la ficha de Adriana:
  - El botón sale.
  - La ventana se abre con el fichero y las fechas.
  - "Nothing has changed" funciona.
- **No probado**:
  - Guardar una corrección: no he cambiado datos reales.
  - La corrección de la dueña desde My Documents y su revisión en To check.
  - Withdraw de una corrección.

### Subir o revisar desde By person (05/12/2026)
**Estado: Decidido** (Irene, 05/12/2026): "si le doy a uno de los iconos me debería dejar crear si está pendiente el documento que sea para la educadora que sea… como coordinadora puedo tener que hacer esta operación muchas veces".
- Al pulsar un icono de la cuadrícula se hace lo mismo que el botón de esa línea en sus Documents, sin salir de la pantalla:
  - Rojo (falta, caducado o devuelto), naranja (caduca pronto) o discontinuo (opcional sin dar): se abre la ventana de subir ese documento para ella. Cuenta como revisado por quien lo sube.
  - Reloj de arena: se abre la ventana de revisión, si la puedes revisar.
  - Verde o "no se le pide": no hace nada distinto. Pulsar en cualquier otro sitio de la fila sigue abriendo a la persona en The Team.
- ~~**Opción de Claude**: el verde no abre nada.~~ Cambiado (Irene, 05/12/2026): "si le doy a uno verde debería ver el documento, dije que navegar a la educadora es una pérdida de tiempo… igual si está en amarillo. Quiero ver el documento". Claude debió proponerlo al hacer el rojo.
- **Verde o naranja**: se abre una ventana para **ver el documento**: el fichero a la izquierda; a la derecha, el estado (válido hasta…, caduca en N días), el número, las fechas, quién lo subió y quién lo revisó y cuándo. Tiene los botones "Correct details" y "Replace" ("Upload the new one" si caduca en 30 días o menos). Es la misma ventana para todos (`components/documents/document-window.tsx`).
- **Reloj de arena** que no te toca revisar (por ejemplo, uno tuyo): también se ve, sin botones.
- En los Documents de una persona (My Documents y su ficha), pulsar una fila válida o que caduca pronto también abre esa ventana, en vez de "Replace". Los botones de la fila siguen igual. En "Other documents" no se ofrece "Replace": uno nuevo sería otro documento.
- **Probado (Claude, 05/12/2026)**, como coordinadora (Helen):
  - El icono verde del WWC de Adriana abre la ventana con "Valid until", las fechas y "Uploaded Adriana… · Checked Helen…".
  - "Correct details" abre la corrección.
  - No he guardado nada.
- **Sin probar**: el naranja; el reloj de arena que no te toca; la fila de My Documents.
- **Probado (Claude, 05/12/2026)**, como coordinadora: pulsar el WWC de Adriana abre la ventana de subir "For Adriana" y no sale de la pantalla. No he guardado nada. Sin probar: guardar desde ahí y revisar desde el reloj de arena.

### Ver el fichero al subirlo (05/12/2026)
**Estado: Decidido** (Irene, 05/12/2026). Irene vio el fichero a un lado en la ventana de revisión, "lo que me pareció genial", y lo echó de menos al subir.
- La ventana de subir (Upload, Replace, Upload again, desde By person y "Correct details") es ancha, como la de revisión. El fichero se ve a la izquierda y los datos van a la derecha, así se pueden copiar las fechas mirándolo. Si hay varios ficheros (anverso y reverso), se cambia de uno a otro debajo, y hay "Open full size".
- Lo recién elegido se ve desde el propio ordenador, sin esperar al servidor. En "Correct details" se ve el fichero ya guardado.
- Es la misma pieza que la ventana de revisión (`components/documents/file-preview.tsx`), sin repetir código.
- **Probado (Claude, 05/12/2026)**: "Correct details" de Adriana abre la ventana ancha con el fichero a la izquierda (enlace firmado puesto). El navegador de Claude no pinta PDF, así que el contenido no se ha visto. Sin probar: elegir un fichero nuevo y verlo, porque subirlo guarda en el almacén.

### Archive, Restore y Delete (06/12/2026, hilo GENERAL)
**Estado: Decidido** (Irene, 06/12/2026: "sí, cámbialo"). Irene preguntó por qué la lista decía "No longer asked for" y no "Archived", como las demás listas. Fue un fallo de Claude: mismo concepto, mismo nombre en todas las pantallas.
- En "What we ask for" (servicio) y en Platform → Documents, que son la misma pantalla:
  - **Active | Archived (n)** arriba, como en las listas de registros. Antes era el enlace "No longer asked for (n)" / "Back to the list".
  - **Archive** en la ventana del documento. Antes era "Stop asking for it".
  - **Restore** en cada archivado. Antes era "Ask for it again".
  - El aviso dice "Archived: it is no longer asked for. What was uploaded stays.", para que se entienda qué pasa.
- **Delete** solo en los archivados que **nada usa**: nadie ha subido ese documento, no hay excepciones de personas con él, y ningún servicio lo copió (en la lista de NQSphere). Si algo lo usa, el botón no sale. Pide confirmación ("can't be undone").
- La base de datos lo comprueba también. La función `document_types_in_use` ve todas las subidas, no solo las que ve quien borra. La regla `document_types_delete` solo deja borrar un archivado que nada usa, con la misma cadena que cambia la lista. SQL dado en el chat. Hasta que se ejecute, el botón Delete no sale.
- Driver License (lista de NQSphere): SQL para borrarlo dado en el chat (06/12/2026).
- Probado: tipos y lint. **No probado en pantalla**: la sesión del navegador de Claude no tiene acceso a Documents.

### Niveles: quién ve a quién (19/12/2026)
**Estado: Decidido** (Irene, 19/12/2026): "un rol no debería ver cosas pendientes de otros roles de su mismo nivel… los coordinadores no ven si otros coordinadores tienen pendientes ficheros, solo el Service Admin lo verá". Y: "una coordinadora puede tener acceso a todo el sistema, siempre que esté por debajo de ella, o sea educadoras, asistentes…".
- **La regla**: se ven los datos de las personas de un nivel **más bajo** que el propio. El orden es Service Admin, Coordinator, Educator, Assistant (`lib/team/levels.ts`). Una persona con dos roles cuenta con el más alto (una coordinadora que también es educadora es una coordinadora). **Solo el Service Admin ve a todos**, también a otros Service Admin y a sí mismo.
- **`SERVICE.ALL_DATA` no sube niveles**: solo amplía a quién ve entre los de abajo, de "mis educadoras" a "todas las educadoras".
- **Se decide por los roles de la persona** (`CurrentUser.roleCodes`, nuevo), no por las cadenas.
- **Dónde se aplica hoy**: `peopleICheck` (`lib/documents/read.ts`): To check, By person y los avisos de To do de Documents y Training (que comparten `teamTodo`). Una coordinadora ya no ve ahí a otras coordinadoras ni a sí misma.
  - **To do**: Service Admin, un aviso para todo el equipo. Coordinadora con `SERVICE.ALL_DATA`, un aviso resumen de las educadoras. Sin `SERVICE.ALL_DATA`, un aviso por documento de sus educadoras. Lo suyo le sale en su aviso de My Documents o My Training.
  - "N documents to check" no cambia: es algo que hacer, no un pendiente de otra persona.
- **Solo está en la app, no en la base de datos.** `can_check_documents_of` y las reglas de lectura (RLS) siguen dejando a quien tiene `SERVICE.ALL_DATA` leer a todo el servicio. Quien sepa pedirlo directamente a Supabase vería lo de las coordinadoras. Para que sea de verdad habría que llevar la regla al SQL.
- **Pendiente**: aplicarlo al resto del sistema (The Team, informes, fichas de personas), que son de otros hilos. Una función común `seesLevelOf` está lista para usarla.
- **Probado**: typecheck y lint. Sin probar en pantalla: el navegador de Claude estaba sin sesión.

### Documentos que solo se piden si… (21/12/2026)
**Estado: Decidido** (Irene, 21/12/2026): "el documento de bushfire debe ser obligatorio si la educadora vive en determinada zona. Vamos a tener que incluir ese check en el maestro de la educadora y, si está marcado, ese documento es obligatorio y se tienen que mandar los recordatorios como cualquier otro. Añádelo también a Analytics".
- **En el maestro de la educadora** (The Team, detalles profesionales): una pregunta Sí/No nueva, **"Lives in a bushfire zone"**. Es una pregunta del sistema (`bushfire_zone`, como `relief_only`), así que no se puede borrar del diseño. En los diseños que ya existen aparece sola en la primera sección; Platform → Forms permite moverla (por ejemplo a "Care"). En el diseño base nuevo ya está en "Care".
- **En el documento** (What we ask for, y Platform → Documents): bajo "Who gives it" sale **"Asked of: Everyone with these roles / Only those whose details say: Lives in a bushfire zone"**. En la lista, el nombre lleva debajo "Only if: Lives in a bushfire zone". Es un mecanismo general (`lib/documents/conditions.ts`): otra condición es una línea más en ese fichero y la misma pregunta en el formulario.
- **Cómo se aplica**: el Emergency Bushfire Plan se pide por rol, como los demás (por ejemplo, Educator, Required), **pero solo a quien tiene la pregunta en Sí**. Para el resto es "Not asked" (un punto en By person). Una excepción por persona ("Ask her for another document") manda sobre la condición, para pedírselo a alguien que no está marcada.
- **Recordatorios**: son los de siempre, porque lo calcula el mismo motor: To do de la educadora (falta, caduca, devuelto), To do de la coordinadora y del Service Admin, Calendar y Reports.
- **Analytics (Readiness)**: no hace falta tocar nada más. Lee de What we ask for, así que sale **una tarjeta "Emergency Bushfire Plan"** que cuenta solo a las educadoras marcadas ("3 of 4"). Si se desmarca a una, deja de contar.
- **Quién ve la pregunta**: la marca se lee de los detalles profesionales con las reglas de siempre (RLS). Si quien calcula (por ejemplo, una coordinadora) no puede leer los detalles de una educadora, para ella la educadora no está marcada y no le salen avisos. Es lo mismo que ya pasa con "Relief".
- **Construido**: `document_types.only_if` (texto; hoy solo `bushfire_zone`). **SQL ejecutado por Irene** (23/12/2026): `only_if = bushfire_zone` en el plan de la lista de NQSphere y en la copia del servicio, y **obligatorio** para Educator (`optional_roles` vacío) en las dos.
- **Probado**: typecheck y lint. Sin probar en pantalla (el navegador de Claude estaba sin sesión).
- **Pendiente**: la importación masiva del equipo (Excel) no lee esta columna; si hace falta, se añade.

### Probado por Irene (05/12/2026)
- Pedir un documento a una persona concreta (crear el documento con todos los roles en "Not asked" y "Ask her for another document" en su ficha): "probado, está ok".

### Pendiente
- Irene: ejecutar el SQL de obligatorio u opcional por rol (chat, 05/12/2026), después del de las excepciones y del de copiar eligiendo. Hasta entonces, Documents, My Documents y Platform → Documents dan error.
- Irene: ejecutar el SQL de copiar eligiendo (chat, 05/12/2026). Hasta entonces, "Copy" da error.
- Irene: ejecutar el SQL de las excepciones (chat, 05/12/2026). Hasta entonces Documents, My Documents y To do fallan al leer `document_exceptions`.
- Irene: ejecutar el SQL **después** del de las relaciones de The Team (usa `works_with`; si esa función no existe, el SQL de Documents falla al crear `can_check_documents_of`); pasar la lista vieja de `riskcare` con la consulta del chat (o escribirla en Platform → Documents); y probar con la lista del chat.
- Confirmar las preguntas 1 a 4 (tomadas como Claude recomendó).
