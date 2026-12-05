# Updates (Noticeboard)

Hilo "Communications – Updates". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Este documento tiene dos partes:
1. **NQSphere: diseño desde cero (05/12/2026)**: la propuesta nueva. Es la que vale para NQSphere.
2. **Lo que se hizo en riskcare (08-09/11/2026)**: lo que ya estaba escrito aquí. Se deja como referencia de lo que Irene decidió entonces; no se aplica a NQSphere salvo que Irene lo diga.

## NQSphere: diseño desde cero (05/12/2026)

**Estado: Opción** (todo el apartado). Irene pidió repensar Updates: "el diseño viejo era mejorable". Boceto para revisarlo con ella.

Boceto: http://localhost:4317/nqsphere-noticeboard.html
- `#feed` educadora leyendo, `#feed-done` después de confirmar, `#parent` familia, `#admin` Service Admin.
- `#new` ventana de escribir (Service Admin), `#new-educator` la misma ventana para una educadora que necesita aprobación.
- `#sent` lo que he enviado (lista), `#readers` quién lo ha visto y confirmado, `#approve` la ventana común de Approvals.
- `#todo` cómo sale en To do del inicio. (La opción B, `#inbox`, se quitó el 05/12/2026: Irene eligió el muro.)

### Para qué sirve

Un update es un **anuncio** de la organización a su gente: el servicio a su equipo y a sus familias, la coordinadora a sus educadoras, la educadora a sus familias. Va en una dirección. Para hablar está Chats; para guardar documentos, Knowledge Base.

Por eso lo importante es: que llegue a quien tiene que llegar, que se vea qué es nuevo y, cuando importa (un procedimiento nuevo, las cuotas del año), **saber quién lo ha leído**. Esto último no existía en riskcare.

### Qué cambia respecto a riskcare y por qué (Opción)

| riskcare | NQSphere (propuesta) | Por qué |
|---|---|---|
| Permisos con modos View only / Direct / With approval por rol y por audiencia (staff, parents), en los ajustes del servicio, más un valor propio por persona, más la casilla "Can publish as the service" | Cadenas de NQSphere para leer, aprobar y firmar como el servicio. **Quién publica lo decide cada servicio** (Decidido, Irene, 05/12/2026); cómo se hace está **Pendiente** (ver "Quién puede publicar") | Ya existe la pieza de roles y excepciones (`base-usuarios-autorizaciones.md`) |
| Cadenas de aprobación propias, con niveles (`staff_approvers`) | La pieza común **Approvals** (`base-todo-aprobaciones.md`), un nivel | Una sola bandeja para todo. Decidido para toda la app el 04/12/2026 |
| Pantallas distintas por rol: Service Board y Parent Board para educadoras; Board, My posts, To approve y Scheduled para coordinadoras | **Una sola pantalla** para todos: Board. Quien escribe tiene además **Sent** | CLAUDE.md: no repetir pantallas por rol. Lo que cambia por rol son los datos y las opciones |
| Ventana en 4 pasos (Recipients, Create, Publish settings, Summary) para unos, y 1 paso para otros | **Una sola ventana, en una página**: el texto a la izquierda, a quién, de parte de quién, opciones y cuándo a la derecha. A quien no tiene una opción no le sale | Más rápido; la misma ventana para todos |
| Likes, comentarios, respuestas y likes de comentarios en todos los posts | **Se quedan, como Facebook. Decidido** (Irene, 05/12/2026: "sí a comentarios y likes porque debe ser como Facebook"). Like y Comment en cada update; Like y Reply en cada comentario. Opción: quien publica puede apagarlos solo en un update | Claude había propuesto quitarlos. Ver el aviso de privacidad más abajo |
| No había confirmación de lectura; solo la bola de "nuevo" | **"Ask them to confirm"** con fecha (**Decidido** en lo esencial, Irene, 05/12/2026: "puede haber updates que necesitan expresamente decir que se ha visto o que se ha entendido"). Quien publica elige "They have seen it" o "They have read and understood it" (Opción). Sale en el To do de cada lector hasta que confirma. Quien publica ve quién lo ha visto y quién ha confirmado, y puede enviar un recordatorio | Es lo que piden las inspecciones: poder demostrar que el equipo leyó un procedimiento |
| Portada tipo Facebook, 3 bloques con foto a la derecha y "Next dates" a la izquierda | Fuera. **Decidido** (Irene, 05/12/2026: "creo que sí") | Mucho trabajo y piezas propias para poco uso. Las fechas ya están en "Coming up" del inicio (`base-menu-basico.md`) |
| — | **Pin to the top** hasta una fecha | Lo urgente no se pierde debajo de lo nuevo |
| — | **Show until** (opcional) y "End now": deja de verse en el Board, pero sigue en la búsqueda | Un aviso de una excursión no tiene que quedarse para siempre |
| — | **Also send it by email** (opcional, por update) | Para lo importante, sobre todo con familias que entran poco |

### La pantalla: Board (igual para todos)

- **Todo el ancho de la pantalla. Decidido** (Irene, 05/12/2026, al ver el boceto: "me gusta pero si se aprovecha el ancho de la pantalla"). Es la misma regla que en el inicio (`base-menu-basico.md`): sin ancho máximo; la columna derecha ocupa el 30 % del ancho y nunca menos de 340 px, y el muro ocupa el resto. En la lista de lectores, la tarjeta del update ocupa el 35 % y nunca menos de 420 px. Aplicado en el boceto.
  - Aviso de Claude: en pantallas muy anchas las líneas de texto de cada update son largas y se leen peor. A 1920 px todavía se leen bien. Si un día molesta, se limita el ancho del texto dentro de la tarjeta, sin estrechar la tarjeta (Opción, no aplicada).

