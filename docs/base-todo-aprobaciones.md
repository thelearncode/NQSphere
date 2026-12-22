# To do y Approvals (piezas comunes)

Creado: 04/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

De dónde sale: `base-tecnico.md` (paso 7 del hilo GENERAL), `base-menu-basico.md` (columna To do, campana, números del menú y Approvals de la coordinadora), `base-dashboards.md` (una sola lista de avisos) y `base-procesos.md` (flujos con pasos y niveles).

## Lo ya pensado antes (Opción, de los bocetos, 03-04/12/2026)
- Cada aviso sale en **un solo sitio**: lo de hoy con hora va en el centro del inicio; lo que hay que hacer sin hora, en **To do** (a la derecha del inicio).
- To do: máximo 5 en el inicio, rojos primero y luego naranjas (sin amarillo ni morado); cada fila dice qué hay que hacer, de quién, de qué menú viene (con su icono) y lleva un solo botón (Complete, Renew, Review, Open). Debajo "View all N". Sin pendientes: "You're all caught up".
- Campana arriba con el total. En el menú, un número junto a cada entrada con pendientes (rojo si alguno es urgente, naranja si no).
- Approvals: una entrada propia en el menú de la coordinadora (ya está en `lib/menu/definition.ts`, cadena `APPROVALS.INBOX`). Por decidir si va como entrada propia o solo en To do.

## Propuesta de Claude (04/12/2026)

**Estado: Opción.** Para hablar con Irene antes de construir.

### To do: se calcula, no se guarda

**Decidido** (Irene, 04/12/2026: "me gusta más al momento"): To do se calcula en el momento, sin tabla de tareas. El resto de este apartado sigue como Opción.
- Cada módulo aporta **una función** que dice "qué tiene pendiente esta persona" (por ejemplo, Risk Assessments: las RA caducadas o por renovar de las que es responsable). Todas se apuntan en **un solo fichero** (como el menú).
- El motor llama solo a las de los módulos que el servicio tiene contratados y cuyas entradas la persona puede abrir (su cadena), las junta y las ordena.
- Con esa misma lista salen las tres cosas: la tarjeta To do del inicio, la campana y los números del menú. Y una página `/todo` con la lista entera ("View all").
- Por qué calculado y no una tabla de tareas: nunca se queda desfasado (si la RA se renueva, el aviso desaparece solo), no hace falta un proceso nocturno para las fechas que vencen y añadir un módulo es añadir una función. Contra: cada página hace una consulta por módulo; se carga aparte (sin frenar la página) y, si un día va lento, ese módulo concreto pasa a tabla.
- Primer aviso real, para poder probarlo ya: en la plataforma, **"Invitation not accepted"** (invitada hace más de 7 días; botón Resend).

### Approvals: una sola tabla y una sola bandeja

**Decidido** (Irene, 04/12/2026: "Sí, construye", a la pregunta de si valía también lo de Approvals): una sola tabla y una sola bandeja, un solo nivel al principio, y decide quien tenga la cadena de aprobar del módulo en el servicio.
- Una tabla común de **peticiones de aprobación**: qué se pide (módulo, registro y título), quién lo pide, a quién le toca decidir, estado (Waiting, Approved, Changes requested, Rejected), comentario y fechas. Queda el historial de quién aprobó qué y cuándo (útil para inspecciones).
- El módulo solo hace dos cosas: **pedir** la aprobación y **reaccionar** a la decisión (por ejemplo, la RA pasa a Approved o vuelve a borrador). La pantalla de decidir (ver, aprobar, pedir cambios con comentario, rechazar) es una sola para todos.
- **Bandeja** `/approvals`: lo que espera tu decisión y, en otra pestaña, lo que tú has pedido.
- En To do, una sola fila resumen: "N waiting for your approval", que abre la bandeja (así no se repite cada petición en dos sitios).
- **Quién decide**, de momento: quien tiene la cadena de aprobar de ese módulo en el servicio (por ejemplo `SAFETY.RISK_ASSESSMENTS.APPROVE`). Cuando existan las relaciones (The Team: coordinadora–educadoras), se afina a "la coordinadora de esa educadora".
- **Un solo nivel** al principio (una persona decide). Los flujos con varios pasos y niveles de `base-procesos.md` llegarían después y usarían esta misma pieza en cada paso de aprobación.

### Qué se construye ahora y qué no
- Ahora: el motor de To do (con el aviso de invitaciones), la campana, los números del menú, la página `/todo`; la tabla de aprobaciones, la bandeja vacía y la pantalla de decidir.
- Con el primer módulo que apruebe algo (Risk Assessments o Digital Devices): la primera petición real. Hasta entonces la bandeja no se puede probar de punta a punta.

## Hecho (04/12/2026)

**Construido por Claude, sin probar en pantalla.** Typecheck y lint limpios; las páginas cargan en el servidor de desarrollo. Necesita el SQL del chat (columna `invited_at` y tabla de aprobaciones).

