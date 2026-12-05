# Helpdesk: decisiones de diseño

Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Hilo: "Communications – Helpdesk" (empezado el 05/12/2026). El bloque Communications tiene cuatro menús (Noticeboard, Chats, Helpdesk, Got a Good Idea?), cada uno en su hilo y en paralelo. Las piezas comunes están al final, en "Piezas comunes: qué usa Helpdesk de lo ya construido" (revisado con Updates, Ideas y Chat el 06/12/2026).

## NQSphere: diseño (05/12/2026)

**Estado: Decidido** (Irene, 05/12/2026: "Sí, todo decidido", después de contestar una a una las preguntas sobre el destino por tipo, las estrellas, la página propia y las quejas). Vale para toda esta sección: lo que se queda, lo que cambia, los tipos de partida y las cadenas. Es la propuesta de Claude tras leer el Helpdesk de `riskcare` (código y migraciones, solo lectura). Las piezas comunes del final siguen en Opción hasta hablarlas con los otros hilos.

Boceto: http://localhost:4317/nqsphere-helpdesk.html. Vistas: `#list` (Service Admin), `#coordinator`, `#mine` (educadora), `#new` (nuevo ticket), `#new-parent` (nuevo ticket de una familia), `#ticket` (ticket visto por quien lo atiende), `#ticket-mine` (visto por quien lo pidió, ya resuelto), `#types` y `#type-edit` (tipos de ticket), `#platform` (NQSphere support, Irene) y `#todo` (To do y email). La casilla "Mark changes vs riskcare" del selector de vistas marca en amarillo lo que cambia respecto a `riskcare`; cada vista lo explica también arriba, en el recuadro de puntos.

### Qué se queda de riskcare (funcionaba)
- Una sola pantalla para todos los roles, sin pestañas; selector "Open / Resolved" (Open por defecto).
- Número por servicio: HD-0001, HD-0002…
- Estados: New, In progress, Waiting, Resolved, Closed.
- Prioridades: Low, Normal, High, Critical. Solo las cambia quien atiende el ticket.
- **Take**: el primero que lo toma se lo queda (si dos pulsan a la vez, gana uno). Contestar a quien lo pidió también lo toma. Release y Reassign.
- **Notas internas**: solo entre quienes atienden; quien pidió nunca las ve.
- **Adjuntos**: PDF, PNG, JPG y WebP; hasta 5 por mensaje y 10 MB cada uno; bucket privado.
- **Familias**: el ticket de una familia va a la coordinadora de la educadora de su hijo y **la educadora nunca lo ve** (puede ser una queja sobre ella). La coordinadora o el Service Admin pueden abrir un ticket "on behalf of" una familia (por ejemplo, tras una llamada); esa familia no lo ve.
- Email a quien pidió cuando hay respuesta y cuando se resuelve, **sin el texto** (puede hablar de niños): solo el código y el enlace. Un solo email aunque haya varias respuestas sin leer.
- Punto azul en la fila y número en el icono Help cuando hay algo nuevo para la persona (misma regla que `riskcare`).
- Historial de lo que pasó (tomado, soltado, reasignado, cambios de estado y prioridad), que no se borra.
- Sin tiempo real: el ticket se recarga al abrirlo y tras cada acción.
- NQSphere support (en `riskcare`, "FDC One"): el Service Admin escribe a la plataforma e Irene contesta desde su propio Helpdesk.

### Qué cambia respecto a riskcare