- Tarjetas, la más nueva arriba; las fijadas, primero. Cada tarjeta: quién la envía (persona o el servicio, con su logo), **a quién va** ("All staff", "My families"…), cuándo, título, texto, adjuntos y fotos.
- Las no leídas llevan una raya azul y "New". Arriba: buscador y filtros rápidos **All · Unread · To confirm · From me** ("From me", solo quien escribe).
- Si pide confirmar: una franja naranja "Please confirm you have seen this by …" con el botón **I have seen it**, o "… read and understood this …" con **I have read and understood it**, según lo que eligió quien lo publica. Al pulsarlo, la franja pasa a verde con la fecha.
- **Like y Comment** en cada update, como Facebook (**Decidido**, Irene, 05/12/2026). Debajo, "You and 14 others" y el número de comentarios. Cada comentario tiene Like y Reply.
- Columna derecha "Waiting for you": lo que tiene que confirmar y, a quien aprueba, cuántos updates esperan en Approvals.
- En las tarjetas que he enviado yo (o como el servicio, si tengo esa cadena) se ve **Seen by 15 of 24 · Confirmed by 9 of 24**, que abre la lista de lectores. El resto no ve esos números.
- **Familias**: la misma pantalla. Leen, dan like, comentan y confirman. No escriben updates: para hablar con la educadora o la oficina, Chats.
  - **Aviso de privacidad (Claude, 05/12/2026)**: el comentario de una familia lo leen, con su nombre, todas las personas a las que llega el update (otras familias incluidas). Por eso quien publica puede apagar likes y comentarios en un update concreto (Opción). Más adelante se puede pensar en moderar (ocultar un comentario).
- **Muro, como Facebook. Decidido** (Irene, 05/12/2026, al ver la bandeja tipo email: "no me gusta, el primer boceto"). Descartada la opción B (lista de títulos a la izquierda y el update a la derecha, como Outlook); se quitó del boceto.

### La ventana de escribir (una para todos)

- **Title** (nuevo; en riskcare no había) y el texto con formato. **Decidido** (Irene, 05/12/2026, con la barra del boceto: "me gustaría tener estas opciones"): negrita, cursiva, subrayado, lista con viñetas, lista numerada, enlace e imagen dentro del texto. Adjuntos: PDF o fotos, hasta 10.
- **To**: chips de grupos y "Choose groups or people". Los grupos se actualizan solos (quien entra después también lo lee). Abajo, "Reaches 24 people today".
  - Service Admin: Everyone, All staff, All families, por rol, o personas.
  - Coordinadora: lo mismo dentro de su alcance (sus educadoras, las familias de sus educadoras), más todo el staff si tiene la cadena.
  - Educadora: **My families** (las familias de los niños que cuida), All staff si tiene la cadena, o personas de su alcance.
  - El alcance sale de las relaciones comunes (lo suyo, su equipo, todo el servicio: `base-usuarios-autorizaciones.md`), no de reglas propias de este módulo.
- **From**: su nombre o el del servicio (solo con la cadena de firmar como el servicio). Quien lee ve el servicio; el Service Admin sigue viendo quién lo escribió.
- **Options**:
  - **Ask them to confirm**: "They have seen it" o "They have read and understood it", y la fecha.
  - Pin to the top (hasta una fecha).
  - **Likes and comments**: encendido siempre; se puede apagar solo en ese update (Opción).
  - Also send it by email.
- **When**: Publish now o Schedule (fecha y hora).
- Botones: **Save draft** y **Publish**, o **Send for approval** si su rol lo necesita (dice quién lo aprueba).
- Editar un update publicado: la misma ventana; la tarjeta dice "Edited". Si pedía confirmar, la ventana pregunta si hay que volver a confirmar (Opción).

### Sent (solo quien escribe)

- Selector **Board / Sent** en la fila del título, como Helpdesk.
- Es una lista con la pieza común `components/list/data-list.tsx`: Title, To, From, Status (Draft, Scheduled, Waiting for approval, Published, Ended), Published, Seen y Confirmed (barras con "9 of 24"). Ordenar y filtrar desde la cabecera, buscar en todas las columnas.
- Cada persona ve lo suyo. Quien puede firmar como el servicio ve también todo lo que sale a nombre del servicio, aunque lo escribiera otra persona, para poder corregir o mover un programado (lo mismo que Irene decidió en riskcare el 09/11/2026 para Scheduled).
- Sustituye a My posts, Scheduled y To approve de riskcare. Lo que otros envían para aprobar va a Approvals, no aquí.

### Quién lo ha leído (al abrir un update de Sent)

- Arriba: Seen 15 of 24, Confirmed 9 of 24, y Edit, Unpin, End now y Delete.
- Lista común de lectores: Person, Role, Seen, Confirmed. Filtrada por "Confirmed: No", el botón **Remind the 15 who have not confirmed** envía un aviso (y un email si el update se envió por email) solo a esos.
- Al lado, el update tal como lo ven.

### Avisos (Opción)

- **News** (barra de comunicación de abajo): número de updates no leídos.
- **Cuándo cuenta como visto**: cuando el update sale en su pantalla (Opción; Irene, 05/12/2026: "el resto me da igual"). Lo que importa a Irene es la confirmación expresa, y esa es un botón.
- **To do**: solo los updates que piden confirmar ("Confirm you have seen: …" o "Confirm you have read and understood: …", naranja; roja pasada la fecha). Al autor, pasada la fecha, una fila: "15 have not confirmed: …". Se calcula en el momento, como todo To do (`base-todo-aprobaciones.md`).
- **Email**: solo si el update lo marca.

### Datos (sin SQL hasta que Irene apruebe el diseño)

