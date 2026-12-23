# Menú básico por usuario (Koolanga) y limpieza visual

## Menú básico asignado a un usuario concreto (03/12/2026)

**Estado: Opción** (propuesta de Claude, 03/12/2026). Pendiente de que Irene la apruebe y diga el rol del usuario y las entradas del menú.

Qué hay hoy (leído en `lib/menus/server.ts`, `lib/menus/staff-menu.ts`, `lib/menus/tree.ts`, layouts de `app/dashboard/*`):
- Los cuatro roles de staff tienen UN menú en el código, filtrado por el contrato del servicio (bloques) y ordenado por la lista del master.
- Ya existe un filtro por persona: `TreeContext.excluded` (claves de entradas que se quitan). Lo usan las tareas delegadas y My Team.

Propuesta (poco código, reutiliza lo que hay):
- Una columna nueva en `app_users`: `menu_profile` (texto, vacía = menú normal; `basic` = menú básico).
- Una lista en el código con las entradas del menú básico de cada rol: una para educator y otra para coordinator (Irene, 03/12/2026: necesita una educadora y una coordinadora con menú básico; las entradas las dirá ella).
- No se crean roles nuevos: son los roles educator y coordinator de siempre con la marca `basic`.
- No se quita nada del código ni de los módulos: el filtro solo oculta, a los usuarios con la marca, lo que no está en su lista. Para añadir menús en el futuro se añaden entradas a la lista; quitando la marca, el usuario ve el menú completo (el que le da su contrato).
- `loadMenuTree` deja solo esas entradas cuando el usuario tiene `basic`. Un único sitio, sirve para todos los portales.
- Asignarlo: por SQL (un UPDATE de un usuario). Sin pantalla de momento.

Avisos:
- Ocultar una entrada no la protege: si alguien escribe la dirección, la pantalla se abre.
- Choca en parte con decisiones anteriores: "los menus nunca pueden estar ocultos" (Irene, 27/10/2026) y la quita de los ticks de menú por persona (Irene, 04/11/2026).
- Alternativa sin código: si Koolanga es su propio servicio, el contrato ya oculta bloques enteros. Solo bloques, y para todos los usuarios del servicio.

### Entradas de la educadora (Irene, 03/12/2026)

Master Data, Risk Assessments, Daily Checklist, Emergency Management, Incident y todo Care. En el código:
- Bloques enteros: `care` (lo que se añada a Care en el futuro aparece solo) y `master-data` (Parents, Children, Animals, Transport, Other Adults).
- Entradas sueltas de Safety: `daily-checklist`, `excursions` (Risk Assessment, donde la educadora los crea), `emergency-management`, `incidents`.
- El botón Dashboard de arriba se mantiene. Calendar, Analytics y el resto de bloques no salen.

Coordinadora: pendiente de que Irene diga sus entradas.

## Forma de trabajar y Risk Assessments (03/12/2026)

**Estado: Decidido** (Irene, 03/12/2026):
- "Lo que tenemos para RA no va a continuar." Hace falta un proceso nuevo y claro en el que la educadora participe en la creación de las RA y a la vez se la guíe. Se diseña más adelante, en su propio menú.
- Se irá menú a menú con el nuevo formato gráfico y de usabilidad, una vez cerrado el dashboard.
- No se puede integrar con Harmony (allí está la asistencia oficial).

## Limpieza visual

**Estado: Opción** (boceto de Claude en el chat, 03/12/2026, pendiente de que Irene lo apruebe). Irene pidió ver el diseño antes de cambiar nada.

Boceto (portal de la educadora):
- Menú lateral blanco, sin bloques de colores: el nombre del bloque es un título pequeño gris y debajo van las entradas con icono gris. Un solo color de acento para la entrada abierta.
- El logo y el nombre del servicio arriba.
- ~~Pantalla de inicio: tres accesos rápidos (Daily checklist, New risk assessment, Report incident) y lista "Needs your attention".~~ Sustituido por el boceto 2 (abajo).