1. **A quién llega un ticket lo decide su tipo** (el cambio más grande). Irene, 05/12/2026: "Sí, por tipo". Cada tipo dice "quién puede elegirlo" y "a dónde va":
   - **Their coordinator**: la coordinadora de la educadora, sacada de The Team (`team_links`, tipo coordinator). Para una assistant o una familia, la de su educadora. Si la educadora no tiene coordinadora, va al service office (y The Team ya avisa de educadoras sin coordinadora).
   - **Service office**: quien tenga la cadena nueva "atender todos los tickets" (hoy, Helen Clark, Service Admin). Ahí van también los tickets de las coordinadoras.
   - **NQSphere support**: solo en tipos que elige el Service Admin; preguntas sobre la plataforma.
   - En `riskcare` llegaba a **todas** las personas nombradas en **cualquier** cadena de aprobación de la educadora (varias coordinadoras a la vez), y había dos casos especiales con su propia lógica en la base de datos: "FDC One" y "Report an Error" (solo al FDC admin). Con el destino en el tipo, los tres son lo mismo.
   - Pros: una sola regla; la persona sabe a quién llega; un error de la app y una duda de cuidado van a sitios distintos sin código especial. Contras: hay que pensar bien los tipos de partida (cada servicio los cambia).
2. **La ventana de nuevo ticket dice a quién va** ("Goes to: Anna Lee, your coordinator") antes de enviar. En `riskcare` no se veía.
3. **Tipos como botones** en la ventana (son pocos y se ven todos), no un desplegable.
4. **"This is stopping my work"** sube la prioridad a High al crear el ticket. Quien pide no elige prioridad. En `riskcare` era una marca aparte y la prioridad se quedaba en Normal.
5. **Vistas de quien atiende**: "To handle" (lo que le llega: lo suyo y lo que nadie ha tomado todavía), "All" (solo con la cadena de todo el servicio) e "I asked" (lo que pidió ella). En `riskcare`, "Assigned to me" no enseñaba los tickets nuevos sin tomar y había que ir a "All" para encontrarlos. Lo demás (asignado a, tipo, prioridad, estado) se filtra desde la cabecera de la lista común (`components/list/data-list.tsx`); "Nobody yet" es un valor más de "Assigned to".
6. **Quien solo pide** (educadora, assistant, familia) ve la misma lista sin selector ni columna "From", con una columna **"Goes to"**.
7. **"Waiting for you"** (quien pidió) y "Waiting for Sarah" (quien atiende), en vez de "Waiting for requester".
8. **El ticket es una página con dirección propia** (`/helpdesk/HD-0028`), no una ventana encima de la lista (Irene, 05/12/2026: "Página propia"): el To do, la campana y el email abren el ticket directamente (en `riskcare` el email llevaba a la lista); funciona mejor en el móvil; "← Helpdesk" vuelve a la lista como estaba. Contra: se sale de la lista (vuelve igual, la lista común lo recuerda).
9. En el ticket: **"Send and resolve"** en un clic; las **notas internas en amarillo** para que no se confundan con una respuesta; el historial (tomado, cambios de estado…) **dentro de la conversación**, en gris, en vez de en una caja aparte. A la familia no se le enseña el historial (como en `riskcare`).
10. **Cerrar el ticket** (Irene, 05/12/2026: "Sí, sin estrellas"). Cuando se resuelve, quien pidió ve "Did this solve it?" con dos botones: "Yes, close it" (cierra) y "No, I still need help" (lo reabre con su mensaje). Si no contesta, se cierra solo a los 7 días. Sustituye a las estrellas de 1 a 5 y al botón Close. Pros: un paso en vez de dos; da el dato que importa ("¿se resolvió a la primera?"). Contra: se pierde la nota de 1 a 5.
11. **Tipos de ticket desde el propio Helpdesk** (rueda junto al título, solo para quien tiene la cadena de todo el servicio), no desde Organisation settings. Lista común con Type, Who can choose it, Goes to y Tickets; Archive en vez de borrar si ya hay tickets. NQSphere da a cada servicio nuevo una lista de partida.
12. **Sin el interruptor "Helpdesk active"**: lo decide el módulo contratado y la cadena de cada rol, como en el resto de NQSphere.
13. **Avisos con las piezas comunes**, sin nada propio:
    - To do (inicio): "X is waiting for your answer" para quien pidió; "N tickets nobody has taken" para quien recibe (rojo si es High o Critical, o tras 2 días laborables).
    - Número en Help (barra de comunicación) = tickets con algo nuevo para la persona.
    - Email nuevo, solo para quien recibe y solo si el ticket es High o Critical. Los de Normal y Low se ven en To do.
