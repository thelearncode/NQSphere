# Usuarios, autorizaciones y menús (tablas comunes)

Creado: 04/12/2026.

## Lo que pide Irene (04/12/2026)

"No me gusta lo que teníamos para autorizaciones antes, muy fijo con checks. Quiero algo que pueda ir creciendo. Por ejemplo que a un usuario se le añadan diferentes cadenas asociadas a autorizaciones (como en SAP un poco): si tiene la cadena AUTH_MASTER es que puede gestionar maestros; si tiene AUTH lo que sea, tiene el menú tal." Pregunta: "menús, usuarios y auth es la estructura básica, ¿no? ¿Se me olvida algo para empezar?"

## Propuesta de Claude (04/12/2026)

**Estado: Opción.** Para discutir con Irene antes de escribir SQL.

Cinco piezas. Las tres de Irene (usuarios, autorizaciones, menús) y dos más que faltaban: **dónde** (servicio y contrato) y **qué datos** (relaciones).

1. **Dónde: servicios y contrato.** Cada servicio es un cliente con su contrato de módulos (facturación por módulos). Todo dato pertenece a un servicio; los datos sensibles no se comparten entre servicios.
2. **Quién: usuarios y su pertenencia a un servicio.** Una persona (su login) y, aparte, "es miembro del servicio X". El master admin está por encima de los servicios.
3. **Qué puede hacer: autorizaciones, como en SAP.**
   - Un catálogo de códigos (por ejemplo `MASTER_DATA.EDIT`, `RA.APPROVE`), cada uno con su descripción y su módulo.
   - **Roles = paquetes de códigos** (Educator, Coordinator, Parent…). Se asigna el rol y la persona recibe todos sus códigos.
   - **Excepciones por persona**: añadir o quitar un código suelto, con fechas opcionales de inicio y fin (por ejemplo, una relief educator durante dos semanas).
   - Todo vale **dentro de un servicio**: un código en el servicio A no da nada en el B.
4. **Qué datos ve: relaciones.** Un código dice qué puede hacer, no sobre qué niños o qué educadoras. Eso lo dan las relaciones (educadora–niños, coordinadora–educadoras, assistant–educadora, padre–hijos). Van con las tablas de niños y padres.
5. **Menú: consecuencia, no se asigna aparte.** Una entrada se ve si el servicio tiene contratado su módulo **y** la persona tiene su código. Aparte, solo las preferencias personales (atajos de My Workspace, bloques abiertos).

Además, desde el principio: **registro de cambios** de las autorizaciones (quién dio o quitó qué a quién y cuándo).

Reglas que propone Claude:
- Un código **solo sirve si el código de la app lo comprueba**. Crecer = al hacer cada módulo se crean sus códigos; repartirlos (roles, excepciones) es solo datos, sin programar.
- Pocos códigos: uno para "usar el módulo" y otros solo para acciones con peso (aprobar, borrar, gestionar a otros). No uno por botón.
- La comprobación va en el servidor y en la base de datos (RLS), no solo en el menú: ocultar una entrada no la protege.

## Decisiones (Irene, 04/12/2026)

**Estado: Decidido** ("me parece bien lo que dices"), salvo lo marcado como Opción.
- **El servicio es lo primero.** Ahora solo existe Koolanga, pero todo queda preparado para varios servicios.
- **Autorizaciones**: catálogo de cadenas y roles como paquetes de cadenas, **más excepciones por persona** ("sí, roles como paquetes más excepciones").
- **Quién las gestiona**: Irene, como master admin, desde su portal. Las cadenas nuevas llegan con cada módulo (Claude las añade con el módulo, porque el código tiene que comprobarlas); Irene decide qué roles las llevan y las excepciones de cada persona. Más adelante se podrá dar a un servicio su propia gestión de usuarios con una cadena (Opción, sin decidir).
- **Los menús se hacen en paralelo**: el de Irene (master), el de la coordinadora y el de la educadora. De momento, la gestión de usuarios, roles y autorizaciones solo está en el portal de Irene.
- **Una persona, un solo servicio** ("una coordinadora está en un solo servicio"). Aviso de Claude: un padre con hijos en dos servicios necesitaría dos emails. Irene (04/12/2026): "una persona un servicio por ahora". Se puede revisar más adelante.
- **Sin "organización"** por encima del servicio.
- **El menú** (Irene: "no me gustó nunca poner hardcode en código… si está controlado en un punto y es fácil de mantener, haz lo que consideres más adecuado"). Decide Claude:
  - **Un solo fichero en el código** describe todo el menú: bloques, entradas, nombre visible, icono, pantalla, módulo y cadena que pide cada entrada. Cambiar un nombre o el orden es cambiar una línea en ese fichero; nada del menú queda repartido por otras pantallas.
  - Por qué no en una tabla: cada entrada lleva a una pantalla que existe en el código. En una tabla puede haber filas sin pantalla (o pantallas sin fila), cada cambio pide SQL y se pierde la comprobación de tipos. En `riskcare`, parte del menú estaba en `menu_items` y un simple cambio de nombre necesitaba SQL.
  - Qué entra en tablas: lo que cambia por servicio o por persona (contrato de módulos, cadenas, roles, excepciones, atajos de My Workspace). Si un día un servicio necesita sus propios nombres de menú, se añade una tabla de nombres propios por servicio (Opción para más adelante).