Boceto 2 de la pantalla de inicio (03/12/2026). Irene: lo que más preocupa hoy son las RA que ya tienen y no están renovadas y, sobre todo, las autorizaciones (authority forms) que los padres tienen que firmar; también Daily Checklist y Daily Routine. Los incidentes no son diarios: fuera del inicio (siguen en el menú).
- "Today": dos tarjetas, Daily checklist (estado de hoy y botón Start) y Daily routine (niños registrados de hoy y botón Continue).
- "Risk assessments that need you": tres contadores que filtran la lista (Expired, Expiring in 14 days, Waiting for parents).
- Lista con una fila por RA: qué le pasa (caducada, días que faltan, firmas "3 of 5 parents signed" con barra, no enviada, rechazada) y una sola acción (Renew, Remind, Send, View).
- Datos que ya existen: RA caducadas (`lib/ra-instance/expired-gate`) y estados de las autorizaciones (`lib/ra-instance/authorisation-rules.ts`: Not sent, Sent not signed, Signed, Declined). Por comprobar: el aviso de "caduca pronto" (14 días es un ejemplo), si existe un recordatorio a los que no han firmado o es reenviar, y qué cuenta como "hecho" en Daily Routine.
Boceto 3 de la pantalla de inicio (03/12/2026, **Opción**, sustituye al 2). Idea de Irene: marcar la asistencia del día en el dashboard y que el resto se ajuste a esos niños.
1. "Who's here today": un toque por niño. Reutiliza la asistencia que ya existe en Daily Routine (tabla `daily_routine_attendance`, `lib/daily-routine/server.ts`): sin tabla nueva, y Daily Routine ya trabaja solo con esos niños.
2. "Today": Daily checklist y Daily routine; debajo "Medical needs today" solo de los niños presentes (Medical Conditions y Medication). La tarjeta médica es propuesta de Claude.
3. "Outings today": por cada salida, Ready (todos los presentes tienen la firma), Can't go (un niño presente sin firma, con el botón "Ask parents") o Can't go (un padre dijo que no).
- Sin niños marcados, el resto de la pantalla solo dice "Mark who is here to see today's plan."
- Aviso: esta asistencia NO es el registro oficial de entradas y salidas (eso es Harmony); solo sirve para organizar el día.
- Las salidas dependen del proceso nuevo de RA (pendiente): el boceto usa las firmas de los padres como dato de ejemplo.

### Avisos y tareas pendientes en la pantalla de inicio (03/12/2026)

**Estado: Opción** (propuesta de Claude, pendiente de Irene). Pregunta de Irene: dónde salen los avisos (un niño nuevo con medical condition, un medicamento de hoy, una RA por renovar) sin llenar la pantalla.

Regla: cada aviso sale en UN solo sitio según su tipo.
- Lo que es de HOY y tiene hora (medicación a las 12:00, alergias de los presentes): en "Medical needs today". No se repite en To do.
- Lo que hay que hacer pero no tiene hora (completar el plan médico de un niño nuevo, RA que caduca o caducada, autorización de medicación que caduca, menú por publicar, requisitos de padres por revisar): en una columna "To do" a la derecha.
- Columna To do: máximo 5, rojos primero y luego naranjas; cada fila con qué hay que hacer, de quién y un solo botón (Complete, Renew, Review, Open). Debajo "View all N", que abre la lista de avisos que ya existe (Dashboards, `base-dashboards.md`), filtrada a las áreas de su menú. Sin pendientes: "You're all caught up".
- Campana de arriba con el total. En el menú, un número pequeño junto a cada entrada con pendientes (rojo si alguno es urgente, naranja si no). El portal ya pinta números en el menú (`BlockCountBadge`).
- Solo rojo y naranja: nada de amarillo ni morado en el inicio.
- Por comprobar: qué avisos existen ya en el código (por ejemplo, "niño nuevo sin plan médico" puede no existir) y que la lista de avisos se pueda filtrar por las áreas del menú básico.
- Boceto: `docs/mockups/koolanga-educator-home-todo.html`.
- **Las RA en To do** (Irene, 03/12/2026: "the needs you quizas complica mucho la vista de la lista en si de los ra? quizas podemos poner eso a la derecha del dashboard?"). **Estado: Opción**. Los 5 avisos de RA del boceto salen en To do con los mismos textos que la lista de RA: TAFE Playgroup caducada y Digital devices con cambios pedidos, en rojo; Perth Zoo en borrador, Water hazard por renovar y Joondalup Library con firmas pendientes, en naranja. Cada botón lleva a su RA. El número del menú de Risk Assessment (5) es el mismo que el contador "Needs you" de la lista. Ver `base-risk-assessments.md`.
- Por decidir: si las otras pantallas con bloque "Needs you" (Emergency, Incident y las de Care) también lo quitan. Claude cree que no hace falta: allí son listas cortas de tarjetas y el bloque no estorba; en RA estorbaba porque la lista es una tabla ancha y ya tiene contadores.

