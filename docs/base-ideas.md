# base-ideas — Got a Good Idea? y su Roadmap

Hilo: "Communications – Ideas". Última actualización: 05/12/2026.
Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propone Claude) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: http://localhost:4317/nqsphere-ideas.html (partes con `#`, ver al final).

---

## 1. Cómo funcionaba en riskcare (para que Irene lo confirme)

**Estado: Decidido** (Irene, 05/12/2026: "Sí, está bien"). Es el funcionamiento que se mantiene en NQSphere. Las dos dudas abiertas de riskcare (al final de este punto) quedaron decididas el 05/12/2026.
Leído del código de `riskcare` (`components/improvements/`, `lib/improvements/`, `app/dashboard/improvements/actions.ts`, `migration_improvements*.sql`). Parte del SQL se cambió directamente en Supabase (Received, la división, los códigos y el Roadmap): en esos puntos manda lo que hace la pantalla.

### Qué es
- Un tablero de ideas y mejoras **para la propia app** (antes "FDC One", ahora NQSphere). No es un buzón de cada servicio: **es uno solo para toda la plataforma**. Todos los usuarios de todos los servicios leen todas las ideas.
- Lo gestiona el **equipo de la plataforma**: el master admin (Irene). Sus comentarios y acciones salen firmados como el equipo ("FDC One", ahora "NQSphere"), no con su nombre.
- Los errores **no** van aquí: el botón **Report an Error** abre un ticket nuevo en Helpdesk (a su FDC admin; el FDC admin, a la plataforma). El master admin no tiene ese botón.
- Participan todos los roles: educadora, coordinadora, asistente, FDC admin, familia y el master admin. Todos ven **la misma pantalla**; el master admin además gestiona (Irene, 23/10/2026).

### Anonimato
- **Nadie sabe quién escribió una idea, quién votó ni quién comentó**, salvo el master admin. El servidor nunca manda esos datos al navegador de los demás.
- Cada persona solo sabe lo suyo: "Written by you" en su idea y "You" en sus comentarios. Los comentarios de otros salen como "Anonymous"; los del equipo, como "NQSphere".
- El master admin ve el autor como "Servicio (Persona)" con su foto, y los votos **por rol** (cuántos de cada rol, nunca nombres).
- El registro de auditoría no guarda los votos de nadie ni el texto de las ideas.

### Proponer una idea
- Panel fijo a la derecha, "Help Us Build a Better FDC One": **Title** (obligatorio, hasta 120 caracteres), **Details** (obligatorio, hasta 2000) y **Category** (opcional; solo las activas). Botón **Send**.
- La idea nace en **Received** y **la autora ya la vota** (empieza con 1 voto).
- Recibe un **código** que no cambia de número: dos letras de su categoría + un número único de cinco cifras, por ejemplo `FO-00012`. Si cambia de categoría, cambian las letras; sin categoría, `--`. El buscador encuentra el código.
- La autora puede **editar o borrar** su idea solo mientras está en Received o Brainstorm **y nadie más** ha votado ni comentado. Si ya hay votos o comentarios de otros, la ventana lo dice: "Other people have voted or commented, so you can no longer edit or delete this entry."

### Estados
| Estado | Qué significa | Se vota | Sale en |
|---|---|---|---|
| Received | Acaba de llegar | Sí | Active |
| Brainstorm | El equipo lo está pensando | Sí | Active y Roadmap |
| Planned | Se hará después | Sí | Active y Roadmap |
| In Progress | Se está haciendo | Sí | Active y Roadmap |
| Live | Ya está en la app | No | Active (al final) |
| Declined | No se hará; motivo opcional (hasta 300) | No | Archived |
| Merged | Unida a otra; no sale en el tablero | No | Solo en el History de la que queda |

- **Solo el master admin cambia el estado**, desde la ventana de la idea (desplegable Status). Puede pasar de cualquiera a cualquiera.
- Declined pide un motivo opcional en una ventana: "The entry moves to Archived and the reason is shown to everybody. Nobody can vote for it any more. You can restore it by changing its status." Al sacarla de Declined, el motivo se borra.
- Se comenta en cualquier estado salvo Merged (también en Declined).

