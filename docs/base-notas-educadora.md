# Notas y comunicaciones sobre la educadora (las escribe la coordinadora)

Creado: 19/12/2026 (hilo GENERAL). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga. **Nada está construido ni hay SQL**: solo propuesta y boceto.

Boceto: `docs/mockups/nqsphere-educator-log.html` (http://localhost:4317/nqsphere-educator-log.html). Partes: `#quick` (nota "to clarify"), `#situation`, `#email`, `#call`, `#meeting`, `#file` (ficha de la educadora), `#headsup` (nueva Compliance Visit), `#assessment` (nuevo Home Assessment), `#todo`, `#educator` (lo que ve Sarah).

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

## Qué he mirado (19/12/2026)
- La cabecera ya tiene sitio (`components/app-shell/header-actions.tsx`: campana y foto). No hay icono de mensajes: Chats está en la barra de comunicación.
- Los emails salen ya por `lib/email/notify.ts` y `resend.ts` con el diseño común y el nombre del servicio. `sendEmail` admite `replyTo`.
- Compliance Visits, Home Assessments y Non-compliance **solo existen en el menú**: aún no tienen pantalla en NQSphere. Su diseño está en `base-compliance-visits.md` (de `riskcare`, para consultar, no para copiar).
- La ficha de la educadora ya tiene secciones plegables (`base-the-team.md`, "Diseño de la ficha"), y Meetings, Calendar y To do ya existen.

## Propuesta (Claude, 19/12/2026, versión 2) — Estado: Opción salvo lo Decidido arriba

### 1. Una sola cosa, con dos lecturas
**Un único registro de "entradas" sobre una educadora**, y dos secciones en su ficha que leen del mismo sitio:
- **Notes**: las notas (normal, situación, a aclarar) + los enlaces que se crean solos a Compliance Visits, Home Assessments y (más adelante) Non-compliance.
- **Communications**: emails enviados desde la app, llamadas, meetings y, en el futuro, avisos formales (notice de non-compliance).
- Cada entrada va a una sola de las dos según su tipo. No se escribe nada dos veces.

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
- Todas las entradas pueden llevar una **fecha de seguimiento** (opcional) y ficheros o fotos por la subida común (`lib/files`).
- **Lo que la app no puede saber**: una llamada o una charla las escribe la coordinadora.

### 4. Dónde salta
- **Al crear una Compliance Visit o un Home Assessment** (cuando se construyan): arriba, un recuadro **"Before you go in: her notes"**, por este orden: (1) notas **To clarify** abiertas, (2) **Situation** vigentes (y las Confidential que esa persona puede ver), (3) el último contacto y la última visita. Las "to clarify" se pueden **marcar como aclaradas con su outcome allí mismo, durante la visita**. Las aclaradas dejan de salir (siguen en la ficha). Un enlace lleva a "See everything about Sarah". Las notas normales no salen: están en la ficha (**Decidido**, Irene, 19/12/2026). Si una nota normal importa para la visita, se escribe como Situation.
- Es **un componente** que usa cada pantalla con la educadora elegida.
- **Al cerrar la visita o el assessment**, la propia pantalla escribe una línea en Notes con el enlace ("Compliance visit CV-0005 · signed"). **Solo guarda el enlace y el título, no copia el contenido**: el contenido sigue en la visita, con sus reglas de quién lo lee.
- **Non-compliance (cuando se haga)**: el documento es un enlace en Notes; el aviso enviado es una entrada **Notice** en Communications.
- **To do y Calendar**: la fecha de seguimiento crea una tarea (y un hueco en el Calendar) **solo para quien escribió la entrada**. Una nota "to clarify" abierta avisa en To do el día antes de la visita (reutiliza `lib/todo/providers`).
- **Ficha de la educadora**: dos secciones plegables nuevas, **Notes** y **Communications**, con la lista común `DataList` (fecha, tipo, qué, quién, quién la ve; ordenar, filtrar y buscar por columna). Cada cabecera enseña un resumen ("6 · 1 to clarify · 1 situation", "4 · last: phone call today").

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

## Preguntas que siguen abiertas
1. ~~¿Confidential, sí?~~ Contestada: sí (Irene, 19/12/2026).
2. ~~¿Las notas normales deben salir en "Before you go in"?~~ Contestada: no, solo To clarify y Situation (Irene, 19/12/2026).
3. **Nombres.** "Communication" ya es un bloque del menú (Noticeboard, Chats, Helpdesk…). Propuesta: secciones **Notes** y **Contacts** en la ficha, y el botón **Log**. Si Irene prefiere "Communications", se cambia en un sitio.
4. **¿Las citas del Calendar con la educadora** crean sola una entrada en Contacts, o la coordinadora la enlaza a mano? Propuesta: a mano, para no llenar la lista de reuniones de grupo.
5. **Avisar si la educadora no abre un email**: segunda vuelta (necesita el proceso que corre solo y saber si Resend lo da fiable).

## Qué se probó y qué no
- Boceto visto en pantalla (versión 2): `#headsup`, `#situation` y la ficha `#file`; sin errores en la consola. Antes, en la versión 1, `#email` y `#quick`.
- Sin comprobar a mano: `#call`, `#meeting`, `#assessment`, `#todo` y `#educator`, aunque usan las mismas piezas.
- **No hay código ni SQL.** No se ha tocado la app.

## Pendiente
- Que Irene conteste las preguntas y diga qué pasa a Decidido.
- Si se aprueba: primero **Log + Notes + Contacts en la ficha + email** (no dependen de nada más). Después el "Before you go in" y el enlace automático, que esperan a que se construyan Compliance Visits y Home Assessments.
