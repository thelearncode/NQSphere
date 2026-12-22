# Chat (Communications – Chat)

Creado: 05/12/2026, hilo "Communications – Chat". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: http://localhost:4317/nqsphere-chat.html (`docs/mockups/nqsphere-chat.html`), con las vistas `#educator`, `#group`, `#new`, `#coordinator`, `#coordinator-read` y `#parent`.

Menú: entrada **Chats** de la barra de comunicación (`/chats`, cadena `COMMUNICATION.CHATS`, ya en `lib/menu/definition.ts`).

## Cómo era en riskcare (leído en el código, 05/12/2026)

Solo para comparar; no se toma por defecto.
- **Seis tipos de conversación**: All Service (todo el staff del servicio), directa, grupo, padre + una educadora, "All Educators" (un padre con todas las educadoras de sus hijos) y "All Parents" (todos los padres del servicio con el staff, menos las assistants). Además, la administradora maestra hablaba solo con el FDC admin de cada servicio.
- **Tres vistas que no se mezclaban**: Service, Parents y Groups.
- **Grupos con invitación**: la persona invitada tenía que aceptar; solo quien creaba el grupo invitaba o quitaba.
- **Supervisión oculta**: la coordinadora de la educadora y el FDC admin leían y escribían en los chats con padres sin ser miembros. El padre no lo sabía.
- **Quién puede qué**: dos valores Yes/No por rol ("With staff", "With parents") en Organisation settings, con valor propio por persona ("Same as service").
- **Sin tiempo real**: la pantalla preguntaba al servidor cada 4 segundos. Sin email ni aviso fuera de la app; solo la bola del menú.
- Mensajes: texto con negrita, cursiva y listas; emojis; @menciones; ficheros (PNG, JPG, WebP, PDF; 5 por mensaje, 10 MB); mensajes de voz (5 min); editar y borrar los propios; "Seen" en directas y grupos.

Lo que Claude ve mejorable: demasiados tipos de conversación, chats "de todos" que repiten el Noticeboard, "All Parents" deja que los padres se vean entre sí, la supervisión escondida, los ajustes Yes/No paralelos a las autorizaciones y la lista partida en tres vistas.

## Propuesta (Claude, 05/12/2026)

**Estado: Decidido como base** (Irene, 05/12/2026, tras ver el boceto: "Sí, me vale"). Los apartados 1 a 8 son la base del diseño. Siguen abiertos los puntos marcados **Pendiente** dentro de ellos y en "Pendiente", y las piezas comunes, que se deciden con los otros hilos. Donde abajo pone "Opción", se lee como "decidido como base".

### 1. Una pantalla para todos los roles
**Opción.** La misma pantalla para educadora, assistant, coordinadora, Service Admin y padre: a la izquierda la bandeja (todas las conversaciones, la más reciente arriba) y a la derecha la conversación abierta. Lo que cambia por rol es con quién puede hablar, no la pantalla.
- Encima de la bandeja: buscador ("Search people and messages"), botón **New** y chips **All · Unread · Parents · Team**. Sustituyen las tres vistas que no se mezclaban.
- Cada fila: foto o iniciales, nombre, quién es ("Father of Leo Brown", "Assistant · works with you"), último mensaje, hora, número de no leídos y una **@** si te han mencionado. Las de padres llevan la etiqueta **Parent**.
- **El padre**, si solo tiene una conversación, no ve la bandeja: entra directamente en ella.
- En el móvil: primero la bandeja y, al tocar una fila, la conversación a pantalla completa (sin boceto todavía).