### Votos
- Un voto por persona y por idea. Se pone y se quita con el mismo botón (flecha arriba con el número).
- Solo en ideas abiertas: Received, Brainstorm, Planned e In Progress. En Live y Declined el número se ve pero no se puede votar.
- **Top 4**: arriba de la lista, las cuatro ideas abiertas con más votos (empate: la más antigua primero). También siguen en la lista, para que nadie las pase por alto (Irene, 23/10/2026). Eran tarjetas de colores fuertes por posición: amarillo, naranja, verde y azul.
- Orden de la lista por defecto: primero las abiertas, después las Live; dentro, más votos primero.

### Roadmap
- Un banner debajo del Top 4 ("Roadmap — See what we are working on and what comes next", con cuántas hay en cada parte) abre una **ventana** con tres partes, en este orden: **In Progress**, **Planned** y, abajo del todo, **Brainstorm** (Irene, 07/11/2026). Cada idea con su título y su código, **sin fechas**.
- **Una idea entra en el Roadmap por su estado**: al ponerla en In Progress, Planned o Brainstorm. Al salir de esos estados, sale del Roadmap.
- El master admin decide **qué ve la gente** (casilla "Visible to users", también en la ventana de la idea como "Visible on the Roadmap") y **en qué orden** (flechas arriba y abajo dentro de cada parte). Ella ve todas, las ocultas más claras, y un aviso con cuántas están ocultas.
- Orden dentro de cada parte: el que puso el master admin; las que no tienen, detrás, por votos.
- Texto de Brainstorm para los usuarios: "Ideas the team is thinking about. There is no promise yet that they will be built."
- Desde el Roadmap se abre la idea para leerla, votar o comentar.

### La ventana de una idea
- Arriba: código, estado y categoría; botones Edit (autora, si puede), Merge, Split y Delete (master admin), el (i) y la cruz.
- El voto, el título, los detalles, "Written by you" o el autor (solo el master admin).
- Si está Declined: el motivo.
- Solo el master admin: Status, Category, "Visible on the Roadmap" y "Votes by role".
- **Respuesta del equipo** ("FDC One Response"): un solo texto por idea, azul, encima de los comentarios. Lo escribe y cambia solo el master admin; todos lo leen. Si es largo, enseña tres líneas y "Show more".
- **Comments**: lista plana de texto simple (hasta 2000), sin adjuntos ni respuestas anidadas.
- **History**: el master admin lo ve entero (creada, editada, cambios de estado, uniones y divisiones). Los demás solo ven las uniones y divisiones, y solo si la idea tuvo alguna.

### Gestión (solo master admin)
- **Merge** (unir una idea a otra): los votos se suman (cada persona cuenta una vez), los comentarios pasan a la que queda y la unida desaparece del tablero. La que queda conserva el código más antiguo de las dos. No se puede deshacer. No se puede unir a una Declined.
- **Split** (dividir): la ventana enseña "This entry" (sus textos, editables) y "New entry". Al guardar, se cambia la original y se crea la nueva en Received, sin votos ni comentarios. Las dos lo dicen en su History, que ven todos.
- **Delete**: cualquier idea, con sus votos, comentarios y las ideas unidas a ella. No se puede deshacer.
- **Categorías** (en riskcare, en Master Data Values > Improvements): nombre (hasta 60), código de dos letras, color (de la paleta o libre), orden con flechas y "Sort A–Z". Una categoría con ideas no se borra: se archiva (las ideas la conservan; nadie la elige para una idea nueva). Lista inicial: Connectivity, Master Data, Forms, Menus, Risk Assessments, Surveys, Documents, Training, Professional Growth Plan, Helpdesk and Chats, Analytics, Other.

### La lista
- Columnas: Votes, Entry (título, detalles, código, "Written by you" o el autor), Status, Category, Comments, Created. Menú de tres puntos: View, Merge, Split, Delete.
- Arriba: buscador (título, detalles, código, categoría), filtros de Status y Category (varios valores), y **Active | Archived**. Archived = las Declined, con su motivo. El Top 4 y el banner del Roadmap solo salen en Active.

### Lo que no había
- Sin avisos: nadie recibía nada al cambiar el estado de su idea, ni al recibir una respuesta o un comentario. Tampoco había bola de "nuevo" en el icono Ideas.
- Sin adjuntos, sin texto con formato, sin fechas en el Roadmap.