**To do**
- Motor: `lib/todo/engine.ts` (`getMyTodos`, una vez por petición). Fuentes, en un solo fichero: `lib/todo/providers.ts`. Cada fuente va atada a una entrada del menú y solo se ejecuta para quien puede abrir esa entrada. Si una falla, el resto se ve y sale "Could not read the To do of …".
- Dónde sale: tarjeta To do del inicio (5 primeros y "View all N"), página `/todo` (la lista entera), número rojo en la campana (abre `/todo`) y números junto a cada entrada del menú; un bloque cerrado enseña la suma de sus entradas (como en el boceto).
- Primeras fuentes:
  - **Invitation not accepted** (Platform → Users): invitada hace más de 7 días; roja a partir de 30. "Resend invitation" vuelve a contar los 7 días (columna nueva `app_users.invited_at`).
  - **Approvals**: una sola fila, "N requests waiting for your approval", que cuenta N en la campana y en el menú; roja si la más antigua lleva 3 días o más.
- Las fechas de la bandeja ya usan el formato de fecha de My profile (`formatDate` y `formatDateTime` en `lib/date-format.ts`).

**Approvals**
- Tabla `approval_requests`: servicio, tipo y registro, título y detalle, cadena de quien decide, quién lo pide (y su nombre en ese momento), estado (Waiting, Approved, Changes requested, Rejected, Withdrawn), quién decide (y su nombre), cuándo y comentario. Una sola petición esperando por registro; si se piden cambios y se vuelve a enviar, es una petición nueva y queda todo el historial.
- Quién ve qué (RLS): las peticiones de su servicio cuya cadena tiene, más las suyas.
- Decidir: solo con la función `decide_approval` (comprueba servicio, cadena, que sigue esperando y que no es tuya). Retirar: `withdraw_approval`, solo quien la pidió.
- Bandeja `/approvals` (cadena `APPROVALS.INBOX`): pestañas "Waiting for you" (las más antiguas primero) y "Decided" (las 100 últimas). "Review" abre la petición con su comentario y tres botones: Approve, Request changes y Reject.
- Para los módulos: `lib/approvals/kinds.ts` (cada módulo apunta su tipo: nombre, entrada del menú, cadena de aprobar y dirección del registro) y `requestApproval` en `lib/approvals/request.ts`. Lo que le pasa al registro al decidirse (la RA pasa a Approved o vuelve a borrador) lo hace un trigger del módulo en la base de datos, para que se guarde junto con la decisión.

**Opción** de Claude (provisional, a confirmar por Irene):
- Nadie decide su propia petición.
- Para pedir cambios o rechazar hace falta un comentario; para aprobar, no.
- Invitaciones: aviso a los 7 días, rojo a los 30. Aprobaciones: rojo a los 3 días.
- La bandeja la abre quien tiene `APPROVALS.INBOX`; lo que puede decidir lo marca la cadena de aprobar de cada tipo.
- Los números de la campana y del menú se actualizan al hacer cualquier cambio en la app o al recargar la página; al pasar de una pantalla a otra sin cambiar nada, se quedan como estaban.

### To do o Follow-up: quién tiene que hacerlo (Irene, 21/12/2026) — **Decidido**
- Un **To do** es algo que la persona tiene que hacer ella. Un **Follow-up** es algo pendiente que el servicio sigue de cerca, y se ve en la ficha de la educadora (Follow-up), no en el To do de la coordinadora.
- **Medication:** la medicina (recibirla, darla, anotar una dosis) es un to do de quien la da, la educadora. Para su coordinadora es **Follow-up**, nunca to do. Dentro del plan Medical Conditions, "Receive the medicine" también es de la educadora.
- **Medical Conditions (y los otros planes de Care):** el plan pendiente es un **to do de la coordinadora que lo empezó**. Para las demás coordinadoras y el Service Admin es **Follow-up del servicio**: sale en la ficha de la educadora, con quién lo tiene y cuál es el siguiente paso. Aprobar, firmar y decidir un cambio sugerido siguen siendo to dos de quien le toca, aunque no lo haya empezado.
- Hoy "quien lo empezó" se reconoce por el nombre (`created_by_name`). Mejor con el id: pendiente de que la tabla lo dé.
- Vale para los módulos que vengan, Care y Safety incluidos: antes de dar un to do a una coordinadora, ¿es suyo o es de otra persona y ella lo sigue?

### To do de otra persona: Follow-up enseña todo lo de su To do (Irene, 21/12/2026) — **Decidido (opción A)**
En la pestaña To do de Follow-up, una coordinadora ve **todo lo que le sale a la educadora en su To do**, de cualquier menú, cada cosa con su enlace. Una sola fuente: los mismos providers de To do (`lib/todo/providers/*`), leídos "para ella" (`lib/todo/person.ts`, contrato `forPerson` en `lib/todo/provider.ts`). Solo corren los de los menús que ella puede abrir, con la sesión de quien mira (RLS).