- `updates`: servicio, autora, si sale como el servicio, título, texto, audiencia (grupos y personas), fijado hasta, qué confirmar (visto o leído y entendido) y antes de cuándo, likes y comentarios encendidos, enviar por email, publicar en, mostrar hasta, estado (draft, waiting, scheduled, published, ended) y fecha de edición.
- `update_files`: los adjuntos.
- `update_reads`: una fila por persona y update, con visto y confirmado. Sale de aquí la lista de lectores y el To do.
- Aprobación: `approval_requests` con un tipo nuevo `noticeboard`.
- Likes y comentarios (con sus likes y respuestas): con la pieza común (ver abajo).

### Plan técnico (Decidido, 05/12/2026)

Irene (05/12/2026): "constrúyelo ya" y "veamos a nivel de ingeniería de desarrollo qué es lo mejor". Propuesta de Claude. **Decidido** (Irene, 05/12/2026: "lo demás ok"), con un cambio en el punto 3 (texto con formato, no texto plano):
1. **Las reglas en la base de datos.** Quién lee, quién publica, quién ve los contadores: RLS y funciones en Supabase, como el resto de NQSphere (`has_auth`, `my_service_id`, `works_with`). La app usa la sesión de la persona, no la clave de servicio. Así una regla no se puede saltar desde otra pantalla.
2. **Destinatarios en una tabla, no en un JSON.** Una fila por destino (un rol, una persona o "my team"). Una función dice si alguien puede leer un update. Los grupos son dinámicos: quien entra después también lo lee.
3. **Texto con formato. Decidido** (Irene, 05/12/2026: "me gustaría tener estas opciones"): negrita, cursiva, subrayado, viñetas, lista numerada, enlace e imagen. Claude había propuesto texto sin formato.
   - Cómo (Opción de Claude): editor **Tiptap** (librería nueva, versión fija). El texto se guarda como estructura (JSON), **no como HTML**, y la app lo pinta con su propio código, que solo sabe pintar esas siete cosas: no se puede colar código peligroso. Los enlaces solo pueden ser http, https o mailto. Las imágenes del texto van al mismo almacén privado que los adjuntos.
   - Se guarda también el texto plano, para buscar y para el email de la fase 2.
   - Es pieza común: el editor va en `components/rich-text/`, para que Helpdesk e Ideas lo usen igual.
4. **Visto y confirmado en una tabla** (persona, update, visto, confirmado). De ahí salen la bola de News, la lista de lectores y el To do, calculados en el momento: sin tareas guardadas.
5. **Likes y comentarios: tablas de este módulo, pantalla común.** El componente del hilo de comentarios se hace para que lo usen los cuatro menús, pero cada menú tiene sus propias tablas. Una tabla única "comentarios de cualquier cosa" complica la seguridad (cada fila tendría que preguntar a otro módulo si se puede leer). Esto es pieza común: se apunta para el hilo principal.
6. **Ficheros en un bucket privado de Supabase**, subidos directamente desde el navegador con un enlace firmado (sin pasar por el servidor de la app, que limita el tamaño). Las fotos se reducen en el navegador antes de subir.
7. **Aprobación con la pieza común**: tipo `noticeboard` en `approval_requests` y un trigger que publica el update o lo devuelve, igual que Digital Devices.
8. **Muro por páginas**: carga 20 updates y "Show more". Con los años serán miles.
9. **Programar sin procesos nocturnos**: un update programado tiene su fecha y simplemente no se ve hasta entonces. Lo que sí necesita un proceso es enviar el email a esa hora (fase 2).
10. **Quién publica, mientras no exista la pieza general:** dos cadenas, `COMMUNICATION.NOTICEBOARD.POST` (con aprobación) y `COMMUNICATION.NOTICEBOARD.POST_DIRECT` (sin aprobación), más `.AS_SERVICE` (firmar como el servicio) y `.APPROVE`. Irene las reparte en Roles. Cuando exista la pieza para que cada servicio active cadenas, se enchufa sin cambiar el Noticeboard.

Por fases:
- **Fase 1:** tablas y reglas, muro (texto, fotos, PDF, fijar, confirmar, likes, comentarios con respuestas), ventana de escribir (roles, personas, my team, firmar como el servicio), aprobación, Sent, lectores, To do y la bola de News.
- **Fase 2:** email (al publicar y "Remind"), programar, "Show until" y "End now", volver a pedir confirmación al editar.
- **Padres y "My families"**: entran en la fase 1 (Irene, 05/12/2026: "ya tenemos a los padres y niños creados, así que tienes que incluir ese rol también"). El rol Parent lee el Noticeboard, da like, comenta y confirma. "My families" son los padres o tutores con app (Parent or guardian en People) de los niños que la persona cuida hoy o va a cuidar (Cared for by sin terminar); para una coordinadora, los de los niños de sus educadoras (`docs/base-ninos-padres.md`).

### Construcción, fase 1 (Claude, 05/12/2026)

Estado: **construido, SQL ejecutado y probado en pantalla (06/12/2026)** con Service Admin, educadora (Adriana), sus dos coordinadoras (Helen y Louella) y un padre: publicar con formato, enviar para aprobación, aprobar desde Approvals, confirmar, like, comentar, responder, Who it reaches y Sent. Sin probar: fotos y PDF, editar y borrar, que una coordinadora ajena no vea la petición (no hay ninguna activa), y el móvil (el marco común de la app no se adapta todavía al móvil: es del hilo principal).