- **Fechas de validez en las excepciones**: propuesta de Claude, **Opción** (no se habló). Es barato y sirve para relief educators y tareas delegadas.

## Qué datos ve cada uno: cadenas + relaciones (04/12/2026)

Pregunta de Irene: "la educadora ve los planning cycle de sus niños, pero el service admin los ve de todos los niños. ¿Es algo que iremos añadiendo en cada menú o es parte de los roles y autorizaciones ya creados?"

**Opción** de Claude (provisional, a confirmar por Irene):
- Las cadenas dicen **qué pantallas y acciones** abre cada uno (ya hecho). **Sobre qué niños o qué educadoras** lo dicen las relaciones (punto 4 de arriba), que todavía no existen: se crean en el hilo de maestros (educadora–niños en Children, coordinadora–educadoras en The Team, assistant–educadora, padre–hijos en Parents).
- No se programa por menú: se hace **una sola función común** en la base de datos (por ejemplo, "qué niños puedo ver") y todas las pantallas la usan en sus reglas (RLS). Cada menú solo la llama.
- Tres alcances:
  - **Lo suyo**: la educadora, sus niños; el padre, sus hijos.
  - **Su equipo**: la coordinadora, los niños de sus educadoras.
  - **Todo el servicio**: quien tenga una cadena nueva, **una sola para toda la app** (por ejemplo `SERVICE.ALL_DATA`), que Irene da en Roles (al Service Admin). Más sencillo que una cadena "ver todo" por cada menú; si un día hace falta afinar por menú, se añade entonces.

## Primer SQL (04/12/2026)

**Estado: ejecutado por Irene en el Supabase nuevo (04/12/2026).** Comprobado con `user_authorizations`: Irene tiene las tres cadenas de plataforma. La app las lee al entrar (`lib/auth/current-user.ts`, con `my_authorizations`) y la página de inicio provisional las muestra: probado por Irene, salen las tres. Los detalles son propuesta de Claude (**Opción**) mientras Irene no diga otra cosa.

De dónde sale: Irene pegó las columnas de `app_users` y `service_contract_lines` del Supabase viejo; las de `fdc_service` y la lista de módulos se leyeron en el código de `riskcare` (`lib/billing/modules.ts`).

Tablas:
- `services`: código corto, nombre, dirección (como la deja Geoscape), teléfono, email, logo, zona horaria (por defecto `Australia/Perth`) y estado. Lo demás que tenía `fdc_service` (ajustes, flujos, cuotas de Knowledge Base, datos de facturación) llega con su módulo.
- `modules`: los 7 bloques que se facturan, con los mismos nombres de `riskcare` (Basic, Child Learning, Knowledge Base, Governance, Quality, Reconciliation, People). El código de Basic pasa a ser `basic` (en `riskcare`, `fdc_one`).
- `service_modules`: el contrato, con fecha de inicio y de fin, como `service_contract_lines`.
- `app_users`: la persona (nombre, email, teléfono, foto, formato de fecha, estado `invited`, `active` o `archived`) y su único servicio. Servicio vacío = persona de la plataforma (el master admin). Se llama `app_users` y no `users` porque Supabase ya tiene una tabla `users` propia (la del login) y se confundirían.
- `authorizations`: el catálogo de cadenas. Formato `BLOQUE.ACCIÓN` en mayúsculas (por ejemplo `PLATFORM.USERS.MANAGE`). Cada cadena es de plataforma o de servicio y puede ir atada a un módulo.
- `roles` y `role_authorizations`: los roles y sus paquetes de cadenas.
- `user_roles`: los roles de cada persona.
- `user_authorization_exceptions`: cadenas añadidas o quitadas a una persona, con fechas opcionales y un motivo.
- `authorization_log`: cada cambio de roles, de paquetes o de excepciones, con quién lo hizo y cuándo (lo rellena la base de datos sola).