14. **Analytics de Helpdesk** (en `riskcare`, el Dashboard con tiempos y gráficos) queda fuera de este diseño: se hace con Reports (`base-reports.md`) cuando haya datos.

### Tipos de partida (cada servicio los cambia)
| Tipo | Quién puede elegirlo | Va a |
|---|---|---|
| Care question | Educator, Assistant, Parent | Their coordinator |
| Roster and relief | Educator, Assistant | Their coordinator |
| Home and safety | Educator | Their coordinator |
| Families and enrolments | Educator, Parent | Their coordinator |
| Training and documents | Educator, Assistant, Coordinator | Service office |
| Payments and fees | Educator, Parent | Service office |
| Problem with the app | Educator, Assistant, Coordinator | Service office |
| Ask NQSphere | Service Admin | NQSphere support |

### Cadenas
- `COMMUNICATION.HELPDESK` (ya existe en el menú): abrir tickets y ver los suyos; la coordinadora, además, los de sus educadoras por la relación de The Team.
- Nueva, `COMMUNICATION.HELPDESK.ALL`: ver y atender todos los tickets del servicio (vista "All"), recibir los del service office y cambiar los tipos. Para el Service Admin.
- Irene, como master admin, recibe los de NQSphere support con una cadena de plataforma. **Opción** (Claude, 06/12/2026), igual que hizo Ideas con `PLATFORM.IDEAS.MANAGE`: se llamaría `PLATFORM.HELPDESK.SUPPORT` y abriría la entrada del menú con `alsoAuth` (el master admin no tiene servicio, así que no puede tener `COMMUNICATION.HELPDESK`).

### Quejas: no van en Helpdesk (05/12/2026)

**Decidido** (Irene, 05/12/2026: "eso serán complaints"). Las quejas de las familias no son un tipo de ticket: van al menú **Complaints** (Governance, `base-menu-basico.md`), que se diseña en su propio hilo. Se quita el tipo "Feedback or complaint" de los tipos de partida y del boceto. Responde también a la propuesta "Report a complaint dentro de Helpdesk o Incident" de `base-menu-basico.md`.
- **Pendiente:** si desde Helpdesk conviene un enlace "Want to make a complaint?" que lleve a Complaints (por ejemplo, en la ventana de nuevo ticket de una familia). Se decide con Complaints.

## Piezas comunes: qué usa Helpdesk de lo ya construido (revisado 06/12/2026)

Updates (Noticeboard) e Ideas ya están construidos; Chat tiene el diseño decidido como base y espera a Helpdesk. Revisado su código y sus `base-*.md` el 06/12/2026. Helpdesk se construye **encima de lo que ya existe**, sin hacer piezas paralelas.

**Se usa tal cual** (no hay nada que decidir):
- **Números de la barra de comunicación**: `lib/menu/comm-counts.ts`. Helpdesk añade su contador `helpdesk` (la bola de "Help": tickets con algo nuevo para la persona).
- **To do**: `lib/todo/providers.ts`. Helpdesk añade su proveedor (tickets nuevos sin atender para quien recibe; "Did this solve it?" para quien pidió).
- **Ficheros**: el bucket privado común (`FILES_BUCKET`, `lib/files/bucket.ts`), en una carpeta de Helpdesk, subida directa desde el navegador, fotos reducidas antes de subir (`lib/files/shrink-image.ts`) y enlace firmado de una hora con `signPaths` (`lib/files/sign.ts`; unificado el 06/12/2026). Límite de tamaño, `MAX_FILE_BYTES`, el mismo que Updates.
- **Selector pequeño de vistas**: `components/app-shell/segmented-links.tsx` para "To handle / All / I asked" y "Open / Resolved", como Board / Sent.
- **Lista**: `components/list/data-list.tsx` para la lista de tickets y la de tipos.
- **Reglas en la base de datos**, como Updates e Ideas: tablas que solo se leen con RLS, todo lo que escribe pasa por funciones (`helpdesk_*`), y la app usa la sesión de la persona, no la clave de servicio.