Lista completa y al día de todos los bocetos: `base-bocetos.md` (04/12/2026). Bocetos guardados (Irene, 03/12/2026: "sí, guárdalos") en `docs/mockups/`: `koolanga-educator-home.html` (inicio, 3 excursiones), `-home-10.html` (10 excursiones), `-home-med4.html` (4 medical needs), `-home-todo.html` (columna To do), `koolanga-educator-medical.html` (Medical Conditions), `koolanga-educator-support.html` (Support Plans), `koolanga-educator-parent-requirements.html` (Parent Requirements), `koolanga-educator-court-order.html` (Court Order), `koolanga-educator-medication.html` (Medication), `koolanga-educator-daily-routine.html` (Daily Routine) , `koolanga-educator-weekly-menu.html` (Weekly Menu) y los de Master Data: `koolanga-educator-children.html`, `-parents.html`, `-animals.html`, `-transport.html` y `-other-adults.html`; y los de Safety: `koolanga-educator-daily-checklist.html`, `-emergency.html`, `-incident.html`, `-risk-assessments.html` y `-ra.html` (03/12/2026, Opción; ver `base-daily-checklist.md`, `base-emergency.md`, `base-incident.md` y `base-risk-assessments.md`). Se ven arrancando "mockups" de `.claude/launch.json` (`docs/mockups/serve.js`, puerto 4317): http://localhost:4317/<fichero>.

- Técnica propuesta: la misma que la paleta del portal de padres (`base-diseno.md`, variables CSS con una clase), activada primero solo para los usuarios con menú básico.

## Inicio con el menú completo de la educadora (04/12/2026)

**Estado: Opción** (boceto de Claude). Pedido de Irene: "quiero que me aparezca solo el dashboard que creamos, pero voy a necesitar todos los menus que estan previstos, incluyendo la parte de comunicaciones… quiero que vean todos los menus que la educadora podra tener en el futuro".

Boceto: `docs/mockups/koolanga-educator-home-full.html`. Es la página que abre ahora http://localhost:4317/ (`serve.js`). Con `#all` se abren todos los bloques, para capturas.