### 2. Tres tipos de conversación (antes seis)
**Opción.**
1. **Directa** entre dos personas del equipo del servicio.
2. **Grupo** de personas del equipo. Solo staff: los padres nunca están en grupos.
3. **Chat del padre**: un padre con **todas las educadoras de sus hijos** (y sus assistants, si tienen la cadena de padres). Une los antiguos "padre + educadora" y "All Educators".
   - **Uno por padre**, no uno por familia: la madre y el padre de Leo tienen cada uno el suyo. Motivo: las órdenes judiciales (`base-court-order.md`: el otro padre no puede ver el plan); un chat compartido podría enseñar a un padre lo que escribe el otro.
   - Si un niño cambia de educadora, la nueva entra sola en el chat del padre y la anterior deja de verlo. **Decidido** (Irene, 06/12/2026: "Solo desde que llega"): la nueva ve solo los mensajes desde que empieza con el niño, no los anteriores. Claude había propuesto que lo viera todo, por el contexto; Irene prefirió lo más privado.
   - **Opción** de Claude, consecuencia de lo anterior: cada educadora y assistant del chat guarda la fecha desde la que lo ve. La coordinadora y el Service Admin ven el chat entero.

**Se quitan** (Opción):
- **All Parents.** Los padres de un servicio se verían los nombres y los mensajes entre ellos. Lo que es para todas las familias va al Noticeboard (Parent Board).
- **All Service.** Con decenas de educadoras es ruido; los avisos para todo el staff van al Noticeboard (Service Board) y las charlas, a grupos. **Decidido** (Irene, 06/12/2026): se quita, sin grupo automático.
- **Chat de la administradora maestra con el FDC admin.** Es soporte: iría a Helpdesk (tickets a NQSphere). **Pendiente**: hablarlo con el hilo de Helpdesk.

### 3. Quién habla con quién: autorizaciones y relaciones, sin ajustes aparte
**Opción.** Desaparecen los ajustes "With staff / With parents" y "Same as service". Se usa lo que ya existe (`base-usuarios-autorizaciones.md`, `base-the-team.md`):
- `COMMUNICATION.CHATS` (ya existe): abre Chats y permite hablar con el equipo del servicio.
- `COMMUNICATION.CHATS.PARENTS` (nueva): hablar con padres. Irene decide en Roles qué roles la llevan (propuesta: Educator y Coordinator). **Decidido** (Irene, 06/12/2026): el rol Assistant **no** la lleva; a una assistant concreta se le da con una excepción. Para una persona concreta, las **excepciones** que ya existen (dar o quitar la cadena, con fechas y motivo) sustituyen el "valor propio" de antes.
- **Con qué padres**: los de los niños de la educadora; la assistant, los de las educadoras con las que trabaja (`team_links`). Sale de las relaciones, no se configura.
- **Con qué compañeros**: cualquiera del equipo del servicio (como antes). Propuesta: "New chat" enseña primero a su gente (su coordinadora, su assistant) y después el resto.
- El padre tiene `COMMUNICATION.CHATS` en su rol y solo ve su chat.

### 4. Supervisión de los chats con padres: a la vista
**Opción.** La coordinadora de la educadora (y quien tenga `SERVICE.ALL_DATA`, el Service Admin) puede leer los chats con padres. Cambios respecto a riskcare:
- **Se dice siempre**: en la cabecera del chat, "Coordinators can read" para el staff y "Koolanga's coordinators can also read this chat" para el padre. Nada escondido.
- **No llenan su bandeja**: la coordinadora tiene, junto a "My chats", la vista **Parent chats**: una lista (la lista común `DataList`) con Parent, Children, Educators, Last message y Messages, para leer cuando lo necesite. Leer no avisa a nadie.
- **Si escribe, entra en el chat**: su mensaje sale con su nombre y su rol, y el chat pasa a su bandeja.
- Pros: transparencia con las familias (Child Safe Standards: comunicación del personal con familias por canales oficiales y supervisados); la bandeja de la coordinadora no se llena con cientos de chats. Contras: algún padre puede escribir menos al saber que se lee; hay una vista más para la coordinadora.
- Alternativas: (a) como riskcare, supervisión sin avisar al padre; (b) sin supervisión, solo educadora y padre. Claude no recomienda ninguna de las dos.