### Decisiones de Irene en riskcare que se mantienen
- **Decidido** (Irene, 07/11/2026): el master admin cambia el estado desde la ventana de la idea.
- **Decidido** (Irene, 07/11/2026): Brainstorm también sale en el Roadmap, abajo del todo.
- **Decidido** (Irene, 23/10/2026, en el código): misma pantalla para todos; el master admin también escribe y vota; Top 4 también en la lista; solo título y detalles obligatorios; códigos con dos letras; Roadmap con casilla y orden; la respuesta del equipo; el History de los demás solo con uniones y divisiones.

### Dudas que quedaron abiertas en riskcare
- **Decidido** (Irene, 05/12/2026: "todo ok", sobre la propuesta de Claude): una idea **llega oculta** al Roadmap cuando pasa a In Progress, Planned o Brainstorm desde otro estado; Irene la marca cuando quiera enseñarla. Si solo cambia de parte dentro del Roadmap, conserva si se ve o no. (Antes Pendiente desde 07/11/2026.)
- **Decidido** (Irene, 05/12/2026: "todo ok"): al cambiar de parte del Roadmap, la idea va **al final** de la nueva parte. (Antes Pendiente desde 07/11/2026.)
- Diferencia encontrada: el SQL guardado dice que la autora edita solo en Brainstorm; la pantalla, en Received o Brainstorm. Se toma lo de la pantalla (Received o Brainstorm).
- El campo "kind" (suggestion o improvement) seguía en la base, pero la pantalla ya no lo pedía. No se trae.

---

## 2. Propuesta para NQSphere

**Estado: Decidido** (Irene, 05/12/2026: "todo ok, móntalo", tras ver el boceto). El **funcionamiento** (todo lo del punto 1) se queda igual; los cambios visuales y lo marcado **[Nuevo]** se aceptan tal cual. Las piezas comunes (punto 3) siguen en Opción hasta unificarlas con los otros hilos.

### Igual que antes
- Un tablero para toda la plataforma; Irene (Master Admin) es el equipo "NQSphere".
- Estados, votos, Top 4, anonimato, respuesta del equipo, comentarios, History, Merge, Split, Delete, categorías con código y color, Report an Error a Helpdesk.
- La misma pantalla para todos los roles: lo que cambia es lo que cada uno **puede hacer**, no la pantalla.

### Cambios visuales propuestos (con pros y contras)
1. **El Roadmap pasa de ventana a vista de la página**: arriba, "Ideas | Roadmap". El Roadmap se ve en tres columnas (In Progress, Planned, Brainstorm) con tarjetas (título, código, votos, categoría). Irene ve también las ocultas, punteadas, con el ojo para enseñarlas y las flechas para ordenar.
   - Pros: es lo que más interesa a la gente ("¿qué viene?") y ahora se ve entero, sin abrir y cerrar; cabe mucho más que en una ventana; la dirección `#roadmap` se puede enlazar desde Noticeboard.
   - Contras: el banner morado era más llamativo. En el boceto se mantiene un resumen del Roadmap junto al Top 4 que lleva a la vista.
2. **"New idea" es un botón arriba a la derecha que abre una ventana**, en vez del panel fijo a la derecha.
   - Pros: la lista gana todo el ancho (la columna Idea es la importante); en pantallas pequeñas no se apila debajo.
   - Contras: el panel fijo invitaba a escribir. Para compensar, el botón es el principal de la pantalla y la lista vacía invita a escribir.
3. **[Nuevo] "Similar ideas" al escribir el título**: mientras se escribe, la ventana enseña ideas parecidas que ya existen, con su botón de votar.
   - Pros: menos ideas repetidas, menos Merge para Irene; la gente vota la que ya existe.
   - Contras: es comportamiento nuevo (pequeño). Se puede dejar para después.
4. **[Nuevo] Aviso bajo Details**: "Everybody in NQSphere can read this. Please don't write names of children, families or staff."
   - Motivo: el tablero se comparte entre servicios, y la regla del producto es que los datos sensibles no se comparten entre servicios. El anonimato protege al autor, no lo que escribe.