**Cambios del menú de la educadora que pide Irene (04/12/2026)**, sobre el menú de `lib/menus/definition.ts`. Aplicados en el boceto; en el código, **Pendiente** hasta que Irene lo diga:
- **Governance**: quitar Meetings and Decisions, Complaints, Worker Register y Care Exceptions. Quitar también **Compliance Calendar** (Irene, 04/12/2026: "todo debe aparecer en el calendario de arriba"). Quedan Policies, Procedures, Roles and Responsibilities y Reflective Practice.
- **Quality**: solo Vision y QIP (fuera Self-Assessment y Actions).
- **Reconciliation**: solo Vision y el plan, que en el boceto se llama "RAP" (Irene escribió "la vision y el qip"; Claude entiende que es el plan de Reconciliation). Fuera Self-Assessment y Actions.
- **People**: quitar Staffing Arrangements y Onboarding. Quedan Growth Plan, My Documents, My Training, Courses, Collaboration y Strengths.
- **Analytics**: fuera del menú de la educadora.
- **Child Safety Concern**, menú nuevo en Safety, después de Incident (Irene, 04/12/2026: "quizás un menú nuevo Child safety concern en safety bloque?"). Es la vía confidencial para una preocupación de protección infantil: nunca va a las familias, solo a la coordinadora. Ver `base-incident.md`.
- **Un menú para su assistant y su relief educator** (Irene, 04/12/2026: "se puede añadir también, pero no como staffing arrangements, porque ese nombre para la educadora no dice nada"). Propuesta de Claude, **Opción**: llamarlo **My Team** y ponerlo el primero de People. Alternativa: "Assistants and Relief". Aplicado así en el boceto.
- **Digital Devices**, entrada nueva en **Master Data**, después de Transport (Irene, 04/12/2026: "¿en master data?" y "cámbialo en el mockup"). Es el registro de los aparatos digitales de la educadora; el servicio aprueba cada uno. Ver `base-risk-assessments.md`.
- **Comprobaciones durante el sueño**: dentro de Daily Routine, sin menú nuevo (Irene, 04/12/2026). Ver `base-daily-routine.md`.
- **Sin respuesta todavía** (propuestas de Claude del 04/12/2026): aviso de ratio en "Who's here today" (Reg 124), personas autorizadas a recoger al niño en su ficha (Reg 160), tipo "Closed / leave" en el calendario que avise a las familias, "Report a complaint" dentro de Helpdesk o Incident, y vacunación en la ficha del niño.

**Cómo está hecho el boceto:**
- **Menú lateral**: todos los bloques del código en su orden (My Workspace, Child Learning, Care, Safety, Knowledge Base, Master Data, línea fina, Governance, Quality, Reconciliation, People).
  - **Home y Calendar** van sueltos arriba, sin bloque (Irene, 04/12/2026: "sobre calendar tienes razón"). Boceto del calendario: `docs/mockups/koolanga-educator-calendar.html` (ver `base-calendario.md`).
  - **My Workspace son los atajos de la educadora** (Irene, 04/12/2026: "la educadora podrá meter los links a los menús que más usa"). En el boceto: Daily Routine, Risk Assessment, Medication y "Add a shortcut". Es el único bloque que empieza abierto, porque es su acceso rápido.
  - **Safety termina con Home Assessments, Compliance Visits y Non-compliance**, en ese orden (Irene, 04/12/2026): Non-compliance va después porque puede venir de cualquiera de las dos.
  - El resto de bloques empiezan **cerrados** con un número (rojo si hay algo urgente, naranja si no). Así el menú entero cabe en una pantalla. Al abrirlos, cada entrada lleva su número. Propuesta para la app: que el menú recuerde qué bloques abrió.
  - Abierto del todo son 46 entradas (unos 2.000 px): por eso no puede estar siempre abierto.
  - El menú se desplaza solo, y la comunicación queda siempre visible abajo.
- **Comunicación abajo**: cuatro iconos con etiqueta corta, News, Chats, Help e Ideas (en la app son Noticeboard, Chats, Helpdesk y Got a Good Idea?, solo con icono). El arriba-derecha deja solo la campana y la foto: el icono de mensajes se quita porque Chats ya está abajo.
- **El centro no cambia**: sigue siendo lo de HOY (quién está, Daily checklist y routine, medical needs, salidas). Los avisos de los otros menús van a la derecha, según la regla de un solo sitio por aviso.
- **Columna derecha, dos tarjetas:**
  - **To do** de todos los menús. Cada fila dice de qué menú viene, con su icono. Ejemplos nuevos: Growth Plan ("Add evidence to your plan"), My Training (certificado de primeros auxilios que caduca), Policies (leer y firmar la nueva versión).
  - **Coming up**, lo que tiene fecha en los próximos 10 días, sacado de Calendar: la reunión del Growth Plan, la Compliance Visit, el último día de un curso y la excursión a Perth Zoo.