**SQL** (en el chat, no en ficheros):
- Cadenas nuevas `COMMUNICATION.NOTICEBOARD.POST`, `.POST_DIRECT`, `.AS_SERVICE` y `.APPROVE`, y un reparto inicial que Irene puede cambiar en Roles: Service Admin todas; coordinadora publicar sin aprobación; educadora publicar con aprobación; assistant y padres solo leer.
- **Quién aprueba el update de una educadora: sus coordinadoras** (Decidido, Irene, 06/12/2026: "los coordinadores que tiene"), igual que Digital devices: la petición lleva quién la escribió (`subject_id`) y `works_with` dice quién es su coordinadora. El Service Admin (con `.APPROVE`) también puede, para cuando no tiene coordinadora o falta (Opción). Por eso `.APPROVE` ya no va a la coordinadora: con ella aprobaría lo de todas las educadoras del servicio.
- Tablas `noticeboard_posts`, `noticeboard_audience` (una fila por destino), `noticeboard_reads` (visto y confirmado), `noticeboard_likes`, `noticeboard_comments` y `noticeboard_comment_likes`.
- Todo se escribe con funciones de la base de datos (`noticeboard_save`, `_delete`, `_confirm`, `_like`, `_comment`…); las tablas solo se leen con RLS. A quién llega lo decide `noticeboard_can_read`.
- Aprobación: tipo `noticeboard` en `approval_requests`; un trigger lo publica al aprobar, lo devuelve con el comentario o, si se retira, lo vuelve borrador.

**Código:**
- `/noticeboard` (Board), `/noticeboard/sent` (Sent, con la lista común) y `/noticeboard/[id]` (el update solo; quien lo escribió ve además quién lo ha visto y confirmado; quien aprueba, el panel para decidir: Review en Approvals abre esta página).
- Ventana de escribir con el editor de formato, adjuntos PDF y fotos (hasta 10; las fotos se reducen antes de subir), To, From, Ask them to confirm, Pin to the top y Likes and comments.
- To do: lo que hay que confirmar (naranja, roja pasada la fecha); a quien escribe, lo que le devuelven de Approvals y "N have not confirmed" pasada la fecha.
- La bola roja de **News** en la barra de comunicación: updates no vistos.

**Decisiones dentro de lo construido** (propuestas de Claude; **Decidido**, Irene, 06/12/2026: "ok, a tus decisiones"):
- **Grupos de todo el servicio** (Everyone, All staff, un rol como Parents) solo para quien tiene `SERVICE.ALL_DATA` (el Service Admin). El resto elige My families, My team o personas de su alcance (las de su equipo y sus familias). Es la respuesta provisional a la pregunta 2: hoy una educadora **no** puede enviar a todo el staff.
- **My team**: las personas con una relación vigente en The Team con quien escribe (para una coordinadora, sus educadoras; para una educadora, su coordinadora, assistants y relief).
- **Un update publicado** solo lo cambia quien publica sin aprobación. Quien publica con aprobación puede borrarlo, pero no cambiarlo (cambiarlo lo quitaría del muro hasta aprobarlo otra vez).
- La bola de News cuenta los updates **de los últimos 60 días**, para que una familia nueva no empiece con cientos.
- "Remind", el email y programar siguen en la **fase 2**.

**Piezas comunes nuevas** (para unificarlas desde el hilo principal):
- `components/rich-text/` (editor y vista) y `lib/rich-text/doc.ts` (lo que se puede guardar).
- `components/comments/comment-thread.tsx` (comentarios con Like y Reply); cada menú guarda los suyos.
- `components/app-shell/segmented-links.tsx` (selector Board / Sent).
- `lib/menu/comm-counts.ts`: los números de la barra de comunicación; Chats, Helpdesk e Ideas añaden aquí el suyo.