Cómo se calculan las cadenas de una persona: las de sus roles, más las añadidas, menos las quitadas (solo las que están dentro de sus fechas). Una cadena de un módulo solo vale si el servicio lo tiene contratado hoy; las de plataforma, solo para personas sin servicio. Una persona archivada, o de un servicio archivado, no tiene ninguna.

Seguridad: todas las tablas con RLS. Cada persona ve su servicio, sus datos y sus roles; los catálogos (módulos, cadenas, roles) los ve cualquiera con sesión; cambiar algo pide una cadena de plataforma.

Datos iniciales:
- Cadenas del master: `PLATFORM.SERVICES.MANAGE`, `PLATFORM.USERS.MANAGE` y `PLATFORM.AUTHORIZATIONS.MANAGE`.
- Roles: Master Admin (con las tres cadenas), y Service Admin, Coordinator, Educator, Assistant y Parent, todavía sin cadenas (son los de `riskcare`; la relief educator no es un rol en `riskcare`).
- Servicio Koolanga con el módulo Basic. Zona horaria `Australia/Perth`: suposición de Claude, por confirmar.
- Irene como Master Admin.

## Marco de la app y menú de todos los roles (04/12/2026)

Irene (04/12/2026): "me gustaría tener cuanto antes un usuario para cada rol, y que los portales se vayan construyendo en paralelo… este marco que estás haciendo para mí, ya se puede hacer para todos, ¿no?". Sí: el marco es uno solo y cada persona ve el menú según sus cadenas. **Hecho en el código; el SQL del catálogo y de los usuarios de prueba, dado en el chat (pendiente de ejecutar).** Los detalles son **Opción** de Claude.

- **Un solo marco para todos** (`app/(app)/layout.tsx`), como los bocetos: menú lateral blanco, nombre del servicio arriba (NQSphere para la plataforma), campana y foto arriba a la derecha (la foto abre la cuenta y Log out), barra de comunicación abajo (News, Chats, Help, Ideas). Colores de los bocetos en `tailwind.config.ts` (`nq-*`). Iconos: lucide (los de la app), los más parecidos a los Tabler de los bocetos.
- **Sin portales por rol**: las direcciones no llevan el rol (`/care/medication`, no `/dashboard/educator/...`). La misma pantalla para todos; lo que cambia es lo que cada uno puede ver y hacer.
- **El menú, en un solo fichero** (`lib/menu/definition.ts`): todas las entradas de la educadora, la coordinadora y la plataforma, en un único orden, cada una con su cadena. Una entrada sale si la persona tiene su cadena; un bloque sin entradas no sale. Nombres únicos para los dos roles: "Risk Assessments" (la educadora decía "Risk Assessment"). Las entradas propias y las de equipo van separadas: Growth Plan / Growth Plans, My Documents / Documents, My Training / Training.
- **Cadenas: una por entrada del menú**, con el formato `BLOQUE.ENTRADA` (por ejemplo `CARE.MEDICATION`). Las acciones con peso dentro de una pantalla serán `BLOQUE.ENTRADA.ACCIÓN` (por ejemplo `CARE.MEDICATION.APPROVE`), y se crean con su módulo. Lista en `lib/auth/codes.ts` y en la tabla `authorizations` (69 de servicio y 3 de plataforma). Cada cadena va atada a su módulo: Care, Safety, Master Data, Calendar, Approvals, Analytics y la comunicación, a Basic.
- **Pantallas no construidas**: cualquier entrada del menú abre una página común "This screen is not built yet." (`app/(app)/[...path]/page.tsx`), solo para quien tiene su cadena. El día que se construye la pantalla en su dirección, la sustituye sola.
- **Protección**: cada página comprueba la cadena en el servidor (`requireAuth`); sin ella, "Page not found". Esconder el menú no basta.
- **Bloques abiertos**: el menú recuerda qué bloques abrió cada persona (en una cookie del navegador). El bloque de la página abierta empieza abierto.
- **Inicio**: el mismo para todos. Saludo y fecha en la zona horaria del servicio; en el centro, lo de hoy (para la plataforma: resumen de servicios, usuarios y roles); a la derecha, To do y Coming up, vacíos hasta que existan el motor de avisos y Calendar.
- **Todavía no**: My Workspace (atajos, necesita su tabla), los números rojos y naranjas del menú y de la campana (motor de To do), y la vista en móvil.