**Ancho del inicio — Decidido** (Irene, 05/12/2026: "toda la parte de la derecha está desperdiciada. Quiero que se ajuste al máximo al screen en el dashboard"):
- El inicio usa todo el ancho de la pantalla. Antes tenía un máximo de 1226 px.
- El centro ocupa lo que queda libre. La columna derecha (To do y Coming up) crece con la pantalla: es el 30 % del ancho, nunca menos de 340 px.
- En una pantalla estrecha, las dos columnas se ponen una debajo de la otra.
- Hecho en `app/(app)/page.tsx` y visto por Irene en su pantalla (05/12/2026: "me gusta").

**Por decidir:**
- **Collaboration**: no hay ninguna nota en los documentos base. En el código es una página vacía del bloque People (menú del 04/11/2026), sin descripción. Puede que fuera para el estándar 4.2 de NQS ("Professional collaboration"), pero es una suposición. Irene decide si se queda.
- Cómo elige la educadora sus atajos de My Workspace (por ejemplo, una estrella junto a cada entrada del menú) y si hay un máximo.

**Aclarado por Irene (04/12/2026)**, no se solapan con las RA de "Your home":
- **Home Assessments**: un proceso que hace la coordinadora una vez al año.
- **Compliance Visits**: una vez al mes; es el registro de esas visitas.
- Si el menú básico (más arriba) sigue en pie para algunas educadoras, o todas ven el menú completo.

## Menú de la coordinadora (04/12/2026)

**Estado: Opción** (boceto de Claude). Pedido de Irene: "un mockup sencillo, solo de menús, para el coordinador, porque todo va relacionado. Si pruebo los RA con la educadora necesito también probar con el coordinador".

Boceto: `docs/mockups/koolanga-coordinator-home.html`. `#all` abre todos los bloques; `#diff` marca con un borde amarillo lo que solo tiene la coordinadora.

**Sale del código** (`lib/menus/definition.ts`, coordinator), con lo decidido para todos el 04/12/2026: Home y Calendar sueltos arriba, My Workspace = atajos, sin Compliance Calendar.

**Lo que tiene de más que la educadora** (17 entradas):
- Arriba: **Approvals** (propuesta de Claude: la bandeja única de aprobaciones; Irene está pensando las autorizaciones).
- Safety: **Roster**; Risk Assessments es la lista de las RA de sus educadoras, no la de crear.
- Master Data: **The Team** (Animals, Transport y Other Adults de cada educadora se ven desde su ficha).
- Governance completo: además, **Meetings and Decisions, Complaints, Worker Register y Care Exceptions** (a la educadora se le quitaron).
- Quality y Reconciliation completos: además, **Self-Assessment y Actions**.
- People, sobre su equipo: **Onboarding, Staffing Arrangements, Training, Documents y Growth Plans** (los de todos). Courses, Collaboration y Strengths, igual que la educadora.
- **Analytics**, al final, separado por una línea.

**Nuevo también para la coordinadora** (sale de lo decidido para la educadora):
- **Child Safety Concern** en Safety: aquí recibe las preocupaciones (punto azul: menú nuevo).
- **Digital Devices** en Master Data: la lista de los aparatos de todas sus educadoras, para aprobarlos.

**Lo que no tiene y la educadora sí**: My Documents, My Training y Growth Plan propios (los suyos van en el menú de su foto, como ya está en el código), Animals, Transport, Other Adults y My Team.

**El centro del inicio** (sencillo, para que la captura no salga vacía):
- "Waiting for your approval": la RA de Perth Zoo y la de Landsdale Farm de Sarah, su tablet, un incidente de Priya Patel y una assistant nueva de Kate Wilson.
- "Your educators": cuántos niños tiene hoy cada una y sus avisos.
- A la derecha, To do (por ejemplo, la preocupación de protección infantil, en rojo) y Coming up.

**Por decidir:**
- Si Approvals va como entrada propia o los avisos de aprobación solo salen en To do.
- Dónde van RA Templates y la biblioteca de RA (hoy en el código con permiso; no salen en este menú).
- Si a la coordinadora también se le quita algo de Governance, Quality o Reconciliation.

## Excursiones y avisos en el inicio de la educadora (23/12/2026)