**Librería nueva:** Tiptap 3.35.1 (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-image`), versión fija.

### Piezas comunes con Chat, Helpdesk e Ideas (Opción – pieza común)

No las decide este hilo: se apuntan para unificarlas con los otros tres hilos de Communications.
1. **Selector de destinatarios**: grupos por rol, grupos por relación (my families, my educators) y personas sueltas, con "Reaches N people". Lo necesitan Updates y los grupos de Chats.
2. **Editor de texto con adjuntos**: el mismo en Updates, Helpdesk (tickets y respuestas) e Ideas.
3. **Hilo de comentarios con likes**: comentarios de un update (con Like y Reply, como Facebook: Decidido para Updates), respuestas de un ticket, comentarios de una idea.
4. **Visto y confirmado** (con recordatorio): Updates; quizá Chats ("Seen") y Policies ("leer y firmar la nueva versión").
5. **Avisos**: el número de la barra de comunicación, el email opcional y la fila en To do, con la misma regla para los cuatro menús.
6. **Approvals**: ya es común (Decidido, 04/12/2026); Updates solo añade su tipo.

### Quién puede publicar: lo decide cada servicio (05/12/2026)

**Decidido**: lo decide el servicio (Irene, 05/12/2026: "el servicio debe decidir qué roles pueden actualizar el muro. ¿Otra cadena?").
**Pendiente**: cómo se hace. Irene preguntó si es otra cadena.

El problema: hoy los roles y sus cadenas son comunes a todos los servicios y solo los cambia Irene, desde la plataforma (`base-usuarios-autorizaciones.md`). Con solo cadenas, Koolanga no puede decidir "mis educadoras publican" sin que valga también para otro servicio. Hay dos maneras:

1. **Un ajuste del servicio, dentro del Noticeboard** (propuesta de Claude para empezar). El Service Admin marca, para cada rol, una de tres: "Cannot post", "Posts with approval" o "Posts directly". Las cadenas siguen marcando quién lee y quién aprueba.
   - Pros: rápido de hacer; el servicio lo controla solo, sin pedírselo a Irene.
   - Contras: es un ajuste propio de este módulo, fuera del sistema de cadenas (lo que tenía riskcare, pero mucho más sencillo: un valor por rol, sin separar staff y familias y sin valores por persona). Una persona concreta con más o menos permiso necesitaría una excepción.
2. **Cadenas, y que cada servicio active las de sus roles.** Cadenas `COMMUNICATION.NOTICEBOARD.POST` (con aprobación) y `COMMUNICATION.NOTICEBOARD.POST_DIRECT` (sin aprobación). Además, una pieza general: el Service Admin enciende o apaga para su servicio algunas cadenas de cada rol.
   - Pros: una sola manera para toda la app; las excepciones por persona ya existen.
   - Contras: la pieza general no existe y no es de este hilo (es del hilo GENERAL); seguramente otros menús la pedirán también ("cada servicio decide qué hace cada rol").

Recomendación de Claude: la **2** si Irene cree que otros menús lo pedirán (es lo probable); si no, la **1**, que se puede pasar a la 2 más adelante.

### Preguntas para Irene

Contestadas (05/12/2026):
- Comentarios y likes: sí, como Facebook (Decidido).
- Portada, bloques con foto y "Next dates": fuera ("creo que sí"; Decidido).
- Updates de la plataforma a los Service Admin: **no van aquí**, porque el Noticeboard es privado de cada servicio (Decidido). Si un día hacen falta, irán en otro sitio.
- Muro o bandeja tipo email: el muro (Decidido).
- Cuándo cuenta como visto: le da igual; lo que importa es la confirmación expresa, que ya está (Decidido en lo esencial).

Pendientes:
1. Quién puede publicar: ¿opción 1 (ajuste del servicio) u opción 2 (cadenas que el servicio activa)? Ver el apartado anterior.
2. Educadoras: si pueden, ¿solo a sus familias o también a todo el staff?

---

# Lo que se hizo en riskcare (08-09/11/2026)

Referencia: decisiones de Irene para la app vieja, copiadas aquí con los documentos. No se aplican a NQSphere salvo que Irene lo diga.

## Nombre visible: Noticeboard (08/11/2026)

**Estado: Decidido "por ahora"** (Irene, 08/11/2026: "por ahora Noticeboard", entre Noticeboard, News, Community, Announcements, Bulletin y Hub). En este documento y en el código el módulo sigue llamándose "Updates" (rutas, tablas, nombres internos, comentarios, SQL); solo cambia el texto que ve la gente.

- Cambiado a "Noticeboard": el menú (educadora, familia y la fila de accesos del staff), el título de la pantalla, las casillas "Show in Noticeboard" de las citas, la pestaña y la caja "Noticeboard & Chats" de Organisation settings, la cadena de aprobación ("Noticeboard chain"), el ajuste de cada persona, los textos del (i), los mensajes de error y la oferta de "Want more".
- No cambiado: las publicaciones se siguen llamando "update" ("Share an update...", "Search updates...", "Updates that reach only the service team").
- Pendiente: la pestaña interna "Board" no se cambia (Irene no respondió a la pregunta). Queda "Noticeboard > Board"; si suena repetido, se puede llamar "Feed" o "All posts".
- Pendiente: si el menú del staff (admin, coordinadora, asistente) guarda los nombres en la base de datos, ahí hay que cambiarlo a mano; no lo he encontrado en el código.

## My posts y To approve cambian el centro, como tarjetas (08/11/2026)

**Estado: Decidido** (Irene, 08/11/2026: "no me gusta que vaya a una lista. ¿Por qué no el propio centro del Noticeboard se cambia y se ven las mías solo, o las que haya que aprobar?"; eligió "Tarjetas como el muro" y, sobre Reject, "está ok como está"). Implementado; falta probar.

- Las tres vistas (Board, My posts, To approve) son el CENTRO de la misma pantalla: la portada, la columna de fechas y la de bloques se quedan; solo cambia el medio. Ya no hay una pantalla de lista aparte.
- Las tres dibujan sus publicaciones con la misma tarjeta (`components/updates/post-card.tsx`) y el mismo panel gris (`feed-panel.tsx`).
- **My posts** (`my-posts-feed.tsx`): solo las mías, con la marca de estado junto al nombre (Published, Pending approval, Changes requested...), la línea de fecha, el comentario de quien pidió cambios y debajo los botones de siempre: Edit and Resubmit / Resubmit, Edit, Withdraw, Delete (Discard si está retirada). Con buscador.
- **To approve** (`approval-feed.tsx`): las que esperan mi decisión, con "Published version" desplegable en las ediciones. Los dos botones van en la propia tarjeta, sin ventana: **Approve** (o Approve deletion) y **Request changes**, que pide el motivo obligatorio ("What needs to change?") y lo devuelve a su autora para que lo edite y lo reenvíe, o lo retire. Irene: Reject = como está hoy; no se cambia el nombre ni se crea un rechazo definitivo.
- Los botones Board / My posts / To approve ya no sustituyen la entrada del historial: cada vista es una página del historial, así que la flecha de volver del navegador vuelve a la vista anterior (antes llevaba al dashboard).
- Borrado: `components/updates/my-posts-table.tsx` y `components/updates/approval-queue.tsx` (las dos listas antiguas, ya sin uso).
- Pendiente: probar en pantalla con cada rol; el centro es más estrecho que la tabla de antes, y en pantallas pequeñas las columnas se apilan.

## Educadoras y asistentes: Service Board y Parent Board, sin destinatarios (09/11/2026)

**Estado: Decidido** (Irene, 09/11/2026: "esto es confuso para educadoras y asistentes y además no saben qué están viendo los padres"; "tendrán Service Board y luego Parent Board en el menú y simplemente publican en uno o en otro"; "no está esa pantalla de destinatarios, tampoco el schedule; le quitaría My posts y la pantalla de summary"; "que solo crea el post y publica"; "en el Parent Board puede publicar el coordinador también, así que verá todo lo que vean los padres; si es solo para un padre concreto se indica arriba en el post"). Implementado; falta probar.

Solo para educadoras y asistentes. Coordinadoras y FDC admin no cambian (Board, My posts, To approve, Scheduled, destinatarios, programación y resumen siguen). La pantalla y la ventana son las mismas para todos los roles: la ventana de escribir tiene un modo de audiencia fija (`fixedAudience`) y la pantalla decide por rol (`simple`); no hay pantallas por rol.

- **Selector:** "Service Board" y "Parent Board" (este solo si su ajuste del Noticeboard "To parents" no es View only). Sin My posts, To approve ni Scheduled. Las direcciones viejas `?tab=mine`, `approve` y `scheduled` abren el Service Board.
- **Publicar:** una sola ventana, sin pasos: el texto y los archivos (y "Publish As" si tiene el permiso). El botón es Publish, o Send for approval si sus publicaciones necesitan aprobación. Arriba de la ventana dice a quién va ("For: Service staff" o "For: My parents"). Sin destinatarios, sin programar, sin resumen. Service Board = todo el staff del servicio (audiencia "service"); Parent Board = todos sus padres (audiencia "parents").
- **Qué ve en cada tablero:** Service Board = lo que llega al staff; Parent Board = todo lo que llega a sus padres, también lo que publican coordinadoras y el FDC admin para sus padres. Una publicación `everyone` sale en los dos. **Cambio de visibilidad** (`lib/updates/visibility.ts`, `loadStaffParentScope`): una educadora (o la asistente, por las educadoras con las que trabaja) ahora lee lo que va a los padres de su alcance, aunque no vaya al staff. Una publicación para un padre concreto solo la ve si ese padre es suyo (los que registró o los de los niños que cuida), y la tarjeta dice su nombre arriba, después de la flecha. Por eso también cuentan para la bola de "nuevo" y se pueden comentar.
- **Columnas de los lados:** en el Parent Board son las que ven las familias (fechas marcadas "Show to parents" y bloques de familias); en el Service Board, las del staff.
- **Sin My posts:** sus publicaciones que esperan aprobación o volvieron con cambios salen arriba del tablero al que pertenecen, solo para ella, con la misma tarjeta, la marca de estado y los botones de siempre (Edit and Resubmit, Withdraw...). La bola de "Changes requested" va en la pestaña del tablero, y el aviso del Dashboard (área Communication) lleva al tablero y no a My posts. Las que retira desaparecen (no hay donde verlas ya).
- **Editar:** una publicación suya publicada se edita desde la propia tarjeta (lápiz); la ventana es la misma, sin pasos, con la audiencia que ya tenía.
- No cambia en el servidor: no impide que una educadora programe o elija destinatarios llamando a la acción; es un cambio de pantalla, no de permisos de escritura.
- Pendiente (no decidido): si coordinadoras y FDC admin también deben tener Service Board y Parent Board (con su pantalla de destinatarios para casos especiales); qué pasa con programados que una educadora ya tuviera creados antes (siguen su fecha pero ya no tiene dónde verlos).

## Programados (Scheduled) (09/11/2026)

**Estado: Decidido** (Irene, 09/11/2026: otra persona con permiso de publicar como el servicio "debería poder verlo y cambiarlo"; "bajo To approve deberían venir los scheduled"; "si ponemos la opción Scheduled, no deben ir ya en My posts"; eligió "Scheduled para todos los que escriben" y "verlo, editarlo y borrarlo"). Implementado; falta probar.

Qué había (leído en el código): un programado solo lo veía su autora, en My posts, mezclado por fecha de creación. Ninguna otra persona lo veía, y solo el FDC admin podía tocarlo por la acción, sin pantalla donde encontrarlo.

Cómo queda:
- **Opción nueva "Scheduled"** en el selector, debajo de To approve (`?tab=scheduled`). La ven todas las personas que escriben (no las familias). Lista los programados ya aprobados que esperan su fecha, el que sale antes primero, con "Goes live <fecha>".
  - Cada persona ve **los suyos**.
  - Quien puede publicar como el servicio (el FDC admin siempre; los demás con la casilla "Can publish as the service") ve **además los de otras personas que saldrán a nombre del servicio**, con "Written by <autora>".
  - Los programados a nombre de otra persona, sin ser del servicio, solo los ve esa persona.
- **My posts ya no lleva los programados** (Irene: "no deben ir ya en My posts"). Se quedan en My posts el resto: publicados, pendientes de aprobación, con cambios pedidos y retirados.
- **Qué puede hacer:** Edit y Delete. Se aplican las reglas de siempre de quien lo hace: si sus propias publicaciones necesitan aprobación, el cambio o el borrado pasan por su cadena; la autora original se conserva.
- **Servidor:** `loadOwnedUpdate` deja editar o borrar un post ajeno solo si quien lo pide puede publicar como el servicio, el post sigue programado (fecha futura) y sale a nombre del servicio. Cuando se publica, vuelve a ser solo de su autora (y del FDC admin).
- To approve no cambia: solo lleva lo que espera aprobación. Un programado ya aprobado no se aprueba, por eso no va ahí.
- Opción mía: un post con fecha puesta que aún espera aprobación no sale en Scheduled; sigue en To approve (para quien aprueba) y en My posts (para su autora) hasta que se apruebe.
- Descartado (Irene lo eligió así): que Scheduled lo vea solo quien publica como el servicio; habría dejado a las demás personas sin ver sus propios programados.

## Aviso cuando piden cambios en una publicación (09/11/2026)

**Estado: Decidido en lo esencial; el área Communication la decidió Irene** (09/11/2026: la coordinadora recibió la petición de cambios del aprobador, pero no vio ninguna bola en My posts ni nada en el Dashboard). Los detalles de abajo son opción mía. Implementado; falta probar.

Qué pasaba (leído en el código): la bola del menú solo contaba las publicaciones nuevas y, para FDC admin y coordinadoras, las que esperan su aprobación. Lo devuelto con "Request changes" no se contaba en ningún sitio, y el Dashboard no tenía ningún aviso del Noticeboard.

Cómo queda (opción mía, no decidida):
- **Bola en "My posts"** del selector, con el número de publicaciones suyas en "Changes requested" (`countChangesRequested`, `lib/updates/server.ts`).
- **La bola del menú Noticeboard** suma también esas publicaciones (`updatesBadgeCount`), para todos los roles de staff.
- **Aviso en el Dashboard**, color morado ("ha vuelto algo a la persona"), una fila por publicación: "Changes requested on your post", con el principio del texto en la columna Name y la autora en Person. Al pulsarlo lleva a My posts. Código AL-S15 en `lib/alerts/catalog.ts`, cálculo en `lib/updates/alerts.ts`.
- **Área "Communication"** (Irene, 09/11/2026: "yo pondría Communication"; la primera versión lo había puesto en Governance). Es un área nueva del Dashboard (`communication` en `lib/dashboards.ts`), azul como el Noticeboard, al final de la lista de áreas. Los avisos de Chat, Feedback y Helpdesk, si los hay, irían ahí (es el bloque "Communication" de "Want more"). Opción mía: no exige contrato, porque el Noticeboard está en My Workspace, que tampoco lo exige.
- **Cuándo desaparece:** cuando la autora la reenvía, la retira o la descarta. No se guarda nada: se calcula de las publicaciones.
- Solo el autor la recibe. Las familias no escriben, así que no tienen.
- Pendiente (no pedido): un aviso parecido para quien tiene publicaciones por aprobar (hoy solo cuenta la bola del menú y la de "To approve", sin fila en el Dashboard).

## Imagen de cabecera (portada) del Noticeboard (08/11/2026)

**Estado: Decidido en lo esencial** (Irene, 08/11/2026: "una cabecera al estilo Facebook, quizás no tan ancha", "en lugar de Noticeboard será esta imagen", "la imagen la suben admin o coordinador con autorización"). Implementado; falta SQL y probar.

- La imagen ocupa el sitio del título "Noticeboard" y la fila del título desaparece: la cabecera es lo primero (Irene, 08/11/2026: "la parte que pone Noticeboard desaparece, la cabecera será lo primero"). El título sigue para lectores de pantalla. Sin imagen, se ve el título como antes. En My posts y To approve (que no llevan portada) también.
- **Decidido (Irene, 08/11/2026): la portada va por encima de las tres columnas** (fechas, publicaciones y bloques), a todo el ancho ("la imagen de portada tiene que englobar las dos columnas"). Al ser ancha, la forma pasó de 3:1 a 5:1 y después Irene pidió "la mitad de alta" (08/11/2026): ahora 10:1 (JPG de 1600 × 160). Una portada ya subida en otra forma se verá recortada arriba y abajo hasta que se vuelva a ajustar con el lápiz. Irene la prueba y ajusta la altura.
- **Decidido (Irene, 08/11/2026): los botones Board / My posts / To approve salen de la portada** y van en una tarjeta de la columna izquierda, encima de "Next dates", uno bajo otro (Irene eligió esa opción entre tres). En la portada quedan el lápiz, la X (quien edita) y el (i), arriba a la derecha. Sin portada, el selector sigue en la fila del título. Contra conocido: en pantallas pequeñas, donde las columnas se apilan, la tarjeta queda debajo de la portada y encima de "Next dates".
- **Decidido (Irene, 08/11/2026): la portada puede desaparecer con el scroll, como en Facebook.** No queda fija: se va con el muro. Las columnas de los lados, con portada, suben con la pantalla y se pegan a 1 rem del borde de arriba (Irene, 08/11/2026: "las columnas hacen cosas raras", "no se mueven los objetos de las columnas"). Fallos corregidos: (1) con la portada baja, `lib/sticky-head.ts` la tomaba por el título y la fijaba, por eso el título oculto de la portada ya no es una etiqueta `<h1>`; (2) las columnas se quedaban clavadas donde estaban en reposo, debajo de la portada, dejando un hueco arriba. Sin portada se mantiene la regla de antes (`data-sf-side`).
- La sube cada servicio: el FDC admin y la coordinadora con "Can publish as the service" (los mismos que editan los bloques). Los demás no ven ningún botón.
- Se edita en la propia pantalla: sin imagen, un recuadro "Add a cover image" (solo para quien edita); con imagen, un lápiz (cambiar) y una X (quitar, con confirmación). Elegir foto, arrastrar, Zoom; se guarda solo lo que queda dentro del marco, JPG de 1200 × 400. El editor es el mismo que el de los bloques (`components/updates/photo-crop-editor.tsx`).
- SQL: `migration_updates_cover.sql` (tabla `update_cover`, una fila por servicio). Hasta que se ejecute no hay portada y todo lo demás funciona.

Opciones mías (no decididas):
- Forma 10 : 1 (ver arriba). Irene dijo "no sé cómo quedaría": se ve al probar y se ajusta la altura.
- Una sola imagen para staff y familias (Irene no respondió si quería una por audiencia). Cambiarlo a una por audiencia es pequeño.
- La imagen solo se ve en el Board, no en My posts ni To approve (ahí sigue el título).

## Selector pequeño en lugar de pestañas de carpeta (08/11/2026)

**Estado: Decidido** (Irene, 08/11/2026: pidió quitar las pestañas de Updates y eligió la opción "Selector como Helpdesk" entre tres propuestas).

Qué había (leído en `components/updates/updates-screen.tsx`):
- Tres pestañas de carpeta: Board (el muro, para todos), My posts (quien escribe) y To approve (FDC admin y coordinadoras, con bolita de pendientes). Board es un muro de tarjetas; My posts y To approve son listas con acciones.

Cómo queda:
- Sin pestañas de carpeta. En la fila del título, a la izquierda del (i), un selector pequeño "Board / My posts / To approve" con la bolita de pendientes en To approve. Es el mismo componente que usa Helpdesk (`components/segmented-links.tsx`).
- El título y el selector quedan fijos al hacer scroll (`data-sf-head`), como en Helpdesk.
- La familia solo tiene Board, así que no ve selector.
- El (i) explica la vista abierta (Board, My posts o To approve).
- Las direcciones antiguas `?tab=mine` y `?tab=approve` siguen funcionando.
- Los tres contenidos (muro, My posts, To approve) no se tocan.

## Columnas laterales del Board (08/11/2026)

**Estado: Decidido** (Irene, 08/11/2026, respondiendo a las tres preguntas de la propuesta). Implementado; falta SQL y probar.

Decidido por Irene:
- **Izquierda, "Next dates":** automática desde el calendario. Máximo 3. Primero van las citas marcadas "Show in Updates" (staff) o "Show to parents" (familias), por fecha. Si hay menos de 3, se rellena con las siguientes citas.
- **Derecha:** 3 bloques fijos (foto con un texto corto encima). No se mueven con el scroll.
- **Staff y familias distintos:** un juego de 3 bloques para el staff y otro para las familias, por servicio. Las citas tienen dos casillas: "Show in Updates" y "Show to parents".
- **Quién decide:** el FDC admin y la coordinadora con el permiso "Can publish as the service". Rellenan los bloques en la misma pantalla del Board: cuadro vacío = clic para elegir la foto y escribir el texto; cuadro lleno = una X para quitarlo. Foto con zoom y ajuste.
- **Interruptor Staff / Parents** sobre los bloques, solo para quien edita, para ver y actualizar cada versión. El resto ve solo la de su audiencia.

Aclarado por Irene (08/11/2026): Staff y Parents no son exclusivos. En las citas son dos casillas independientes ("Show in Updates" = staff, "Show to parents"): se puede marcar una, las dos o ninguna, y así está hecho. En los bloques de la derecha, Irene eligió dejarlo como está: 3 bloques para el staff y 3 para las familias, y el interruptor Staff / Parents solo sirve a quien edita para elegir qué juego ve y rellena. Un bloque para las dos audiencias hay que rellenarlo en cada juego. (Propuestas descartadas por ahora: 3 bloques con casillas Staff / Parents, o 6 bloques con casillas.)

Descripción en "Next dates" (Irene, 08/11/2026, **Decidido**): cada fecha muestra título, fecha, lugar y las 2 primeras líneas de la descripción (puntos suspensivos si es más larga). Al hacer clic (o Enter) se abre una ventana con todo; en el ordenador el hover enseña el texto completo como ayuda. El clic es la forma principal porque el hover no existe en móvil ni con teclado. Privacidad: marcar una cita para Updates o para familias publica también su descripción para toda esa audiencia (nunca invitados ni respuestas). Las casillas solo las ven y las aplican el FDC admin y las coordinadoras con "Can publish as the service"; el servidor ignora las marcas de cualquier otra persona (Irene: "ellos sabrán lo que hacen"). El formulario avisa con una línea cuando hay una casilla marcada.

Cómo lo he hecho (opciones mías, no decididas, para que Irene las confirme o cambie):
- **Relleno de "Next dates":** con las siguientes citas del calendario propio de la persona (las que creó o a las que está invitada). Así no se enseña a nadie una cita privada. Las citas marcadas sí las ve todo el servicio de esa audiencia, y se muestran título, fecha, lugar y descripción (nunca invitados ni respuestas). Esto es una excepción nueva a la regla "nadie ve una cita que no creó o a la que no está invitado" (decidida el 30/10/2026): Irene la pidió al pedir las casillas.
- **Quién puede marcar las citas:** solo quien edita los bloques; los demás no ven las casillas y el servidor ignora las marcas de otros.
- **Foto:** forma 4:3. En el navegador se mueve y se hace zoom (hasta ×4) dentro del marco; se guarda solo lo que queda dentro (800 × 600, JPG) en el bucket privado `update-files`. No se sube el original.
- **Texto sobre la foto:** hasta 80 caracteres.
- **Sin enlace** en los bloques (no se pidió).
- **Pantallas pequeñas:** debajo de 1280 px las columnas no caben a los lados: salen apiladas, "Next dates" arriba, el muro en medio y los bloques debajo.
- **Si el servicio no tiene bloques** y la persona no edita, la columna derecha no aparece.
- SQL: `migration_updates_side.sql` (columnas `show_in_updates` y `show_to_parents` en `appointments`; tabla `update_side_blocks`). Hasta que Irene lo ejecute, el calendario y el Board funcionan como antes, sin bloques ni citas marcadas; guardar una cita con una casilla marcada dice qué SQL falta.

## Pendiente

- Pendiente: ejecutar `migration_updates_side.sql` en Supabase (Irene).
- Pendiente: probar en pantalla con cada rol, sobre todo la posición fija de las columnas (el margen superior está estimado, no medido) y el recorte de la foto.
- Pendiente: probar en pantalla el selector de Board / My posts / To approve con cada rol.
- Opción (no decidido): dejar solo el muro y pasar My posts y To approve a botones de la barra, o un único muro con filtro "All / Mine". Se propusieron y no se eligieron.
- Opción: que "Next dates" también cambie con el interruptor Staff / Parents para quien edita (ahora solo cambian los bloques).