**Acordado con el hilo de Chat. Decidido** (Irene, 06/12/2026: "Sí, decidido"). Es lo mismo que el apartado "Opción – piezas comunes" de `base-chat.md`:
1. **Texto plano en todo el ticket**: la descripción y las respuestas, con saltos de línea y enlaces que se pueden pulsar. Las capturas van como adjuntos. El editor con formato de Updates (`components/rich-text/`) queda para lo que se **publica**.
   - Se estudió usar el editor con formato en los tickets. Pros: listas de pasos y capturas dentro del texto. Contras: dos cajas de escribir distintas en el mismo ticket, o una caja pesada para responder. Claude se queda con el texto plano, que ya estaba en el diseño decidido de Helpdesk y es lo mismo que Chat.
2. **Una sola pieza de conversación para Chat y Helpdesk** (nueva, `components/messages/`):
   - **Lista de mensajes**: autor, rol, hora, texto, adjuntos, separadores de día y líneas grises de actividad ("Anna Lee took the ticket", "Status: Waiting for Sarah"). En Helpdesk, esas líneas son el History del ticket.
   - **Dos aspectos**: burbujas para Chat y filas para Helpdesk, como el boceto `#ticket`.
   - **Caja de escribir**: texto, Attach y un segundo modo opcional. En Helpdesk es "Internal note" (amarillo); en Chat no hay segundo modo, pero sí voz y @menciones.
   - **Sin likes ni Reply**: los comentarios de Updates e Ideas siguen con `components/comments/comment-thread.tsx`, porque son otra forma de hablar.
   - **Lo construye el primer hilo que llegue**, con los dos aspectos ya pensados, y el otro lo usa sin copiarlo. Según Chat (06/12/2026), seguramente Helpdesk, porque Chat aún no tiene código.
3. **Adjuntos**: la subida que hoy está dentro de `components/noticeboard/composer.tsx` pasa a `lib/files/`, para que la usen Chat y Helpdesk sin copiarla.
   - También la hace el primero que llegue, y avisa al hilo de Updates.
   - Límites de Helpdesk: 5 por mensaje, 10 MB cada uno.
4. **Visto / nuevo**: cada menú lo guarda en su tabla. En Helpdesk, la última vez que cada persona abrió cada ticket; de ahí salen el punto azul y la bola de Help.
5. **Email**: el mismo formato para los cuatro (corto, sin contenido, con enlace directo, enviado con `lib/email/resend.ts`).
   - Helpdesk envía en el momento: al que pidió el ticket, cuando hay respuesta o cuando se resuelve; y a quien recibe, si es High o Critical.
   - No necesita el proceso automático (pg_cron) que piden Updates y Chat.
6. **A quién le llega**: la coordinadora de la educadora sale de `works_with` (The Team), la misma función que usan Updates y Chat. No hace falta otra.

**Lo que no se une** (Claude, 06/12/2026):
- **Las categorías de Ideas y los tipos de Helpdesk.** Un tipo de Helpdesk decide a quién llega el ticket. Una categoría de Ideas es solo una etiqueta con código y color. Juntarlas complicaría las dos.
- **El History.** Cada menú guarda su registro de cambios en su tabla (Ideas: `idea_events`). Helpdesk lo enseña dentro de la conversación, no en un panel aparte.
- **Tiempo real**: Helpdesk no lo necesita en la primera versión. Si Chat monta Supabase Realtime, el ticket abierto puede escuchar igual más adelante.

**Con Ideas, "Report an Error"**: hoy lleva a `/helpdesk` (`app/(app)/ideas/page.tsx`). Al construir Helpdesk, la dirección será `/helpdesk?new=app-problem`: abre la ventana de ticket nuevo con el tipo "Problem with the app" ya elegido. Es un cambio de una línea en el fichero de Ideas, y se avisa a ese hilo.

**Con Chat**: el chat entre la administradora maestra y el FDC admin se quita de Chats y pasa a Helpdesk. Ya está en el diseño decidido: el tipo "Ask NQSphere" va a NQSphere support, es decir, a Irene. Contestado al hilo de Chat el 06/12/2026.