**Paquetes (Opción, sacados de los bocetos):**
- Educator: 52 cadenas: el menú del boceto `koolanga-educator-home-full.html`.
- Coordinator: 62 cadenas: el menú del boceto `koolanga-coordinator-home.html` (con Approvals y Analytics).
- Service Admin, Assistant y Parent: sin cadenas hasta que Irene diga su menú; de momento solo ven Home.
- Koolanga pasa a tener **todos los módulos** contratados (datos de prueba, para ver los menús completos).

**Usuarios de prueba** (nombres de los bocetos): Anna Lee (Coordinator), Sarah Jones (Educator), Helen Clark (Service Admin), Lucy Nguyen (Assistant) y James Brown (Parent). Los crea Irene en Supabase (Authentication → Users, con "Auto Confirm User"), con su email y un `+` (por ejemplo `nombre+educator@…`); el SQL los une a Koolanga con su rol.

## Cómo seguir: hilos por menú (propuesta de Claude, 04/12/2026, Opción)

Pregunta de Irene: "¿iríamos menú a menú? ¿Es ese el momento de ir creando otros hilos?".
- Sí, menú a menú, cada uno en su hilo ("Bloque – Menú"), cuando estén el marco, las cadenas y los usuarios de prueba (este paso).
- Antes, en GENERAL, conviene hacer las pantallas de Platform (Users y Roles and Authorizations), para que Irene cree usuarios y reparta cadenas sin SQL.
- Pocos hilos a la vez (2 o 3): todos tocan `lib/menu/definition.ts`, `lib/auth/codes.ts` y el SQL del catálogo. Cada hilo toca solo su carpeta y añade sus cadenas.
- Piezas comunes que mejor hacer una vez, antes de los módulos que las usan: el motor de To do (avisos) y la bandeja de aprobaciones.

**Orden (Decidido, Irene, 04/12/2026: "mi parte para crear usuarios, roles y autorizaciones; luego el To do y bandeja de aprobaciones, y luego vamos viendo"):**
1. Pantallas de Platform: Users, Roles and Authorizations (y Services).
2. Motor de To do y bandeja de aprobaciones.
3. Después, menú a menú.

**SQL del catálogo y los paquetes**: ejecutado por Irene (04/12/2026), sin errores.