### 5. Mensajes
**Opción.**
- Texto, **fotos y PDF** (mismos límites: 5 por mensaje, 10 MB), **mensajes de voz** (útiles en el móvil con niños delante) y **@menciones** en grupos.
- **Se quita la barra de formato** (negrita, cursiva, listas): en un chat casi no se usa. Los emojis, con los del teclado del sistema.
- **Editar y borrar** los propios. En los chats con padres, borrar deja "Message deleted" y el original se guarda para el servicio (puede hacer falta ante una queja o una inspección). **Decidido** (Irene, 06/12/2026). **Opción** de Claude: el original lo ven la coordinadora de la educadora y el Service Admin, no el resto del chat; vale igual para un mensaje editado (se guarda la versión anterior).
- **Visto**: "Seen by James" en directas y chats de padres (a la educadora le sirve saber que el padre lo ha leído). En grupos grandes, no.
- **Horario de respuesta**: el padre ve "Sarah usually replies between 7:00 and 18:00" y "Urgent today? Call Sarah: …": el chat no es para urgencias. **Decidido** (Irene, 06/12/2026: "horario y teléfono"): el padre ve las dos cosas.
  - El horario sale de la ficha de la educadora en The Team (Professional details, apartado Care): **Days of care** y **Hours of care**. Por ejemplo: "Sarah cares for children Mon–Fri, 7:30 to 17:30".
  - El teléfono es el de la persona (`app_users`, el de The Team o My profile).
  - **Opción** de Claude: las dos preguntas del horario no son del sistema (el servicio puede cambiarlas en Forms). Si faltan o están vacías, la línea no sale. Igual con el teléfono.
- **Silenciar un grupo** (sin bola ni email). Salir del grupo, siempre.

### 6. Grupos
**Opción.**
- Cualquier persona del equipo crea un grupo y **añade directamente** (sin invitación que aceptar, como Teams o Slack). Quien lo crea y el Service Admin cambian el nombre, añaden y quitan. Cualquiera puede salir.
- La ventana de información del chat (botón (i)) enseña **Members** y **Files** con la lista común (son listas pequeñas con columnas).

### 7. Avisos
**Opción.**
- **Bola en Chats** (barra de comunicación) con los no leídos, como ahora. Los chats **no van a To do** (regla de "cada aviso en un solo sitio": To do es para tareas).
- **Email** si un mensaje sigue sin leer pasado un rato (propuesta: 30 minutos, como mucho uno cada pocas horas por persona), sin el texto del mensaje: "You have a new message in NQSphere". Sobre todo para los padres, que no entran cada día. Ver "Piezas comunes".
- **Tiempo real** con Supabase Realtime en lugar de preguntar cada 4 segundos. Ver "Piezas comunes".

### 8. Listas y la regla de `DataList`
**Opción.** Razonado así (`base-listas.md`, regla de `CLAUDE.md`):
- **Usan `DataList`**: Parent chats de la coordinadora y del Service Admin; Members y Files de la información de un chat. Son listas de filas con columnas.
- **No usan `DataList`**:
  - La **conversación** (los mensajes): no tiene columnas; se lee de arriba abajo por tiempo.
  - La **bandeja**: es una columna estrecha que se ordena siempre por el último mensaje y se actualiza sola; ordenar por otra columna no tiene sentido. Tiene buscador y chips.
  - El **selector de personas** de "New chat": es para elegir a alguien, con buscador, no una lista para revisar.
  - Si Irene prefiere otra cosa en alguno de los tres, se cambia.

## Opción – piezas comunes (para unificar con Updates, Helpdesk e Ideas)

Claude no las decide solo: se apuntan aquí y en las notas compartidas de los hilos de Communications para hablarlas con los otros hilos y con Irene.

**Revisado el 06/12/2026** contra lo que ya está construido. Irene (06/12/2026): "updates e ideas ya está codificado y helpdesk te está esperando". Leídos `base-updates.md` ("Construcción, fase 1"), `base-ideas.md` (punto 5), `base-helpdesk.md` y el código de `components/comments/`, `components/rich-text/`, `lib/menu/comm-counts.ts`, `lib/files/` y `lib/noticeboard/`.