Cada provider que es el To do **propio** de una persona debe declarar `forPerson`:
- **as-her**: ya lee por el id de la persona; corre con ella de usuaria y el enlace se lleva a su ficha.
- **own**: lectura propia para ella (Training y Courses; los cuatro planes de Care; Medication).
- **private**: solo suyo, no se enseña. **Decidido (Irene, 21/12/2026): el Calendar no se enseña** (invitaciones y recordatorios de sus citas). Sus tickets de Helpdesk tienen su propia pestaña en Follow-up.
- **elsewhere**: ya está en Follow-up de otra forma (los to dos que ponen las coordinadoras).
- **not-yet**: es suyo pero aún no está conectado; Follow-up lo nombra para que nada se esconda por descuido.
Un provider sin `forPerson` es de equipo (de una coordinadora o de quien gestiona): no es de ella.

**Regla para módulos nuevos (Care y Safety incluidos)**: si el módulo tiene un To do de la persona, tiene que declarar `forPerson`. Hoy: Care (Medical Conditions, Support Plans, Parent Requirements, Court Order, Medication, Weekly Menu) conectado; Daily Routine y todos los menús de Safety **todavía no tienen To do**, así que cuando lo tengan se conectan así.

**Conectado hoy**: My Documents, Digital Devices, fechas de Transport y Other Adults (listas con fechas), Training, Courses, Growth Plan, acciones de reuniones, Weekly Menu, los cuatro planes de Care, Medication, Children (los que se van) y Policies (leer versiones; con la función SQL `policy_pending_reads_of`). Noticeboard (confirmar updates, con `noticeboard_to_confirm_of`). Ya no queda ningún provider en not-yet.

## Lo suyo y el seguimiento (21/12/2026)

**Decidido** (Irene, 21/12/2026: "Sí, con resumen en Home", a mi propuesta; antes: "ya en la lista de la educadora tendremos todos sus to do, pero necesitamos algo general para ver la situación de todo el servicio"): el To do se separa en dos cosas.
- **To do = solo lo que puede resolver ella ya** (quien tiene la pelota): firmar, aprobar, empezar un plan que falta, invitar, revisar lo que han subido, los planes de cuidado que ella inició (aunque el paso lo tenga otra persona: fila gris). Es lo que cuenta la campana y los números del menú.
- **Service overview = la situación del servicio**: lo que tienen que hacer otros y ella solo controla (documentos y training que faltan o caducan, fechas caducadas de las educadoras, autoevaluaciones sin escribir, actualizaciones sin confirmar). Tarjeta compacta en Home, debajo del To do (una línea por menú, rojos primero), y página `/service-overview` con todo.

**Opción** de Claude (provisional, a confirmar por Irene):
- La campana y los números del menú **no** cuentan el seguimiento (para que el To do se pueda vaciar). El rojo del seguimiento se ve en la tarjeta de Home.
- Cada aviso lleva `scope: "watch"` si es de seguimiento (por defecto es suyo). Se decide por fila, no por módulo: un mismo módulo puede dar las dos cosas (Documents: "3 documents to check" es suyo; "47 people with missing documents" es seguimiento).
- La tarjeta solo sale a quien tiene algún módulo de seguimiento. Si no hay nada: "Everything is in order".

## La campana abre una ventana a la derecha (22/12/2026)
**Estado: Decidido** (Irene, 22/12/2026: "¿no sería mejor una ventana a la derecha…?", "sí, hazla"). Sustituye a "la campana abre `/todo`".
- La campana abre una ventana a la derecha, como "Chat with…": la persona no sale de donde está. A todo lo ancho en el móvil. Se cierra con la X, Escape o pulsando fuera.
- Enseña el número de pendientes, las 8 primeras filas (las más urgentes) con sus botones y abajo "View all", que lleva a `/todo`. Pulsar un botón de una fila o "View all" cierra la ventana.
- Al abrirla se vuelve a leer la lista (`router.refresh`, no borra lo escrito).
- Hecho en `components/app-shell/bell-panel.tsx` y `header-actions.tsx`, con las mismas filas de To do para todos los roles. Probado solo typecheck y ESLint; sin probar en la app.

## Pendiente
- Prueba del aviso "Invitation not accepted": Irene la deja para cuando cree coordinadores y educadoras (04/12/2026: "no quiero invitar a nadie falso"). SQL ejecutado; la tabla de aprobaciones necesitó además `grant select, insert` a authenticated.
- La bandeja no tiene todavía ningún tipo real. Para probarla, Irene puede crear dos peticiones de prueba con el SQL del chat (tipo `test`) y borrarlas al acabar.
- Primer tipo real: con el módulo que lo necesite primero (Risk Assessments o Digital Devices).

**Decidido** (Irene, 22/12/2026): lo pendiente de Medical Conditions, Support Plans, Parent Requirements y Court Order es siempre rojo; y lo de Care y Safety va arriba de la lista, antes que training, documentos y lo demás. **Opción** de Claude: los avisos grises (esperan a otro) siguen grises y al final; si Medication ya dice lo mismo (medicina sin recibir, firma del Medication form), la línea del plan no sale.