**Alta de personas: invitación por email** (Decidido, Irene, 04/12/2026: "nuevos usuarios irán con invitación por mail").
- Irene invita desde Platform → Users (nombre, email, servicio y rol). La persona recibe un email con un enlace, pone su contraseña y entra.
- Mientras no acepta, la persona está **Invited** y no tiene ninguna cadena; al abrir el enlace pasa a **Active** (función `activate_my_account`).
- Los emails de Supabase (invitación y contraseña olvidada) salen por **Resend** (Authentication → Emails → SMTP Settings) con plantillas propias que llevan a `/auth/confirm` (las que trae Supabase no sirven con esta app). Lo configura Irene una vez. SMTP hecho y probado por Irene (04/12/2026): llega el email de contraseña olvidada. En el SMTP de Resend el usuario es siempre `resend` y la contraseña es una API key propia de Supabase (no la de la app).
- **Email de invitación: Opción** (Claude, 18/12/2026; Irene dijo que el que llegaba era "un horror": solo traía el enlace en bruto). Plantilla nueva con el diseño común de los emails (`lib/email/layout.ts`): título "Welcome to NQSphere", saludo con el nombre (`{{ .Data.full_name }}`; sin nombre, "Hello,"), "NQSphere has been set up and your access is ready", botón "Set my password and sign in" (el enlace va detrás del texto; debajo queda el enlace en pequeño por si el botón falla), "If you have any questions, please contact us at info@blue-lab.com.au" y aviso de que el enlace es personal. Asunto: "Your NQSphere access is ready". Boceto: `docs/mockups/nqsphere-email-supabase-invite.html`. **No está en el código**: es la plantilla de Supabase (Authentication → Emails → Invite user) y la pega Irene. Sirve para todas las invitaciones (admin del servicio, equipo, padres). **Pendiente**: que Irene la pegue y la pruebe con "Resend invitation".
- **Email de contraseña olvidada: Opción** (Claude, 18/12/2026; Irene: "cambia lo de contraseña olvidada"). Misma plantilla y diseño que la invitación: título "Reset your password", botón "Choose a new password" (enlace a `/auth/confirm` con `type=recovery`, y de ahí a `/auth/update-password`), "si no lo pediste, ignóralo", contacto `info@blue-lab.com.au`. Asunto: "Reset your NQSphere password". Boceto: `docs/mockups/nqsphere-email-supabase-reset.html`. Se pega en Supabase (Authentication → Emails → Reset password). **Pendiente**: que Irene la pegue y la pruebe con "Forgot your password?". Arriba pone NQSphere porque Supabase no sabe de qué servicio es la persona.
- **Solo hay dos emails de Supabase que la app dispara**: Invite user y Reset password (no hay registro, cambio de email ni enlace mágico). Las otras plantillas de Supabase (Confirm signup, Magic link, Change email address, Reauthentication) no se envían nunca y no hace falta tocarlas.
- **Opción** de Claude: un botón "Resend invitation" para quien no ha aceptado todavía.
- **Quién crea a quién** (Decidido, Irene, 04/12/2026): Irene crea, desde Platform → Services, solo el admin de cada servicio (rol Service Admin, el "FDC admin"). El resto de personas del servicio las crea el propio servicio desde sus maestros (otro hilo).
  - **Pendiente** (Irene, 04/12/2026: "creo que quiero que el fdc admin pueda crear coordinadores y educadores, que son usuarios, y a partir de ahí voy a otro hilo a crear los datos maestros"): que el admin del servicio invite ya, en este hilo, a las coordinadoras y educadoras de su servicio.
  - Irene (04/12/2026) no quiere dos sitios ("un lado con usuarios y otro como team va a ser un lío para ellos; ellos entienden de roles"): al crear el usuario con su rol, que quede ya en The Team, de forma transparente.
  - **Opción** de Claude (04/12/2026), análisis de esa idea:
    - El admin del servicio no ve ninguna pantalla "Users": ve **The Team** (Master Data). "Add person" pide nombre, email y rol, y envía la invitación. Platform → Users queda solo para Irene.
    - No hay dos registros que mantener: The Team es la lista de las personas del servicio (la misma tabla `app_users`). Lo que tenga The Team de más (formación, documentos…) se guarda aparte, unido a la persona, cuando se haga en el hilo de maestros; se rellena en ese momento o después.
    - Cambiar de rol (Educator → Coordinator) no crea nada nuevo: es la misma persona.
    - Los padres no se crean en The Team, sino en Parents (con sus hijos), con la misma invitación. Cada persona se crea donde pertenece.
    - Cadenas: `MASTER_DATA.THE_TEAM` para ver la lista y una nueva `MASTER_DATA.THE_TEAM.MANAGE` para añadir, cambiar roles y archivar. Irene decide qué roles la llevan.
    - El admin del servicio no da excepciones ni cambia los paquetes de los roles: eso sigue siendo de Irene.
  - Irene (04/12/2026): "ok, crea the team". Claude propone dejar aquí lo básico (lista, alta con rol e invitación, ficha con roles y archivar) y la ficha profesional para el hilo de maestros (este hilo ya es largo y esa parte necesita su propia conversación sobre campos). Pendiente de que Irene lo confirme.
  - **Hecho por Claude (04/12/2026); SQL ejecutado y visto por Irene** ("ok, está ok", tras dar las cadenas al Service Admin). Irene sigue The Team en el hilo "Master Data – The Team":
    - **The Team** (`/master-data/the-team`, cadena `MASTER_DATA.THE_TEAM`): las personas del servicio con sus roles (no salen quienes solo son Parent), búsqueda y "Add person" (nombre, email y rol de equipo; envía la invitación). Ficha de cada persona (`/master-data/the-team/<id>`): nombre y teléfono, roles de equipo, "Resend invitation" y Archive/Reactivate.
    - Con `MASTER_DATA.THE_TEAM` solo se ve (por ejemplo, la coordinadora); con `MASTER_DATA.THE_TEAM.MANAGE` (nueva) se añade, se cambian roles y se archiva.
    - **Las mismas piezas que Platform → Users**, movidas a `components/people/` (lista, invitación, ficha) y `lib/people/` (acciones, quién puede qué). Platform → Users sigue igual para Irene.
    - En To do, el admin del servicio ve también "Invitation not accepted" de su equipo.
    - **Opción** de Claude: nadie se cambia sus propios roles ni se archiva (también en la base de datos); el admin del servicio puede dar cualquier rol de equipo, también Service Admin.
    - Para el hilo de maestros: The Team se amplía desde aquí (`app/(app)/master-data/the-team/`), no se rehace. Lo que tenga de más se guarda en una tabla aparte unida a `app_users`.