**Decidido** (Irene, 06/12/2026, en el hilo de Helpdesk): los puntos 1 (texto plano para conversar), 2 (conversación común) y 3 (subida de adjuntos común). El resto, Opción.

**Regla que sale de lo ya hecho (Opción):** cada menú guarda sus cosas en **sus propias tablas** (mensajes, leídos, comentarios), y lo común es **la pantalla y el código** que las usa. Es lo que decidió el plan técnico de Updates (punto 5), y Chat lo sigue.

1. **Texto: con formato para publicar, plano para conversar.**
   - El editor con formato (`components/rich-text/`, Tiptap) ya existe y es para lo que se **publica**: updates y, si Helpdesk quiere, la descripción de un ticket.
   - Los **mensajes** de Chat y las respuestas de Helpdesk son **texto plano** con saltos de línea y enlaces que se pueden pulsar. Coincide con lo decidido en Chat (sin barra de formato) y con lo que propone Helpdesk.
2. **Conversación: una pieza para Chat y Helpdesk** (nueva, `components/messages/`).
   - **Lista de mensajes**: autor, rol, hora, texto, adjuntos, separadores de día y **líneas grises de actividad** ("Anna Lee took the ticket", "Anna Lee joined the chat").
   - **Dos aspectos**: burbujas (Chat) y filas (Helpdesk, como su boceto).
   - **Caja de escribir**: texto, adjuntar y, con un interruptor, un segundo modo. En Helpdesk es "Internal note" (amarillo). En Chat no hay segundo modo, pero sí voz y @menciones en grupos.
   - Los **comentarios** de Updates e Ideas siguen con `components/comments/comment-thread.tsx` (likes y respuestas, como Facebook): es otra forma de hablar y no se mezcla.
3. **Adjuntos: el mismo camino que Updates.**
   - Bucket privado (`FILES_BUCKET`), una carpeta por menú y servicio, subida directa desde el navegador y enlaces firmados de 1 hora.
   - Las fotos se reducen antes de subir (`lib/files/shrink-image.ts`).
   - La subida que hoy está dentro de `components/noticeboard/composer.tsx` pasaría a `lib/files/`, para que la usen Chat y Helpdesk sin copiarla.
   - Límites por menú: Updates 10 ficheros; Chat y Helpdesk 5 por mensaje, 10 MB cada uno.
   - Chat añade el audio de los mensajes de voz.
4. **Leídos y números de la barra.**
   - Cada menú guarda su "visto" en su tabla: Chat, "leído hasta" por persona y chat; Helpdesk, la última vez que se abrió el ticket; Updates, `noticeboard_reads`.
   - El número sale por `lib/menu/comm-counts.ts`, que ya existe: Chat añade su contador (mensajes no leídos) igual que Noticeboard.
5. **Con quién se habla: las funciones que ya existen.**
   - Las de The Team: `works_with`, la coordinadora de la educadora.
   - Las de niños y padres: `child_care` ("Cared for by", con fechas) y los padres o tutores con app.
   - Chat usa la **misma definición de "My families"** que el Noticeboard: los padres o tutores con app de los niños que la educadora cuida.
   - La fecha "desde" de `child_care` es justo la que necesita la regla decidida "la nueva educadora ve el chat desde que empieza con el niño".
6. **Email.**
   - Mismo formato para los cuatro: corto, sin contenido y con enlace directo.
   - Updates (fase 2: programar y enviar a una hora) y Chat ("sin leer tras 30 minutos") necesitan **algo que se ejecute solo cada pocos minutos** en Supabase (pg_cron o similar): una sola pieza para los dos.
   - Helpdesk envía al momento y no la necesita.
7. **Tiempo real: solo Chat.**
   - Helpdesk decidió recargar el ticket al abrirlo y tras cada acción, y Updates tampoco lo usa.
   - Chat sí lo necesita (Supabase Realtime en la conversación abierta y en su bandeja). Queda como cosa de Chat, no como pieza común.