**Decidido** (Irene, 23/12/2026):
- Lo de Risk Assessments se **adapta al inicio que ya existe**, no a un inicio distinto.
- Los avisos ("needs your attention") **son el To do**: no hay otro bloque.
- "Today you can't go to…" **no puede ser un cuadro por excursión** (10 excursiones y un niño sin firmar no pueden ser 10 cuadros).
- Una excursión regular **puede no tener día fijo** (por ejemplo, cada quince días, avisando a los padres): esa **no puede salir en Coming up**.

**Opción** (Claude, boceto http://localhost:4317/nqsphere-ra.html#home): dentro de "Outings today", una frase ("Today you can't go to…") y **una línea por niño** con lo que le falta y el botón "Ask parents"; al pulsarla, el detalle sale a la derecha.

**Segunda ronda** (Irene, 23/12/2026):
- **Decidido**: la sección se llama **Outings**, no "Outings today" (algunas son regulares y no se sabe si va hoy).
- **Decidido**: "Who's here today" puede estar en el inicio y también en Daily Routine, y es **una sola lista**: al cambiar una cambia la otra. Daily Routine ya la tiene; el inicio real todavía no.
- **Decidido**: el menú Analytics se llama **Readiness** (`base-readiness.md`).

**Tercera ronda** (Irene, 23/12/2026):
- **Decidido**: **Outings** es **la lista de excursiones** de la versión anterior ("con la lista de las excursiones"), ordenada por color y con leyenda. Sustituye a la propuesta de "una línea por niño".
- **Opción** (Claude): una fila por excursión con su estado (Can't go, Renewal soon, In progress, Ready), el motivo y un botón. Se calcula con los niños marcados en "Who's here today". Se ven las que necesitan algo y, hasta ocho filas, las listas; el resto con "Show all". La frase "Today you can't go to…" ya no va aparte: lo dicen las filas rojas, que van primero.

## Inicio del padre (22/12/2026)

**Estado: Opción** (Irene, 22/12/2026: "tiene muy vacío todo, quizás en el dashboard puede ver el menú de la semana y el daily communication (si hay algo informado para su hijo, si no, que no aparezca)"). Programado el mismo día; pasa a Decidido cuando Irene lo diga.

Para quien solo es padre, el centro del Home es:
- **El día de cada hijo** ("Leo's day"): la misma línea de tiempo de Daily Routine, solo si hoy hay algo apuntado. Enlace "Open Daily Routine".
- **Menu this week**: el menú publicado de la educadora, como en Weekly Menu. Con dos educadoras, uno por educadora con su nombre.

Opciones de Claude: "daily communication" es el Daily Routine (no se crea un nombre nuevo en la app); el día del hijo va encima del menú porque es lo nuevo de hoy; un menú sin publicar no sale; sin nada de las dos cosas, una línea "Nothing from your educator yet. It will show here." (para que el centro no quede en blanco). To do y Coming up siguen a la derecha. Código: `components/home/parent-today.tsx`.

## El marco en el móvil (06/12/2026)

**Estado: Opción** (hecho por Claude, 06/12/2026, pendiente de que Irene lo apruebe). Problema: en un teléfono (375 px) el menú lateral ocupaba 240 px en todas las páginas y la página quedaba en una columna de una palabra por línea. Ningún boceto ni documento decía cómo debía verse en el móvil.

Cómo queda (solo por debajo de 768 px; en pantallas anchas no cambia nada):
- El menú lateral se esconde. Arriba a la izquierda sale un botón de menú (tres rayas); al tocarlo, el menú sale desde la izquierda por encima de la página. Se cierra al elegir una entrada, al tocar fuera o con Esc.
- La barra de comunicación (News, Chats, Help, Ideas) queda fija abajo de la pantalla, siempre visible, como en las apps de teléfono.
- La campana y la foto siguen arriba a la derecha; la página usa todo el ancho, con márgenes más pequeños.
- Hecho en `app/(app)/layout.tsx`, `components/app-shell/mobile-menu.tsx` y `components/app-shell/sidebar-nav.tsx`.
- Aviso: en desarrollo, el icono "N" de Next.js puede tapar el botón de menú si está arriba a la izquierda. Solo existe en desarrollo; se puede mover desde el propio icono.