- Hecho (04/12/2026): pantalla Platform → Users (lista con búsqueda y filtro por servicio, "Invite user" y "Resend invitation") y activación al abrir el enlace en `/auth/confirm`. Por ahora se invita con un servicio y un rol de servicio; el rol se cambia después en Roles and Authorizations.

**Usuarios de prueba**: Irene prefiere crearlos desde la app, no en Supabase ("¿podemos esperar a que lo pueda hacer yo en la app y ya se prueba?"). **Decidido**: se espera. El SQL del catálogo y de los paquetes se ejecuta ya; el bloque de usuarios de prueba se salta (sin emails no hace nada).

## Una persona con dos roles: modo Coordinator y modo Admin (20/12/2026)

**Estado: Opción, programada el 20/12/2026** (propuesta de Claude; Irene vio el boceto y dijo "me gusta" y "prográmalo"; sigue en Opción hasta que Irene lo dé por Decidido). **Sin probar con sesión**: solo pasan tipos y lint; lo prueba Irene con una persona con los dos roles (ver "Construido"). Pedido de Irene: una coordinadora puede ser a la vez Service Admin, sin dos usuarios; que el menú muestre dos tipos de secciones, una u otra (no a la vez), quizá con otro color cuando está como admin. Boceto: `docs/mockups/nqsphere-modes.html` (ver `base-bocetos.md`).

Hoy: el menú es la suma de las cadenas de todos los roles de la persona (`visibleMenu`), así que una coordinadora con rol de Service Admin ve un solo menú largo y mezclado.