## Construcción, fase 1 (Claude, 06/12/2026)

Irene (06/12/2026): "Sí, empieza". Estado: **construido; SQL ejecutado por Irene (06/12/2026)**. Falta probarlo con cada rol.

**SQL** (en el chat, no en ficheros):
- **Cadenas.** `COMMUNICATION.HELPDESK` se crea si no existía. Nuevas: `COMMUNICATION.HELPDESK.ALL` y `PLATFORM.HELPDESK.SUPPORT`.
  - Reparto inicial: Helpdesk para Service Admin, Coordinator, Educator, Assistant y Parent; `.ALL` para Service Admin; `.SUPPORT` para Master Admin.
  - Irene lo cambia en Roles.
- **Tablas.** `helpdesk_types`, `helpdesk_tickets`, `helpdesk_messages` (mensaje, nota interna o línea de actividad) y `helpdesk_reads` (la última vez que cada persona abrió cada ticket).
  - Ninguna tabla tiene política de lectura. Solo leen y escriben las funciones `helpdesk_*`, como en Ideas.
- **Tipos de partida.** Los 8 tipos se crean en todos los servicios que ya existen, y en cada servicio nuevo con un trigger.
- **Destino.** Se calcula al crear el ticket (`helpdesk_route`) y se guarda en el ticket: quién lo recibe y de qué educadora trata.
  - Si después cambia la coordinadora en The Team, el ticket se queda con la de antes. Quien ve todo el servicio lo ve igual, y se puede reasignar.
- **Cerrado a los 7 días.** No hay proceso automático: un ticket resuelto que lleva más de 7 días sin respuesta se lee como "Closed".

**Código:**
- **`/helpdesk`**: la lista común.
  - Vistas To handle / All / I asked y Open / Resolved.
  - Take en la fila.
  - Ventana New ticket: tipos como botones, "Goes to" antes de enviar, adjuntos, "This is stopping my work" y "Who is it for?" para escribir por una familia.
  - Rueda de los tipos, con la lista común y la ventana de editar.
- **`/helpdesk/HD-0028`**: el ticket, en su propia página.
  - La conversación usa la pieza común.
  - Reply / Internal note, Send, Send and resolve.
  - Estado, Take / Release / Reassign, prioridad.
  - "Did this solve it?" para quien pidió.
  - NQSphere support entra por el id del ticket, porque ve todos los servicios.
- **Avisos.**
  - To do: "Waiting for your answer", "Did this solve it?" y "N tickets nobody has taken" (en rojo si alguno es High o Critical o lleva más de 2 días laborables).
  - Bola de Help: tickets con algo nuevo.
  - Email: a quien pidió, cuando hay respuesta o se resuelve (uno solo hasta que vuelve a abrir el ticket); a quien recibe, si el ticket nace High.
- **Ideas.** "Report an Error" abre `/helpdesk?new=app-problem`: la ventana de ticket nuevo con "Problem with the app" ya elegido.

**Piezas comunes nuevas** (Decidido con Chat, 06/12/2026):
- `components/messages/message-list.tsx` y `message-box.tsx`. Chat ya las está ampliando: ediciones, voz, @menciones.
- `lib/files/upload.ts`: la subida al bucket privado, sacada del Noticeboard. `components/noticeboard/composer.tsx` ya la usa; es el mismo código de antes, cambiado de sitio.

**Límites de esta fase** (Opción, para que Irene diga):
- **NQSphere support no puede adjuntar ficheros.** La regla del bucket solo deja subir a la carpeta del propio servicio, y el master admin no tiene servicio. Para dejarle, habría que tocar esa regla (es común) o subir los ficheros pasando por el servidor.
- **Fuera de esta fase:** el email "Remind", el enlace "Want to make a complaint?" y Analytics (va con Reports).
- **Quién escribe por una familia:** el Service Admin (`.ALL`), a cualquier familia del servicio; la coordinadora, a las familias de sus educadoras. Se decide por el **nombre del rol** "Coordinator", igual que en la pantalla para enseñar "To handle". Si un servicio renombra el rol, hay que cambiarlo.