5. **Top 4 en tarjetas blancas** con el número (#1…#4) y el color de la categoría, en vez de cuatro colores fuertes por posición.
   - Pros: igual que el resto de bocetos de NQSphere (blanco, rojo y naranja solo para avisos); el color fuerte competía con los estados.
   - Contras: los colores fuertes los eligió Irene (23/10/2026). Si los quiere, se vuelven a poner.
6. **Colores de estado distintos para Planned e In Progress** (antes los dos naranja): Received gris azulado, Brainstorm azul, Planned ámbar, In Progress morado, Live verde, Declined gris.
7. **La ventana de la idea en dos columnas**: a la izquierda el texto, la respuesta del equipo y los comentarios; a la derecha los datos (estado, votos, fecha) y, para Irene, sus controles (Status, Category, Roadmap, votos por rol, autor) y el History.
   - Pros: los controles de Irene no empujan los comentarios hacia abajo; los demás ven lo mismo, sin controles.
8. **Las categorías se gestionan desde la propia pantalla** (botón "Categories", solo Irene), con la lista común.
   - Pros: todo lo de Ideas en un sitio. Contras: en riskcare estaba en Master Data Values. Si NQSphere tiene un sitio de maestros de plataforma, puede ir allí.

### La lista común
- La lista de ideas usa `components/list/data-list.tsx`: cada columna ordena y filtra desde su cabecera; el buscador busca en todas (también en el código). Active | Archived va en la barra de la lista.
- Orden normal de la lista: el de antes (abiertas primero, más votos primero).
- La lista de categorías (Irene) también es la lista común.

### Permisos (Opción, Claude, 05/12/2026)
- `COMMUNICATION.IDEAS` (servicio, módulo Basic; ya existía): entrar, proponer, votar y comentar. Irene la marca en los roles de servicio que quiera (Roles and Authorizations).
- `PLATFORM.IDEAS.MANAGE` (plataforma, nueva): estado, categoría, respuesta, Roadmap, Merge, Split, Delete, categorías, ver autores y votos por rol. Para Master Admin (el SQL se la da). También abre la entrada del menú: el master admin no tiene servicio, así que no puede tener `COMMUNICATION.IDEAS`.

---

## 3. Piezas que podrían ser comunes con Updates, Chat y Helpdesk

**Estado: Opción – pieza común** (Claude, 05/12/2026). No se decide en este hilo: se unifica con los otros hilos de Communications.

- **Hilo de comentarios**: lista plana de comentarios con autor, fecha y caja de escribir. En Ideas, con autor "Anonymous", "You" o "NQSphere". Puede ser la misma pieza que los comentarios de Noticeboard y los mensajes de Helpdesk, con un modo "anónimo".
- **History / registro de una ficha**: lista de lo que pasó (creada, cambio de estado…) con quién y cuándo. Helpdesk tiene lo mismo con sus tickets.
- **Avisos**: en riskcare Ideas no avisaba de nada. Propuesta: avisar a la autora (y a quien votó) cuando cambia el estado o el equipo responde, con el motor común de avisos y la bola del icono Ideas. Cambio de comportamiento: lo decide Irene.
- **Categorías con código y color**: Helpdesk también clasifica tickets. Si las dos listas se parecen, una sola pieza de "categorías de un menú".
- **Report an Error → Helpdesk**: Ideas abre la ventana de ticket nuevo de Helpdesk con el tipo "Problem with the app" ya elegido (`/helpdesk?new=app-problem`, 06/12/2026).
- **Editor de texto y adjuntos**: Ideas usaba texto simple sin adjuntos. Si los otros menús usan un editor común, decidir si Ideas lo usa o sigue en texto simple (Opción de Claude: texto simple, como antes).

---

## 4. Pendiente

- ~~Irene: confirmar que el punto 1 (cómo funcionaba) está bien entendido.~~ Hecho (Irene, 05/12/2026).
- ~~Irene: revisar el boceto y decir qué cambios del punto 2 acepta.~~ Todos (Irene, 05/12/2026: "todo ok, móntalo").
- ~~Irene: las dos dudas abiertas de riskcare.~~ Decididas (punto 1).
- Irene: ejecutar el SQL de Ideas (dado en el chat el 05/12/2026) y marcar `COMMUNICATION.IDEAS` en los roles de servicio.
- Irene: probar la lista de pruebas del punto 5.
- Irene: si quiere avisos (punto 3), y unificar las piezas comunes con los otros hilos.
- ~~Report an Error: abrir la ventana de ticket nuevo de Helpdesk.~~ Hecho por el hilo de Helpdesk (06/12/2026): lleva a `/helpdesk?new=app-problem`, que abre el ticket nuevo con el tipo "Problem with the app" ya elegido (si a la persona no le sale ese tipo, sin tipo elegido). Sin probar desde Ideas.
- Falta la fila de Ideas en `base-bocetos.md` (fichero común: la añade quien coordina).

## 5. Hecho (Claude, 05/12/2026)

**Código** (sin commit):
- `app/(app)/ideas/page.tsx`: la página. Entra quien tiene `COMMUNICATION.IDEAS` o `PLATFORM.IDEAS.MANAGE`; `?view=roadmap` abre el Roadmap.
- `components/ideas/`: `ideas-screen.tsx` (Top 4, resumen del Roadmap, lista común, Ideas | Roadmap), `roadmap-view.tsx`, `idea-window.tsx`, `new-idea-window.tsx` (con Similar ideas y el aviso), `manage-windows.tsx` (Decline, Merge, Split, Delete), `categories-window.tsx` (lista común), `bits.tsx`.
- `lib/ideas/`: `types.ts` (estados, códigos, orden, Top 4, Roadmap, textos del History), `read.ts` (el tablero), `actions.ts` (todas las acciones; cada una la vuelve a comprobar la base de datos).
- `lib/auth/codes.ts`: `PLATFORM.IDEAS.MANAGE`. `lib/menu/`: una entrada del menú puede abrirse con una segunda cadena (`alsoAuth`).

**Base de datos** (SQL en el chat): tablas `idea_categories`, `ideas`, `idea_votes`, `idea_comments`, `idea_events`. Las ideas, votos, comentarios e History no tienen ninguna política: solo las leen y cambian las funciones `ideas_board`, `idea_detail` e `idea_*`, que nunca dan el autor, los votantes ni los autores de comentarios a quien no es el equipo. Las categorías: las lee cualquiera con sesión; las cambia solo el equipo. La autora vota su idea al crearla.

**Probado**: `npm run typecheck` y `npm run lint` sin errores. En el navegador (sesión de una persona de servicio, sin el SQL): la entrada "Got a Good Idea?" sale en el menú y la página enseña "not ready yet".
**No probado**: nada con datos, porque el SQL no está ejecutado. Tampoco la vista del master admin.

**Lista de pruebas para Irene** (después del SQL):
1. Como educadora: New idea → nace en Received con 1 voto y "Written by you"; Similar ideas sale al escribir un título parecido.
2. Con otra persona: vota y comenta la idea → la autora ya no puede editarla ni borrarla (sale el aviso).
3. Comentarios: la autora se ve como "You", los demás como "Anonymous", Irene como "NQSphere".
4. Como master admin: ve el autor "Servicio (Persona)" y Votes by role; cambia el estado a Planned → la idea entra oculta y al final de Planned; el ojo la enseña; las flechas la ordenan; pasarla a In Progress conserva el ojo.
5. Decline con motivo → pasa a Archived con el motivo; votar ya no se puede; sacarla de Declined borra el motivo.
6. Merge → votos sumados sin repetir, comentarios movidos, la que queda conserva el código más antiguo; History de la que queda lo dice (también para los demás).
7. Split → la nueva en Received sin votos; las dos lo dicen en su History.
8. Categories: añadir, cambiar código (cambian las letras del código de sus ideas), archivar (ya no sale al escribir una idea), Sort A–Z, borrar una sin ideas.
9. Respuesta del equipo: escribirla, cambiarla, borrarla.

## Boceto: partes

http://localhost:4317/nqsphere-ideas.html
- `#ideas` — una educadora (Sarah Jones, Koolanga): Top 4, resumen del Roadmap y la lista.
- `#roadmap` — el Roadmap que ve la gente.
- `#idea` — una idea abierta por una educadora.
- `#mine` — una idea suya que todavía puede editar.
- `#new` — proponer una idea, con "Similar ideas".
- `#archived` — las Declined, con su motivo.
- `#master` — la misma lista vista por Irene (autores).
- `#roadmap-master` — el Roadmap de Irene: ocultas, ojo y flechas.
- `#idea-master` — la ventana de Irene: Status, Category, Roadmap, votos por rol, respuesta y History.
- `#decline`, `#merge`, `#split` — las ventanas de gestión.
- `#categories` — las categorías (Irene).