Propuesta:
- **Un interruptor de dos partes (Coordinator | Admin) justo debajo del logo, siempre en el mismo sitio.** Una sola pulsación. Solo aparece si la persona tiene dos roles; con uno, la pantalla es la de hoy.
- **Entra en Coordinator** (su trabajo diario) y la app recuerda el último modo usado. Admin es una decisión consciente.
- **Qué cambia en Admin**: solo el color de acento (azul a violeta), una franja fina arriba, la etiqueta "Admin mode" junto a la foto y un aro en la foto. El color nunca es la única señal (también hay texto e icono). Menú blanco, mismos componentes, misma distribución.
- **Qué muestra cada modo**: las entradas cuya cadena tiene el rol de ese modo. Si las dos funciones tienen una entrada, sale en las dos y abre la misma pantalla (no se duplican pantallas). Home cambia de contenido según el modo; Calendar y la barra de comunicación son comunes.
- **Que no se pierda nada**: el modo inactivo muestra un número rojo en el interruptor con sus pendientes, y bajo To do sale una línea "N more in Admin mode". La campana cuenta solo el modo activo.
- **Desde un aviso del otro modo** (To do o campana): la app cambia de modo sola, abre la pantalla y avisa unos segundos con "Back to Coordinator".
- **Alternativas del boceto**: `#dark` (menú oscuro en Admin: se nota más, pero es más trabajo, rompe "menú blanco y un solo acento" y es pesado si lo usa a diario) y `#avatar` (el cambio dentro del menú de la foto: más limpio pero escondido, dos pulsaciones y sin sitio para el número de pendientes). Claude recomienda el interruptor bajo el logo con el cambio de acento.
- **Técnica** (por confirmar): una cookie con el modo activo; `visibleMenu` y `requireAuth` usan solo las cadenas de ese rol. Es la opción segura: en modo Coordinator no se puede abrir una pantalla de Admin escribiendo la dirección. Alternativa más sencilla: el modo solo filtra el menú y las cadenas valen siempre; menos código pero ocultar no protege.
- **Construido (20/12/2026)**:
  - **Qué es un modo**: solo existe para quien tiene **a la vez** los roles Coordinator y Service Admin (`lib/auth/modes.ts`). En un modo, la persona pierde las cadenas que **solo** da el otro rol (las del paquete del otro rol que el rol activo no da; `role_authorizations`) y, en `roleCodes`, el otro rol. Las excepciones por persona se mantienen. Si no se puede leer el paquete, la persona conserva el menú mezclado de antes. Sin SQL nuevo.
  - **Un solo sitio** (`lib/auth/current-user.ts`): `getCurrentUser` ya devuelve a la persona **en su modo**, así que el menú, `requireAuth`, `hasAuth`, To do y los niveles (`seesLevelOf`) lo respetan sin tocar cada pantalla. Campo nuevo `user.modes` (`{ active, other }`, vacío si no tiene los dos roles).
  - **El modo es una cookie** (`nq_mode`, solo preferencia: el servidor comprueba el rol). Entra en **Coordinator** si no ha elegido. Cambia con `/mode?to=…&next=…` (`app/mode/route.ts`), una petición normal que abre Home; no es una Server Action para que la página se dibuje de cero con el modo nuevo.
  - **Interruptor** bajo el logo (`components/app-shell/mode-switch.tsx`), con el número rojo de lo que espera en el otro modo. **Admin**: acento violeta (variables `--nq-acc-rgb`, `--nq-accbg-rgb`, `--nq-page-rgb` en `app/globals.css`, activadas por `:root:has(.mode-admin)`; `tailwind.config.ts` las lee), franja de 4 px arriba, etiqueta "Admin mode" junto a la foto (un clic vuelve al otro modo) y aro en la foto.
  - **Que no se pierda nada**: bajo To do (Home y `/todo`) sale "N more in Admin/Coordinator mode" (`components/todo/other-mode-line.tsx`), sin contar lo que ya sale en este modo. La campana cuenta solo el modo activo. Home dice el rol con el que trabaja, no los dos.
  - **Salto automático**: si una página no es de este modo pero sí del otro, `requireAuth` cambia de modo, abre la página y avisa 8 segundos con "Back to…" (`mode-band.tsx`, `nq_mode_note`). Para saber la dirección, el proxy pone la cabecera `x-nq-path` (`lib/supabase/proxy.ts`); sin ella, "Page not found" como antes.
  - **Límites**: (1) la base de datos (RLS) sigue viendo los dos roles, así que en modo Coordinator una consulta puede devolver datos de todo el servicio aunque la app ya no ofrezca la pantalla; el modo es cómo la app muestra y comprueba, no un segundo login. (2) Unos pocos controles tienen el azul escrito a mano (`accent-[#185FA5]` en casillas, sombras del calendario, impresiones) y no cambian en Admin. (3) La pantalla de inicio de Admin del boceto (tarjetas de gente, formularios, documentos) **no está hecha**: Home sigue siendo la misma y cambia solo To do, el rol y los menús. (4) En el primer pintado de Admin puede verse un instante el azul, hasta que llega la franja.
- **Por decidir (Irene)**: qué entradas son de cada modo (el boceto usa una división de ejemplo: Admin = Master Data completo con Forms y Plan rules, Governance, Quality, Reconciliation, People, Reports y Analytics; Coordinator = Care, Safety, Child Learning, Approvals y su equipo) (en la app **no hay división escrita**: sale de las cadenas de los roles Coordinator y Service Admin, que Irene reparte en Platform → Roles and Authorizations; lo que solo tiene un rol sale solo en su modo, y lo que tienen los dos sale en los dos); si el modo se aplica también a Platform (el master admin) o solo a servicios; si las cadenas obligan a mirar la regla "se ven los datos de las personas de un nivel más bajo" (`base-documentos.md`) al cambiar de modo.

## Pantallas de plataforma: Roles, Services, ficha de la persona y My profile (04/12/2026)