**Probado** (06/12/2026):
- `npm run typecheck` y `npm run lint` sin errores.
- En el navegador, sin el SQL, con una persona de Koolanga: `/helpdesk` y `/helpdesk/HD-0001` dicen "The Helpdesk is not ready yet", y To do no da error.

- Con el SQL ejecutado (06/12/2026), como Service Admin de Koolanga, en el navegador (ancho de móvil):
  - La lista carga. La rueda enseña los 8 tipos de partida. `?new=1` abre la ventana de ticket nuevo.
  - **"Ask NQSphere"**: "Goes to" dice NQSphere support. Se creó HD-0002. La vista de quien pidió está bien: sin nota interna ni controles; Goes to, prioridad y tipo.
  - **"Who is it for?" con una familia**:
    - Salen solo los tipos de Parent.
    - "Care question" va a las coordinadoras de las educadoras de sus hijos ("Goes to Helen, Louella · Coordinator of Adriana, Aura").
    - Se creó HD-0001, con la línea "wrote it for… The family does not see it".
  - En HD-0001:
    - Take, prioridad High, nota interna y "Send and resolve" funcionan, cada uno con su línea de actividad.
    - Sale en All + Resolved.
  - **Tickets de prueba:** HD-0001 y HD-0002 ("please ignore") se quedan en Koolanga. Irene los borra si quiere.
- Errores de consola que no son de Helpdesk:
  - `chat_unread` no existe: falta el SQL de Chat.
  - `usePathname()` fuera de `<Suspense>` en `MobileMenuProvider`: lo arregló el hilo del menú lateral (06/12/2026).

**No probado:**
- Con otros roles (educadora, coordinadora, familia, master admin): la lista de abajo.
- "Did this solve it?", Release, Reassign, editar tipos, adjuntos, To do con datos y la bola de Help.
- La ventana "New update" del Noticeboard tras el cambio de la subida. En el navegador de pruebas la página no llegó a cargar su JavaScript, porque el panel estaba oculto; el cambio es el mismo código movido de fichero.
- Los emails.

**Lista de pruebas para Irene** (después del SQL):
1. **Educadora:** New ticket.
   - Los tipos salen como botones.
   - Al elegir "Care question", "Goes to" dice su coordinadora.
   - Sin coordinadora en The Team, dice "Service office".
   - Envíala con un PDF: se abre la página HD-0001.
2. **Coordinadora:**
   - En To handle sale el ticket con el punto azul, y en To do "1 ticket nobody has taken".
   - Reply sin tomarlo: se lo queda ("took the ticket").
   - Añade una Internal note: sale en amarillo.
   - Pon la prioridad en High.
3. **Educadora:**
   - Ve la respuesta y no la nota. La bola de Help y To do la avisan si está "Waiting for you".
   - Llega el email, sin el texto.
4. **Coordinadora:** Send and resolve.
5. **Educadora:**
   - Sale "Did this solve it?". "No, I still need help" con un texto lo reabre.
   - Después, resuelto otra vez, "Yes, close it" lo cierra.
6. **Familia:**
   - Ticket de "Care question": va a la coordinadora de la educadora de su hijo.
   - La educadora no lo ve, ni en su lista ni con la dirección.
   - La familia no ve las líneas de actividad.
7. **Service Admin:**
   - Ve "All" y la rueda de tipos: crear, archivar, borrar uno sin tickets.
   - "Ask NQSphere" solo deja Service Admin.
   - Desde New ticket, "Who is it for?" con una familia: la familia no lo ve.
8. **Master Admin:**
   - Le sale Helpdesk en el menú, con "NQSphere support" y la columna Service.
   - Contesta un "Ask NQSphere" sin adjuntos.
9. **Reassign** a otra coordinadora: le sale en To handle.
10. **Got a Good Idea? → Report an Error:** abre New ticket con "Problem with the app" elegido.

