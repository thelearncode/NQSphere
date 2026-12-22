# base-procedimientos — Governance > Procedures

Creado: 09/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude o idea sin confirmar) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: `docs/mockups/nqsphere-procedures.html` (http://localhost:4317/nqsphere-procedures.html). **Programado el 09/12/2026** (abajo, "Lo programado"); falta ejecutar el SQL y verlo en la app.

## Decidido (Irene, 09/12/2026)
- Hace falta una herramienta como la de `riskcare` que escriba los procedimientos a partir del workflow y del código.
- Para que alguien nuevo lea los pasos y entienda lo que hace el servicio.
- Sale del código y del workflow, porque puede cambiar según el servicio, y tiene que estar siempre actualizada.
- Por ahora: el flujo de Growth, la gestión de policies (crear, añadir una nota, revisar…) y la gestión de decisiones.
- **El menú se llama Procedures**: ECRU (el regulador) los pide con ese nombre, y llamarlos de otra forma complica sus comprobaciones de cumplimiento.
- **Escribe a mano quien tenga la cadena de autorización** (no un rol fijo).
- **En cada procedimiento se elige qué roles pueden verlo.**
- **El admin tiene que poder cambiar lo que propone la app**, porque eso es solo una parte del procedimiento.
- **Las policies no entran en Procedures** (después de verlo propuesto: "lo de las policies no me gusta. lo vamos a quitar"). Su motivo: si una policy tiene mal escrito el procedimiento, saldría igual de mal aquí.
- **Programarlo para verlo en Koolanga y decidir después.** Lo que más le interesa son los procedimientos de la app, como Growth, y los que creen ellos.

### Cómo se aplica (Opción de Claude)
- Una cadena nueva, `GOVERNANCE.PROCEDURES.MANAGE`: escribir a mano, cambiar palabras, publicar y elegir quién lo ve. De partida, Service Admin y coordinadora; se cambia en Roles and Authorizations. `GOVERNANCE.PROCEDURES` solo abre el menú y lee.
- Quien tiene la cadena de gestión ve todos. Los demás, solo los publicados en los que su rol está marcado.
- Los de la app salen con los roles que usan ese menú ya marcados. Cambiar quién lo ve no crea versión nueva.

## Cómo estaba en `riskcare` (leído en el código el 09/12/2026, sin ejecutarlo)
- El texto de cada paso estaba **escrito a mano en el código** (un catálogo junto al flujo). Un generador lo juntaba con el flujo del servicio (pasos apagados, nombres, turnos). Solo los avisos se tomaban solos de su catálogo.
- El resultado se **guardaba** en Governance > Procedures con código PRC, versiones, un botón Generate / Update y un diagrama.
- Solo se generaban Growth, los planes médicos y las visitas. Lo demás se escribía a mano.

## Versiones y aviso al admin (Opción; Irene, 09/12/2026: "creo que quiero…", a confirmar con el boceto)
- Lo que dijo Irene: dar al servicio una versión antes de que empiecen; si algo cambia, avisar al admin, que ve el cambio y decide si lo aplica.
- Sustituye a la primera propuesta de Claude (calcular la página al abrirla, sin guardar nada).

### Lo que dijo Irene sobre la revisión (09/12/2026)
- El admin debe revisarlo y poder cambiarlo; y si hay algo mal, la contactaría.

### Cómo lo propone Claude (Opción)
1. **Irene** (Platform > Services > el servicio > Procedures): elige qué procedimientos recibe y se los envía al Service Admin.
2. El **Service Admin** los completa y publica la **versión 1**. Hasta entonces el equipo no los ve. Después puede editar cuando quiera y publicar otra versión.
3. El equipo lee siempre la **versión publicada**.
4. La app compara lo que escribiría hoy con lo que escribió al publicar. Si difiere: **"Change waiting"** en la lista y una tarea en el To do del Service Admin.
5. En cada paso que cambia, ve qué cambió en la app. Si había puesto sus palabras, elige **Keep my words**, **Use the new text** o **Edit my words**. Después **Publish version N** o **Not yet**.
6. Se guardan todas las versiones: quién, cuándo y qué pasos cambiaron. Se leen e imprimen.

- **Puede cambiar todo en cada paso** (nombre, quién, dónde, qué se hace, qué pasa después), **añadir sus pasos** donde quiera y **ocultar** un paso de la app que no use ("We do not do this"; se puede recuperar). Sustituye a la propuesta anterior de cambiar solo las palabras.
- Cambiar el "quién" cambia lo que se lee, no los permisos de la app. La pantalla lo dice.
- El admin ve en cada paso de dónde viene: NQSphere, cambiado o añadido.
- **"Something is wrong"** en cada paso abre un ticket de Helpdesk "Ask NQSphere" (ya existe, solo Service Admin) con el procedimiento y el paso puestos.
- Mientras no publica un cambio, el equipo ve en ese paso "This step has changed in the app".
- Si conserva sus palabras en un paso que cambió, se le avisa de que compruebe que siguen valiendo.
- Técnico: por cada paso se guardan el texto de la app y, si lo hay, el del servicio. El SQL, al construir.

### Procedimientos a mano (Opción; Irene, 09/12/2026: "puede crear procedimientos a mano de cualquier otra cosa que quieran")
- Botón **New procedure**. Misma forma (pasos con quién, dónde, qué se hace y qué pasa después), misma lista, misma página, versiones e imprimir. Aquí todo se puede escribir.
- La lista dice de dónde viene: NQSphere o el servicio.
- Como no se actualizan solos, llevan **fecha de revisión** con tarea en el To do, como las policies.

### El texto y cómo no se queda viejo
- Un fichero de guía por módulo, junto a su código (`lib/growth/guide.ts`, `lib/policies/guide.ts`, `lib/meetings/guide.ts`). Lo escribe Claude leyendo el código; Irene lo revisa en pantalla.
- Los números y límites se toman de las constantes del código, no se copian.
- Cada paso o tarea dice qué acciones del servidor explica. Una comprobación (`npm run check:guides`) falla si hay una acción nueva sin explicar o una explicada que ya no existe.
- Regla en `CLAUDE.md`: quien cambia un módulo cambia su guía en el mismo hilo.
- Límite: la comprobación no detecta que cambie una regla **dentro** de una acción que ya existía; eso depende de la regla anterior.

### Qué cambia hoy por servicio
- Growth: pasos encendidos, nombres, orden de los dos primeros, frecuencia del check-in y mensaje a las familias.
- Policies y Decisions: no tienen flujo configurable; sus tareas son iguales en todos los servicios (cambian las secciones de las policies y los tipos de reunión).
- Quién: los paquetes de los roles son **comunes a todos los servicios**; solo hay excepciones por persona. La página diría roles, no nombres.

## Cuántos procedimientos se pueden escribir hoy (Claude, 09/12/2026)
Mirando qué pantallas existen en el código; no se han abierto en la app.
- **Diez, con proceso de verdad:** Growth Plan, Policies, Meetings and Decisions, Joining the team, Team documents, Children and parents, Digital Devices, Other Adults, Noticeboard, Courses and training.
- Fichas sueltas, que no merecen uno propio: Animals, Transport, My Home, Calendar, Helpdesk.
- **Todavía no:** Child Learning, Care, Safety, Knowledge Base, Quality y Reconciliation no tienen pantallas.
- **Opción:** empezar por los tres que pidió Irene.

## Lo que pide la norma (Claude, 09/12/2026)
- Los reg. 168 (todos los servicios) y 169 (añadidos de FDC) de las National Regulations exigen **policies y procedures** sobre temas concretos: salud y seguridad, incidentes y enfermedad, entrega y recogida, excursiones, transporte, emergencias, residencias de FDC, registro y supervisión de educadoras… Fuente: guías de ACECQA, p. ej. https://www.acecqa.gov.au/sites/default/files/2026-01/Governance%20and%20management.pdf. **No se ha leído el texto completo ni la versión de WA.**
- Los diez procedimientos de la app explican cómo se usa NQSphere; **no cubren esa lista**.

## Las policies dentro de Procedures: descartado (Irene, 09/12/2026)
- Se propuso y se programó una pestaña con la sección "Procedures" de cada policy, y poder incluirla dentro de un procedimiento. **Quitado el mismo día.**
- Los procedimientos escritos en las policies se leen en Policies. El procedimiento "Policies" de la app (cómo leer, anotar, publicar y revisar) **sí se queda**.

### Qué hay en las policies de Koolanga (consulta ejecutada por Irene, 09/12/2026)
- 55 policies: **48 tienen sección "Procedures" y 7 no**.
- Sin ella: 4.0 Children's health and safety, 7.1 Excursions, 8.1 Child care subsidy and additional child care subsidy, 8.2 Enrolments, verifying session reports and timesheets, absences and ceasing care, 9.0 Media interactions, 10.2 Privacy y 13.0 Registration of FDC educators.
- **Revisar:** 7.1 Excursions y 13.0 Registration of FDC educators son temas que exige la norma. El texto puede estar bajo otro título o haberse leído mal al cargar el Word. No se ha mirado su contenido.
- Erratas en títulos: "enviroment" (4.5), "administraion" (5.4) y "mangement" (10.0).

## Lo programado (Claude, 09/12/2026) — todo Opción hasta que Irene lo vea
- **Pantallas:** `/governance/procedures` (una lista), la página de lectura, el editor y "New procedure". Tres procedimientos de la app: Growth Plan, Policies, Meetings and Decisions.
- **Código:** guías en `lib/growth/guide.ts`, `lib/policies/guide.ts`, `lib/meetings/guide.ts` (se apuntan en `lib/procedures/guides.ts`); lo común en `lib/procedures/` y `components/procedures/`.
- **Tablas:** `procedures` y `procedure_versions`; se escribe solo con funciones de la base. El SQL se dio en el chat.
- **Cambios respecto a lo propuesto arriba:**
  - No hay pantalla de Irene para "enviar" al Service Admin: los de la app salen solos como "To review" a quien gestiona, y el equipo no los ve hasta que se publican.
  - No hay pantalla aparte para revisar un cambio: se decide en el mismo editor, paso a paso.
  - Sin la comprobación `npm run check:guides` ni la regla en `CLAUDE.md`.
- **Texto de Growth corregido** (Irene, 09/12/2026: "en check ins no indicas que se puede repetir"): ahora dice que los check-ins se repiten durante todo el plan, que se pueden añadir objetivos en cualquier momento, que a los padres se les puede volver a preguntar y que al cerrar empieza el siguiente plan.
- **"Policies" pasa a "Policies review"** (Irene, 10/12/2026: "una cosa es leer una policy, otra es hacer un review… céntrate en los cambios"; después: "quiero el procedimiento escrito total, no solo lo que tú haces, sino el porqué… es el procedimiento global"). Sin el paso de leer. Cinco pasos, cada uno con su porqué y sus "si…": (1) hace falta un cambio: ¿puede esperar? (nota o cambio ya); (2) escribir el cambio (borrador, AI review, notas que responde, corchetes, descartar); (3) publicar (Amendments, en vigor desde, próxima revisión, si el equipo confirma la lectura, si se avisa a las familias y los 14 días); (4) comprobar quién lo ha leído; (5) el ciclo de revisión (una a una: "Reviewed, no changes", cambiar y publicar, "Dismiss", "Archive"). De partida lo ven Service Admin y coordinadora. **Opción**: el porqué legal está escrito en general (sin citar artículos); Irene lo revisa.
- **Cada paso tiene "Why"** (Irene, 10/12/2026): se ve en pantalla, se imprime y se puede cambiar en el editor (opcional en los pasos propios).
- **Un paso que la app ya no tiene se quita solo** si el servicio no lo había cambiado; solo pregunta ("Remove it" / "Keep it as ours") por los que el servicio reescribió (Irene, 10/12/2026: "no me borras los otros").
- **Lista como Policies** (Irene, 10/12/2026): los botones encima del marco y **Active / Archived** dentro.
- **Imprimir como riskcare** (Irene, 10/12/2026, "has visto cómo estaba riskcare"): cada hoja repite "servicio · procedimiento · versión"; arriba, versión, publicado (fecha y quién), quién lo ve y próxima revisión (solo los escritos a mano); un paso nunca se corta. **Diagrama y "Print / Download all"** (Irene, 10/12/2026: "Sí, los dos"):
  - El **diagrama** sale en su propia hoja, entre los datos y los pasos (solo si hay más de un paso). Lo dibuja la app a partir de los pasos: Start, una caja por paso con quién lo hace, y End. Un paso con líneas que empiezan por "If" es una decisión (en ámbar) y cada "If…" sale a la derecha hasta el primer punto. **Diferencia con riskcare**: allí cada salida tenía flecha hasta su paso, porque los pasos guardaban a dónde iba cada salida; aquí los pasos son texto, así que el diagrama no dibuja saltos.
  - **Flujo escrito en la guía** (Irene, 10/12/2026: "la review cycle es otro start… para cada policy un bucle… el punto 4… si lo tienen que leer, entonces sí"; eligió esto frente a campos de "va al paso N" en el editor). Un procedimiento de la app puede traer su flujo: varios inicios, preguntas (rombo ámbar), un "sí" que acaba, que vuelve a unirse o que vuelve atrás (bucle). Se dibuja con el flujo solo mientras los pasos sean los de la app y en su orden; si el servicio oculta, añade o mueve pasos, vuelve al diagrama de un paso tras otro. Los propios del servicio, siempre el simple. **Policies review** tiene dos inicios: "Somebody sees that a policy should change" (1 → ¿puede esperar? sí: nota y fin; no: 2 → 3 → ¿el equipo lo tiene que leer? no: fin; sí: 4) y "Policies are due for review" (5 → ¿necesita cambio? sí: pasos 2 y 3, y 4 si hay que leerla; no: "Reviewed, no changes" → ¿más policies? sí: vuelve a 5; no: fin). Títulos cambiados: 1 "Decide if the change can wait", 4 "If the team must read it: check that they have", 5 "Review each policy that is due".
  - **El diagrama también en pantalla** (Irene, 10/12/2026: "también en la pantalla, no solo en la impresión"), sin botón: en una pantalla ancha, a la derecha de los pasos (columna de 44rem, casi a su tamaño real); en una más estrecha, debajo. Así la página aprovecha el ancho (Irene, 10/12/2026: "no aprovecha el espacio de la pantalla").
  - **Print / Download all**, encima de la lista y para todos: portada con el servicio y la fecha, índice y cada procedimiento publicado y no archivado que la persona puede ver, desde hoja nueva y con su diagrama.
- Los procedimientos de la app toman siempre el nombre del código: el servicio cambia los pasos, no el nombre.
- **Cambios en piezas comunes:** la ventana de ticket de Helpdesk admite venir con tipo y asunto puestos.
- **Probado:** tipos y lint; en pantalla, con datos de prueba, la lista y el editor (elegir en un paso cambiado, quitar uno que ya no existe, añadir uno propio). **Sin probar:** el SQL, guardar y publicar, lo que ve cada rol, el To do, imprimir y el ticket.

## Quién publica los procedimientos de la app (Decidido; Irene, 13/12/2026)
- "La creación automática no puede dejarse al usuario porque no lo haces bien sin supervisión. Yo debería crearlo y publicarlo y el usuario del servicio puede cambiar pasos o crear nuevos procedimientos."
- **Los borradores de Irene son solo suyos**: "mis drafts son míos, hasta que no publico el servicio no lo ve. Una vez lo haga será raro que lo toque, pero mis versiones son mías".
- **Uno por servicio, no uno común**: "cada uno tiene su procedimiento, por eso nos costó tanto, porque se tiene que personalizar".
- Sustituye a "los de la app salen solos como To review a quien gestiona" (abajo en "Lo programado", "Cambios respecto a lo propuesto") y a la tarea "The app changed" en el To do del servicio.

### Cómo se ha programado (Claude, 13/12/2026) — Opción hasta que Irene lo vea
- **Platform > Services > el servicio > Procedures.** Las mismas pantallas que usa el servicio (`components/procedures/*-screen.tsx`, `lib/procedures/scope.ts`). Permiso: `PLATFORM.SERVICES.MANAGE`. Irene escribe y publica los de la app; los propios del servicio solo los lee. Imprime uno o todos.
- El servicio **no ve** un procedimiento de la app hasta que Irene lo publica. Después, quien gestiona lo cambia, oculta o añade pasos, y crea los suyos.
- **Los cambios de la app esperan a Irene** ("Change waiting" en su lista); el servicio ya no recibe aviso ni tarea. Irene no tiene tarea en su To do: **Pendiente** decidir si la quiere.
- Cada paso guarda lo que publicó NQSphere (`nq`), para que el servicio vea "From NQSphere" o "Changed by you", e Irene "Changed by the service" / "Added by the service". Al publicar Irene una versión nueva se conservan los cambios del servicio.
- **Un borrador por lado**: el de Irene solo lo lee ella y el del servicio solo quien lo gestiona. Lo que Irene elige en "Who can see it" dentro del editor también espera a que publique. Si el otro lado publica después de guardar un borrador, el editor lo avisa.
- Las versiones publicadas no se cambian; las de Irene salen como "by NQSphere" (en Versions y en el impreso), sin su nombre.
- La base de datos lo comprueba: un usuario del servicio no puede guardar ni publicar un procedimiento de la app sin versión de NQSphere. SQL dado en el chat.
- **Probado:** tipos y lint; las etiquetas de los pasos con datos inventados. **Sin probar:** el SQL y las pantallas nuevas con sesión.

## Diagrama de Growth Plan (Irene, 13/12/2026: "añádeme el diagrama a growth plan") — el dibujo es Opción hasta que lo vea
- Inicio "A new plan starts": autoevaluación y metas (en el orden del servicio) → acuerdo → ¿lo acepta la coordinadora? (no: vuelve a las metas) → check-ins → ¿han cambiado las metas? (sí: se envía y se firma otra vez) → ¿toca cerrar? (no: otro check-in) → cierre → empezar el siguiente plan con las metas sin terminar.
- Inicio aparte, si el servicio lo tiene activo: la opinión de las familias, cuando la coordinadora quiera.
- Sigue los pasos activos, nombres y orden de cada servicio. Añadida una línea "If…" al texto del acuerdo para que texto y diagrama digan lo mismo.
- El diagrama sale también en el **editor** (Irene, 13/12/2026: "no lo veo en mi pantalla"): un procedimiento sin publicar se abre editando. Se redibuja con lo que se va escribiendo.

## Regla para todos los procedimientos de la app (Decidido; Irene, 13/12/2026)
- "A partir de ahora hazlo todo igual. No puede ser que un procedimiento tenga el gráfico y otro no. Y el why."
- Todo procedimiento de la app lleva **"Why" en cada paso** y **su flujo** (inicios, preguntas, bucles), además de las líneas "If…". Lo exigen los tipos (`lib/procedures/types.ts`): sin ellos la app no compila.
- Todos enseñan gráfico, también los escritos por un servicio (una caja por paso). Los pasos que añade un servicio a uno de la app se dibujan dentro del flujo, detrás del paso al que siguen. Si **oculta o mueve** pasos de la app, pasa al gráfico simple (Opción de Claude: las preguntas dejarían de ser ciertas).
- En los textos no se citan pasos por número: cambian si el servicio añade uno.
- **Hecho (13/12/2026), textos Opción hasta que Irene los lea:** "Why" de Growth Plan; "Why", "If…" y flujo de Meetings and Decisions (tres inicios). Las normas citadas en Growth (NQS 7.2.3 y área 6) hay que comprobarlas.

## Procedimiento de Medication (16/12/2026)
- **Decidido** (Irene, 16/12/2026): lo puede iniciar el padre (si tiene autorización) o la educadora; sin firma no se puede dar una dosis; sin registrar la recepción de la medicina no se puede dar una dosis. Se publica desde Platform si Irene lo aprueba.
- **Opción de Claude, a revisar por Irene antes de publicar** (`lib/medication/guide.ts`, registrado en `lib/procedures/guides.ts`): cinco pasos (escribir el formulario, firma del padre, recibir la medicina, dar y registrar la dosis, cambiar o terminar), con Why y líneas "If…". Ve el procedimiento el personal (Service Admin, Coordinator, Educator, Assistant); los padres no.
- **Gráfico en cuatro árboles** (Irene, 16/12/2026: "recibir la medicina junto a la creación del formulario, y en un árbol aparte la administración, ya sea por emergencia o planificado"): (1) la educadora escribe el formulario, pide la firma y recibe la medicina; (2) un padre con autorización lo escribe y firma; (3) **dar una dosis, planificada o de emergencia**: ¿firmado? (con la excepción "Verbal authorisation" si el servicio la permite) → ¿medicina recibida y en fecha? → dosis → email a los padres → otra dosis; (4) el tratamiento cambia o termina.
- **Excepción que ya existe en el código (Irene, 16/12/2026):** con "Verbal authorisation" (solo si el servicio la acepta en "Medication settings") se puede dar en una emergencia sin firma; la firma sigue pendiente y la medicina sigue teniendo que estar recibida. Sale en el árbol de la dosis y en el texto del paso 4. Irene decide si se quita.
- Sin citar números de regulación en el texto: lo contrastado con la ley (reg. 92 a 95) sigue pendiente de comprobar con el texto nacional (ver base-medication.md).

## Procedimientos de Care que faltaban (18/12/2026)
- **Decidido** (Irene, 18/12/2026: "sí, empieza", tras ver que Support Plans, Daily Routine y Weekly Menu no tenían procedimiento): todo menú de Care tiene su procedimiento con "Why", líneas "If…" y gráfico.
- **Opción de Claude, a revisar por Irene antes de publicar**: `lib/care-plans/support-guide.ts` (Support Plan: empezar, rellenar, firmar, usarlo cada día, mantenerlo al día; dos árboles), `lib/daily-routine/guide.ts` (Daily Routine: quién está hoy, anotar, sueño, corregir, la familia lo lee, la coordinadora mira los días; cuatro árboles) y `lib/weekly-menu/guide.ts` (Weekly Menu: planificar, publicar, cambiar durante la semana, leer; tres árboles). Registrados en `lib/procedures/guides.ts`.
- Escritos a partir de los documentos `base-individual-support.md`, `base-daily-routine.md` y `base-weekly-menu.md` y del código. La parte de Daily Routine y Weekly Menu que su documento llama Opción (Opciones de Claude del 16/12/2026) sigue siendo Opción; el procedimiento la cuenta tal como está construida.
- **Tarjeta "Procedures" de Platform > Services > el servicio** (Irene, 18/12/2026: "igual que con policies, necesito saber que ya hay algo construido"): ahora enseña un resumen, como la de Policies: cuántos procedimientos hay, cuántos publicados, cuántos por publicar, cuántos con un cambio esperando y el día de la última publicación (`readProcedureSummary`, `lib/procedures/overview.ts`). Si NQSphere aún no puede leerlos (falta el SQL), solo sale el enlace.

## Procedures por áreas y ficha con índice (21/12/2026)
**Estado: Decidido (Irene, 21/12/2026: "Sí, prográmala")**; programado el mismo día, con las áreas de la app. Irene (21/12/2026) enseñó otra plataforma de procedimientos (pestañas por área, tarjetas con etiquetas, ficha con índice a la izquierda y acciones a la derecha): "esta manera de presentarlos es mejor… quizás por áreas… no quiero decir que usemos el mismo diseño, pero piensa en algo". Programado en `components/procedures/` (`area-tabs.tsx`, `procedure-list.tsx`, `procedure-page.tsx`, `view-screen.tsx`, `list-screen.tsx`) y `print-procedure.tsx` + `proceduresToPrint(serviceId, area)` para imprimir un área. Detalles al programarlo: la pestaña va en la dirección (`?area=Care`); en una pestaña de un área se quita la columna Area; la columna "Next review" solo aparece si alguna fila tiene fecha (los procedimientos de la app no la tienen: la fecha es del servicio); el editor sigue como estaba (con el diagrama en su columna).
Boceto: `docs/mockups/nqsphere-procedures-areas.html` (http://localhost:4317/nqsphere-procedures-areas.html; `#list`, `#educator`, `#view`). El boceto de 10/12 (`nqsphere-procedures.html`) queda como estaba.
- **Lista por áreas, con la lista común.** Pestañas arriba: All, People, Governance, Care, cada una con su número y, si lo hay, "N change waiting". La pestaña es el filtro de la columna Area (va en la dirección de la página). Debajo, una banda con el nombre del área, una frase y el resumen ("7 procedures · 6 published · last published…"). La lista sigue siendo `data-list.tsx` (ordenar, filtrar y buscar en cada columna): **la regla de listas no cambia**. Cada procedimiento enseña su frase de propósito debajo del nombre. Botón **Print / Download this area**, además de "all".
- **La misma pantalla para todos.** Quien gestiona ve Version, Updated, Next review, Who can see it y State; la educadora solo Procedure, Updated y Next review. Platform (Services > el servicio) ve esta pantalla con "To publish" y "Comes from".
- **Ficha con índice.** A la izquierda "On this page" (Purpose, Diagram, cada paso), en el centro el texto con **el diagrama dentro, del ancho del texto** (hoy está en una columna aparte a la derecha), a la derecha "About this procedure" (versión, publicada, próxima revisión, de dónde viene, quién lo ve), "Waiting for you" (cambios del app) y "Actions". En pantalla estrecha el índice sube y la columna derecha baja.
- **No se propone**: colores distintos por área (se mantiene un solo acento), notas de revisión por sección, traducir ni compartir.
- **Pendiente de que Irene decida**: (1) si las "áreas" son las de la app (People, Governance, Care) o las Quality Areas (QA1 a QA7) de la normativa: el boceto usa las de la app; las QA serían una etiqueta más, y la tendría que confirmar ella procedimiento a procedimiento; (2) si le vale esta propuesta antes de programarla.

## Fuera de la primera versión (Opción)
- Diagrama y botón para generar con IA dentro de la app.
- IA que lea el código en cada servicio: descartada (coste, puede inventar y el texto cambiaría solo).

## Pendiente (Irene)
1. Ejecutar el SQL de Procedures en Supabase, verlo en Koolanga y decidir.
2. Decidir si la regla "quien cambia un módulo cambia su guía en el mismo hilo" va a `CLAUDE.md`. Sin ella, los textos se quedan viejos.
3. Mirar en Policies las siete sin sección "Procedures", sobre todo 7.1 y 13.0, y corregir las erratas de los títulos.