8. **Elegir personas: no es la misma pieza.**
   - El selector de destinatarios de Updates elige grupos por rol, por relación y personas, para publicar.
   - "New chat" elige a **una** persona o a los miembros de un grupo de staff. Se parecen, pero sus reglas no.
   - Opción: Chat reutiliza de Updates la búsqueda de personas de su alcance, no la ventana entera.
9. **Chat de la administradora maestra con el Service Admin**: Helpdesk ya tiene "NQSphere support" (tipo "Ask NQSphere"), así que Chat no lo necesita. Queda resuelto con lo decidido en Helpdesk.

## Construcción, fase 1 (06/12/2026)

Irene (06/12/2026): "Sí, constrúyelo". El SQL se dio en el chat (no está en ningún fichero).

**Qué hay:**
- **Base de datos** (SQL de 06/12/2026): tablas `chat_conversations`, `chat_members` (quién está en directas y grupos; para todos, "leído hasta" y silenciado), `chat_messages` y `chat_message_versions` (originales en chats con padres). Todo pasa por funciones `public.chat_*`; las tablas están cerradas salvo leer `chat_messages` con RLS, que necesita Realtime. Cadena nueva `COMMUNICATION.CHATS.PARENTS` (Educator, Coordinator, Service Admin; no Assistant). `COMMUNICATION.CHATS` para todos los roles del servicio, también Parent. El bucket privado acepta audio.
- **Piezas comunes** (las hizo Helpdesk, Chat las usa): `components/messages/message-list.tsx` y `message-box.tsx`, `lib/files/upload.ts`. Chat les añadió solo cosas opcionales: editado, borrado, "Seen", nombres mencionados en negrita, audio, botones por mensaje; en la caja, Enter para enviar, foto sin texto, hueco para la voz y @menciones. Nuevo `lib/files/sign.ts` (enlaces de 1 hora y borrar ficheros en el servidor).
- **Chat**: `lib/chat/` (tipos, lectura, acciones), `components/chat/` (pantalla, nueva conversación, información, selector de personas, voz, Parent chats), `app/(app)/chats/page.tsx` y `app/(app)/chats/parents/page.tsx`, contador `chats` en `lib/menu/comm-counts.ts`, cadena en `lib/auth/codes.ts`.

**Decisiones tomadas al construir (Opción, para que Irene las vea):**
- **Grupos: quien entra nuevo ve todo lo anterior.** **Decidido** (Irene, 06/12/2026: "Sí, todo el historial"). Claude había dicho que lo más privado sería "desde que entra"; Irene prefirió el historial entero (los grupos son solo de staff). Ya está así en el código.
- La assistant ve el chat del padre desde la fecha más tardía entre el inicio del cuidado y el inicio de su relación con la educadora.
- La coordinadora o el Service Admin "entra" en un chat con padre al escribir su primer mensaje; sale una línea gris: "Anna Lee (coordinator) joined the chat".
- Parent chats enseña a todos los padres que supervisa, tengan mensajes o no: desde ahí se puede empezar un chat con un padre.
- Las directas son solo entre staff; el padre solo tiene su chat.
- Editar los propios sin límite de tiempo. En chats con padres se guarda también la versión anterior al editar; de momento nadie la ve en pantalla (falta decidir si la ven la coordinadora y el Service Admin).
- Visto: en el chat con padre, el staff ve "Seen" cuando el padre lo ha leído; el padre, cuando lo ha leído alguien del staff.
- La bola de Chats cuenta conversaciones con algo nuevo, no mensajes. Un grupo silenciado solo cuenta si te mencionan.
- Mensajes de voz: hasta 3 minutos (riskcare: 5).

**Qué se probó y qué no (06/12/2026):**
- Probado: `npm run typecheck` y `npm run lint` sin errores en todo el proyecto (también la pantalla de Helpdesk, que usa la misma lista de mensajes).
- Navegador: `/chats` da el error esperado mientras no esté el SQL ("Could not find the function public.chat_inbox"). No se ha podido ver la pantalla con datos.
- No probado: el SQL (no lo ha ejecutado Irene), Realtime, la voz, las @menciones, editar y borrar, Parent chats y la vista del padre.