**Hecho y probado por Irene** (04/12/2026: "todo probado, todo ok"; SQL ejecutado). Pedido de Irene: "empieza construyendo y me pasas lista de detalle de pruebas".
- **Roles and Authorizations** (`/platform/roles`): lista de roles con sus cadenas y personas. Cada rol (`/platform/roles/<CODE>`): nombre, descripción, cadenas marcadas por bloque del menú (con "All" y "None" por bloque), quién lo tiene e historial. "New role" y "Delete role" (solo si nadie lo tiene). Un rol de servicio solo puede tener cadenas de servicio, y uno de plataforma solo de plataforma.
- **Services** (`/platform/services`): lista; "New service" (nombre, código y zona horaria; los módulos obligatorios se ponen solos desde hoy). Cada servicio: datos (dirección con Geoscape o a mano, teléfono, email, zona horaria, Active/Archived), módulos con fechas ("Add" desde una fecha, "Stop" desde hoy), su **Service admin** con "Invite service admin" (la misma invitación que en Users) y todas sus personas.
  - **Columna "Opens" en Modules** (Irene, 18/12/2026: "sí, hazlo"): dice qué bloques del menú abre cada módulo (por ejemplo, Basic: Calendar, Approvals, Reports, Analytics, Care, Safety, Master Data, Communication). Sale de las cadenas de `authorizations` agrupadas como el menú (`opensByModule` en `lib/auth/catalogue.ts`), así que un bloque o una cadena nueva aparece sola. Una cadena que no abre pantalla (`SERVICE.ALL_DATA`) no cuenta. Solo Basic es obligatorio (`modules.is_mandatory`, comprobado por Irene el 18/12/2026). `CALENDAR.VIEW.CREATE` estaba sin módulo y se ató a Basic con SQL (18/12/2026).
- **Ficha de la persona** (`/platform/users/<id>`, desde Users, un rol o un servicio): nombre, teléfono y servicio; roles; excepciones (dar o quitar una cadena, con fechas y motivo); "What they can open today"; historial; Archive o Reactivate.
- **My profile** (`/profile`, desde la foto): nombre, teléfono y formato de fecha; enlace para cambiar la contraseña; servicio y roles solo se ven.
- Piezas comunes nuevas, para reutilizar en todos los menús: `Modal`, `form-parts` (Field, FormError, Notice), `useAction`, `Pill`, `BackLink`, `AddressFields` (Geoscape) y `lib/action-result.ts`.

**Decidido** (Irene, 04/12/2026: "no poder cambiar mis roles está ok"):
- En tu propia ficha no puedes cambiarte los roles.

**Opción** de Claude (provisional, a confirmar por Irene):
- En tu propia ficha tampoco puedes cambiarte las excepciones ni archivarte: así nadie se deja sin acceso por error. Y el rol Master Admin nunca pierde `PLATFORM.AUTHORIZATIONS.MANAGE`.
- Archive bloquea también el login (Supabase) y no borra nada. Reactivate devuelve a Active, o a Invited si nunca abrió la invitación.
- Un módulo obligatorio (`is_mandatory`) no se puede parar. "Stop" de un contrato que aún no ha empezado lo borra.
- Formatos de fecha: `31/12/2026`, `31 Dec 2026` y `2026-12-31`. Todavía no se usan en ninguna pantalla.
- El email no se cambia desde la app (es el login).
- La foto de perfil se deja para más adelante: hace falta decidir dónde se guarda y quién ve las fotos (datos de un servicio que no deben verse desde otro).

**SQL nuevo** (en el chat, 04/12/2026): `authorizations_of_user` (lo que una persona puede abrir hoy, solo para quien gestiona usuarios o autorizaciones) y `update_my_profile` (una persona cambia solo su nombre, teléfono y formato de fecha).

## Cadenas nuevas del motor de formularios (04/12/2026)
**Opción** de Claude (hilo "Master Data – The Team"; ver `base-formularios.md`). SQL dado en el chat.
- `PLATFORM.FORMS.MANAGE` (plataforma, para Master Admin): entrada **Forms** en Platform (`/platform/forms`), los diseños base y las copias de cada servicio.
- `MASTER_DATA.FORMS` (servicio, módulo Basic, para Service Admin): entrada **Forms** en Master Data, después de Other Adults (`/master-data/forms`). El servicio cambia y publica su propia copia.
- `SERVICE.ALL_DATA` (servicio, módulo Basic, para Service Admin; 05/12/2026): ver los datos de todo el servicio. Sin ella, cada uno ve lo suyo y lo de las educadoras con las que trabaja (`team_links`). Ver `base-the-team.md`, "Relaciones y visibilidad: construido".
- `MASTER_DATA.MY_HOME` (servicio, Basic, para Educator): ya estaba en el código; el SQL se repite por si no se ejecutó.