## Pendiente
- Añadir la fila del boceto a `base-bocetos.md` (no se ha tocado: otros hilos lo editan a la vez).
- ~~Irene: decir si lo acordado con Chat pasa a Decidido.~~ Decidido (Irene, 06/12/2026).
- ~~Irene: ejecutar el SQL de Helpdesk.~~ Hecho (06/12/2026).
- Irene: seguir la lista de pruebas de "Construcción, fase 1" con cada rol.

## Antecedente: el Helpdesk de riskcare (08/11/2026)

Lo que se decidió para la app vieja. Sirve de referencia; lo que vale para NQSphere está arriba.

### Una sola pantalla, sin pestañas (08/11/2026)

**Estado (en riskcare): Decidido** (Irene, 08/11/2026: "Sí, impleméntalo", y confirmó por separado "abrir solo los abiertos", el selector para quien recibe tickets y NQSphere como etiqueta).

- **Renombrado (Irene, 08/11/2026): NQSphere ya no se llama así, ahora es "FDC One".** Cambiado en los textos visibles de Helpdesk (botón del selector, etiqueta, "New Ticket to FDC One", ventanas, mensajes de error, textos del (i) y el nombre de la administradora maestra dentro de un ticket). Después (Irene, 08/11/2026: "Sí, en toda la app") también en el resto de los textos visibles: Improvements, Roadmap, panel de cuenta, nombre del chat y de las actualizaciones, y los PDF de facturas y certificados (propiedad "Producer" y nombre del emisor por defecto). Los nombres internos del código (`nqsphere`, `to_nqsphere`, migraciones) y los comentarios no se tocan. **Pendiente:** los mensajes de error que lanza la base de datos (`migration_helpdesk_nqsphere.sql`: "Only an FDC admin can write to NQSphere.", "NQSphere has nobody to receive tickets yet.") siguen con el nombre antiguo; cambiarlos exige SQL. (Nota de 05/12/2026: el 04/12/2026 Irene decidió que la app nueva se llama NQSphere.)
- Cabecera fija (Irene, 08/11/2026): el título, la barra de herramientas (buscador, selectores, botón de Analytics, New Ticket) y los nombres de las columnas quedan fijos al hacer scroll, igual para todos los roles. El título se marca con `data-sf-head`, como en Transport; la barra y los nombres de columna ya van fijos en `FloatingList`.
- Qué es FDC One (antes NQSphere): tickets que el FDC admin escribe a NQSphere (la administradora maestra). Decisión anterior de Irene, 22/10/2026, en el código.
- Pantalla única para todos los roles (`components/helpdesk/helpdesk-page.tsx`), sin pestañas:
  - Educadora, asistente y familia: una sola lista con sus tickets, sin selector de vista.
  - Coordinadora y FDC admin: selector "All / Assigned to me / Created by me" en la barra de herramientas, junto al buscador. La administradora maestra tiene "All / Assigned to me".
  - Segundo selector para todos: "Open / Resolved". Por defecto Open (New, In progress, Waiting). Resolved incluye Resolved y Closed.
  - NQSphere (solo FDC admin): etiqueta morada en la fila (en All y Created by me) y una cuarta vista "NQSphere" en el selector, con su bola de avisos. "Created by me" del FDC admin incluye los tickets que escribió a NQSphere.
  - La pestaña Dashboard desaparece: botón redondo con icono (`AnalyticsRoundLink`, reutilizable) junto a "New Ticket" que lleva a Analytics > Helpdesk. La administradora maestra no lo tiene.
- Direcciones antiguas: `?tab=resolved` abre el lado Resolved; `?tab=dashboard` o un valor desconocido abren la vista por defecto. `?tab=nqsphere&new=ideas` (Improvements) sigue funcionando.

### Pendiente (en riskcare)

- **Opción (no decidido):** el botón general "Analytics" del menú se mantiene por ahora. Más adelante se irán poniendo accesos redondos en cada sitio donde pertenezcan y se quitará. Para coordinadora y admin podría quedarse como vista conjunta.
- **Pendiente:** comprobar la pantalla en el navegador con cada rol (no se pudo probar visualmente al implementarlo).