## Pendiente

- Irene: ejecutar el SQL de Chat (06/12/2026) en Supabase. Después, probar con Sarah (educadora), Anna (coordinadora), Lucy (assistant, con la excepción de padres) y James (padre).
- Email tras 30 minutos sin leer: sin hacer; necesita el proceso que corre solo cada pocos minutos (pieza común con Updates, fase 2).
- Móvil del staff: la pantalla es de escritorio; falta la vista de bandeja o conversación a pantalla completa.
- ~~Irene: revisar el boceto y decir qué pasa a Decidido.~~ Hecho (05/12/2026): el planteamiento vale como base.
- ~~All Service, assistant con padres, borrar mensajes con padres e historial de la nueva educadora~~: contestadas por Irene (06/12/2026), ver arriba.
- ~~Irene: el horario de respuesta y el teléfono de la educadora que ve el padre.~~ Decidido (06/12/2026): se enseñan los dos.
- ~~Con el hilo de Helpdesk: si el chat entre la administradora maestra y el FDC admin pasa a Helpdesk.~~ Resuelto: Helpdesk ya tiene "NQSphere support" (Decidido allí el 05/12/2026).
- ~~Con Helpdesk: acordar la pieza de conversación (punto 2), la subida de adjuntos común (punto 3) y el formato del email (punto 6).~~ **Acordado entre los dos hilos y Decidido** (Irene, 06/12/2026, en el hilo de Helpdesk: "Sí, decidido"; apuntado en `base-helpdesk.md`). Decidido: texto plano en los mensajes y en todo el ticket, la conversación común en `components/messages/` (burbujas y filas, líneas de actividad, segundo modo opcional) y la subida de adjuntos en `lib/files/`. Los demás puntos de "Opción – piezas comunes" (números de la barra, con quién, email, tiempo real, elegir personas) siguen en Opción. Helpdesk lo ha copiado en `base-helpdesk.md` y:
  - Usa texto plano en todo el ticket, también en la descripción (retira la idea de usar el editor con formato).
  - Acepta la conversación común en `components/messages/`: dos aspectos, líneas grises de actividad y el modo opcional "Internal note".
  - Acepta sacar la subida de adjuntos a `lib/files/`.
  - Confirma que el chat de la administradora maestra con el Service Admin pasa a Helpdesk ("Ask NQSphere").
  - **Quien construya primero** la conversación común y la subida de adjuntos las deja hechas para los dos y avisa al otro hilo.
  - Si Irene da paso antes a Helpdesk, Helpdesk hace las dos piezas y deja en la carpeta de notas compartidas qué ofrece cada una. Chat solo añade lo suyo: la voz y las @menciones.
- Sin boceto: el móvil del staff y la vista del Service Admin (es la de la coordinadora con todo el servicio).
- Añadir la fila del boceto a `base-bocetos.md` (índice compartido; no se ha tocado para no pisar a otros hilos).
- ~~Sin SQL ni código hasta que Irene apruebe el diseño.~~ Irene dio paso el 06/12/2026 ("Sí, constrúyelo").

## Chat desde una ficha: panel lateral (22/12/2026)

**Decidido** (Irene, 22/12/2026: "Sí, panel lateral"; antes: "lo que no me gusta es que desaparezca donde estoy"): los botones "Chat with …" de una ficha (los cuatro planes, Parent Requirements y Medication) abren la conversación en un panel a la derecha, sin salir de la pantalla. Pieza común `components/chat/chat-panel.tsx` (`ChatButton`), con la misma conversación que Chats. **Opción** de Claude: el panel no tapa ni bloquea la página (se puede seguir leyendo) y no tiene la ventana de información (miembros y ficheros), que sigue en Chats; en el móvil ocupa toda la pantalla.
