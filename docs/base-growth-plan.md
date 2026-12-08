# base-growth-plan — Growth Plan (People): autoevaluación, plan de mejora con la coordinadora y seguimiento

Creado: 06/12/2026, hilo "People – Growth Plan". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga. Boceto: `docs/mockups/nqsphere-growth-plan.html` (http://localhost:4317/nqsphere-growth-plan.html; abajo a la derecha, selector de vistas: Educator, Coordinator, Feedback round, Family y Forms; también `#educator`, `#coordinator`, `#round`, `#family` y `#setup`).

## Decidido (Irene, 06/12/2026, en el chat)
- Un sistema para que las educadoras **se autoevalúen**, **creen un plan de mejora con la coordinadora** y se haga **seguimiento**. Se **enlaza con los cursos** que haya en la plataforma.
- Los formularios se crean **como los otros** (motor de formularios): cada servicio puede querer pedir una información u otra.
- "Me gustaba bastante lo que teníamos antes en funcionamiento": se mira el diseño gráfico y si, a nivel de ingeniería, se debe plantear de otra forma.
- **El flujo es configurable** (no un ciclo fijo). Su razonamiento: si no se hace configurable y un servicio nuevo quiere otro flujo, es más costoso hacerlo después que hacerlo configurable ahora.
- **El acuerdo lleva firma dibujada** (las dos partes), no un simple "Agree".
- **La coordinadora decide qué ve la educadora** de la opinión de las familias.
- **La opinión de las familias es una sección del Growth Plan.** Por ahora, Helen la envía a los padres **por email con un formulario**, y lo que responden **entra en la plataforma** (en esa sección).
- **Capa 1 del flujo aceptada** (Irene, 06/12/2026: "el 1 sí"): los pasos son datos editables en Processes; turnos, "en orden / libres" y pasos extra quedan para cuando un servicio los pida (ver apartado 3).
- **Helen decide a quién se envía** la opinión: le salen **todos los padres de esa educadora** y elige a cuáles.
- **El nombre del padre**: el mensaje a los padres pide permiso para pasar la información a la educadora, y **por cada respuesta Helen configura si la educadora ve el nombre del padre o no**.
- **Plantilla del mensaje a los padres**: se ofrece una ya hecha al servicio, **configurable**, y la coordinadora puede **guardar su propio mensaje**.
- **El plan no tiene periodo fijo**: empieza cuando se empieza y se cierra cuando lo cierran (8 meses, 10, los que sean). "Eso no lo tenemos que controlar."

## Lo que pide Helen, coordinadora (vía Irene, 06/12/2026)
- La **autoevaluación de la educadora** en la plataforma, **visible para las dos**, y que **las dos puedan añadir** durante el plan. Hoy Helen copia y pega mucho "para poco resultado".
- Que **las familias aporten su opinión sin un email individual** a cada una, y sin que Helen tenga que recoger esa opinión y pasársela a la educadora.
- Lo ve "no productivo, pero importante" para la formación y el desarrollo posteriores.

## Cómo estaba en `riskcare` (leído por Claude, 06/12/2026)
- Un **ciclo por año natural** por educadora: autoevaluación → metas (goals) → acciones de desarrollo → firma de las dos → check-ins → revisión anual (las dos valoran las 7 áreas de calidad NQS: Improving / Satisfactory / Outstanding) → firma de las dos y cierre. Las metas sin cumplir pasan al año siguiente.
- Además: evidencias (formación, reflexiones), horas, enlace de una acción con un curso de la plataforma (se marca hecha al completarlo), historial de cambios, firmas con imagen, cadena de varios niveles.
- Tamaño: unas 10.700 líneas de código y 21 migraciones SQL. Gran parte es la **configuración de flujo** de `base-procesos.md` (editor, turnos, modo "en orden / libres", pasos con formulario que añade el Master).
- Lo bueno que se queda: el ciclo, la fila de cajas de pasos, la hoja tipo PDF (decidida el 03/12/2026), las 7 áreas, los check-ins, el arrastre de metas, las firmas dibujadas y el enlace con cursos.

## Propuesta de Claude (06/12/2026, ajustada con las respuestas de Irene)

**Estado: Opción**, salvo lo que está arriba como Decidido.

### 1. Un solo documento vivo
- En vez de una pantalla por paso, **una sola página con forma de hoja** (la de Medication y Medical Condition) (el índice a la izquierda se quitó el 07/12/2026, ver abajo) y seis secciones: 1 Self-assessment, 2 Goals and actions, 3 Agreement, 4 Check-ins, 5 Family feedback, 6 Closing review. Arriba, la **fila de cajas de pasos** de siempre como progreso.
- Es la **misma página para la educadora y para la coordinadora** (regla: no repetir pantallas por rol). Cambia lo que cada una puede escribir.
- **"Visible para las dos y las dos añaden"**: cada meta tiene un **hilo de notas** con autor y fecha, con adjuntos que cuentan como **evidencia**. La coordinadora puede **sugerir un curso o una acción**, que la educadora acepta o rechaza con un clic. Las notas nuevas salen resaltadas y llegan a To do.
- Print / Download PDF del plan completo, como el resto de hojas.

### 2. Qué va en el motor de formularios y qué no
- **Con el motor** (diseño por servicio, base del Master, Duplicate, Publish): **Self-assessment**, **Family feedback** y **Closing review**. Son preguntas y respuestas.
- **Fuera del motor, con tablas propias**: **metas**, **acciones**, **notas** (con evidencias) y **check-ins**. Son filas que se repiten, con estado, fechas, enlace a cursos y arrastre al plan siguiente; el motor no las cubre (los grupos que se repiten están "fuera de la primera versión" en `base-formularios.md`).
- **Qué añade el motor** (pequeño): tipo de pregunta **Rating** (Improving / Satisfactory / Outstanding), etiqueta opcional de **área de calidad (QA1–QA7)**, "**ofrecer una meta si la respuesta es Improving**" y, en las preguntas de texto, el ajuste "**In my plan**" (la educadora lleva esa respuesta al plan como meta en borrador; ver apartado 9). Así el sistema ofrece las áreas Improving y las respuestas marcadas, y la educadora decide.
- Datos: un **plan** por educadora y periodo (sin año: tiene fecha de inicio y fecha de cierre); las respuestas de autoevaluación y de cierre van en columnas `answers` del plan. Cada plan **guarda una copia del formulario con el que se hizo**, para que cambiar el formulario después no toque un plan ya empezado.

### 3. Flujo configurable, por capas
- Irene lo ha decidido y tiene razón en lo que importa: el coste de **añadir flexibilidad después** es mayor que el de **diseñarla desde el principio**. Lo vimos en `riskcare`: los planes médicos tenían los pasos escritos en unos 10 ficheros y enseñarles pasos dinámicos era "un cambio aparte y de más riesgo" (`base-procesos.md`).
- Lo que cuesta de verdad no es que los pasos sean datos, sino la **maquinaria de encima** (turnos entre personas, modo "en orden", pasos con formulario que añade el Master). Por eso **Opción de Claude, por capas**:
  - **Capa 1, desde el principio**: los pasos son **datos** (lista con orden, activo y nombre), no código; una pantalla **Services > servicio > Processes > Growth Plan > Edit flow** para cambiarlos, y un procedimiento de Governance generado del flujo, como ya se decidió. Se pueden apagar la autoevaluación y la opinión de familias; no se apagan metas, acuerdo, check-ins ni cierre (de ellos depende el ciclo del plan). El servicio fija cada cuánto toca un check-in. Boceto: vista `#setup`.
  - **Capa 2, solo cuando un servicio la pida**: turnos entre varias personas, modo "en orden / libres" y pasos extra con formulario. Como los pasos ya serán datos, añadirla después no obliga a rehacer el plan.
- Así se evita lo que más preocupa a Irene (que un servicio nuevo obligue a programar otro flujo) sin construir ahora lo que ningún servicio ha pedido.
- **Decidido** (Irene, 06/12/2026): la capa 1 vale para empezar. **Construido** el 06/12/2026 (ver "Construido", tercera entrega).

### 4. Acuerdo con firma dibujada
- **Decidido**: firma dibujada de las dos partes. La educadora firma al enviar el plan y la coordinadora al aceptarlo; cada una con la caja de firma bajo "I have read the whole plan above and I agree to it", como en Medical Condition y Medication.
- **Hay que construirla**: en NQSphere todavía no existe ninguna pieza de firma (`base-the-team.md`: "la firma, cuando el primer módulo firme algo"). Growth sería el primero; se hace como **pieza común** (caja de firma, imagen guardada con quién y cuándo, firma retirada con motivo y conservada) para que Medical Condition, Medication y los demás la reutilicen.
- **Opción**: la petición pasa por **Approvals** (un nivel: cualquier coordinadora de la educadora decide) y la decisión de aceptar lleva la firma dibujada. Después se pueden seguir añadiendo notas, evidencias y progreso; cambiar o quitar una meta pide aceptar de nuevo, con firma.
- **Check-ins**: cada check-in es una **cita de Calendar** con la coordinadora; después las dos escriben las notas en el plan (progreso y acuerdos). El servicio fija cada cuánto toca; To do avisa si se pasa.
- **Cierre (paso 6)**: lo abre la coordinadora cuando decide cerrar el plan. La educadora vuelve a valorar las 7 áreas (se ve **inicio y final lado a lado**), la coordinadora escribe su revisión, las dos firman, y las metas sin terminar pueden pasar al plan siguiente. Sin fecha fija: el plan dura lo que dure.

### 5. Opinión de las familias
- **Sección 5 del plan** ("Family feedback"). Helen lo ve todo; la educadora ve solo lo que Helen le comparta.
- **A quién se envía (Decidido)**: Helen elige la **educadora** y le salen **todos los padres de los niños de esa educadora**; ella decide a cuáles. Boceto: vista `#round`.
  - Opción de Claude en los detalles: un padre **sin email** sale apagado ("no email", Helen se lo pide en persona); cada padre marcado recibe **su propio enlace**, que se contesta una vez. Si Helen marca a los dos padres de un niño, pueden contestar los dos.
- **Dónde lo envía Helen** (Opción): desde la lista **Growth Plans**, botón **Family feedback round**, y también desde la sección 5 del plan de una educadora. Ve cuántos han contestado de cada educadora y puede recordar a los que faltan.
- **Cómo llega a los padres, por ahora (Decidido: email con formulario; detalle Opción de Claude)**: la app manda **un email por padre** con un **enlace propio** a una página de formulario, **sin login**. Helen pulsa **un botón**; nadie escribe a nadie uno a uno. El enlace es de un solo padre y una sola educadora, sirve una vez y **deja de funcionar al cerrar la ronda**. Las respuestas **entran en la sección 5**, en una tabla aparte (la educadora nunca las lee directamente). No depende del portal del padre; cuando exista, el mismo formulario saldrá también en su To do.
- **Plantilla del mensaje (Decidido)**: el servicio recibe una plantilla ya hecha, configurable, y la coordinadora puede guardar su propio mensaje.
  - **Opción de Claude**: **tres niveles**, como el resto del sistema: el mensaje base de NQSphere (Irene), el mensaje del servicio (el Service Admin lo adapta) y **"My message"** de cada coordinadora (botón **Save as my message**). Al enviar, Helen elige cuál usar y puede cambiarlo antes de enviar. Se pueden usar `{educator}`, `{coordinator}` y `{closing date}`. **El enlace y la frase de que las respuestas pueden pasar a la educadora van siempre** y no se pueden quitar. Boceto: vista `#setup`, "Message templates".
- **Nombres (Decidido)**: el mensaje pide permiso para pasar la información a la educadora y, **en cada respuesta, Helen configura si la educadora ve el nombre del padre o no**.
  - **Decidido** (Irene, 06/12/2026: "Sí, añadirla"): en el formulario, una casilla **"Sarah may also see my name"**; **Helen solo puede mostrar el nombre si el padre la marcó**. Así lo que se promete al padre es verdad y queda constancia de su permiso.
- **Qué ve la educadora (Decidido: lo decide Helen)**: ~~cuando la ronda se cierra, Helen elige las medias, cada comentario, el nombre y un resumen suyo, y pulsa Share with the educator.~~ **Cambiado por Irene el 07/12/2026**: ver "Respuestas de los padres: compartir una a una". Lo que sigue en pie: la educadora no ve nada que Helen no haya marcado, y el nombre solo si el padre lo permitió y Helen lo activa.
- **Técnico** (cuando se construya): una página pública (`/feedback/<código>`) fuera del login, que hay que permitir en `proxy.ts`; el código es largo, aleatorio, guardado cifrado, de un solo uso y con caducidad; el envío usa Resend, que ya está. La página no enseña el nombre del niño, solo el de la educadora. Si el padre no marca la casilla del nombre, la base de datos no entrega el nombre a la educadora aunque Helen lo pida.
- Pendiente: cuántas preguntas y qué textos lleva el formulario de partida, y los textos del mensaje base.

### 6. Enlace con cursos
- Una acción puede ser un **curso de la plataforma**: se elige de la lista, sale con su progreso y **se marca hecha sola al completarlo**; el certificado entra como evidencia de la meta.
- La **coordinadora puede sugerir un curso** y la educadora lo añade con un clic ("Suggested by Helen" en el boceto).
- **Opción** (más adelante): cursos etiquetados con área de calidad, para ofrecer los que encajan con un área "Improving", y un botón "Add to my plan" desde la ficha del curso.
- **Construido** (08/12/2026, hilo "People – Courses"; Opción de Claude a confirmar): al añadir o sugerir una acción se puede elegir un curso de los que tiene el servicio (propio o de NQSphere); la acción muestra el avance y el enlace al certificado, y la base de datos la marca hecha al completarlo. El certificado **no** se copia como evidencia de la meta: se abre desde la acción. Sin probar contra Supabase.

### 7. Dónde va y cómo se encaja con el resto
- Menú: **People > Growth Plan** (la educadora, el suyo) y **Growth Plans** (la coordinadora, el de sus educadoras); ya están en `lib/menu/definition.ts` (`PEOPLE.GROWTH_PLAN`, `PEOPLE.GROWTH_PLANS`). El módulo People se factura aparte.
- La coordinadora ve los planes de sus educadoras con la regla común (`works_with(..., true)`), y la lista de Growth Plans usa `data-list.tsx` (ordenar y filtrar por columna, buscar en todas).
- **To do**: una función de Growth con lo pendiente (autoevaluación sin empezar, plan por firmar, nota o curso sugerido, check-in tardío, ronda que cierra, resultados por compartir). No hay sistema de avisos aparte.
- **Reports**: el informe de la coordinadora (quién tiene plan, check-ins al día) sale de las mismas tablas.
- Tablas previstas (sin SQL todavía; el SQL va en el chat al construir): plan (educadora, fechas, estado, respuestas y copia del formulario), metas, acciones, notas (con ficheros), check-ins, ronda de feedback y respuestas de familias (con sus códigos). Unas siete, frente a 21 migraciones en `riskcare`.

### 8. Orden de construcción propuesto
1. **Plan, autoevaluación, metas, acciones, notas y acuerdo con firma dibujada** (pieza común de firma, Approvals, To do, la hoja y el tipo Rating del motor) y la capa 1 del flujo.
2. **Check-ins (con Calendar), cierre del plan y arrastre de metas.**
3. **Opinión de las familias por email** (ya no espera al portal del padre; necesita niños y padres con email, que existen).
4. **Enlace con cursos**, cuando exista Courses.

### 9. Formularios de partida (Opción de Claude, 06/12/2026)
**Estado: Opción**, para que Irene y Helen los cambien. Los textos de la app van en inglés. El contenido de `riskcare` estaba en la base de datos (`master_growth_forms`), no en el código. Irene pegó las preguntas de la autoevaluación el 06/12/2026 y ya están incorporadas. **Faltan** por comparar las del Closing review y las de Family feedback de `riskcare`, si Irene quiere pegarlas (los textos de esos dos son nuevos, escritos por Claude).
- **Self-assessment** (la educadora; 10 preguntas y las 7 áreas). **Las 9 primeras son las de `riskcare`, pegadas por Irene el 06/12/2026**; la décima es de Claude. Se redactan en segunda persona ("you"), como las de antes. Entre paréntesis, el cambio respecto a las antiguas:
  1. What achievements are you most proud of recently? (antes "…this year": el plan no tiene año fijo)
  2. What are your short and long term goals? (**In my plan**)
  3. What has been the most challenging aspect of your work recently? Why? (**In my plan**; antes "this year")
  4. Which parts of your work do you enjoy the most and the least? Why?
  5. Have you done anything beyond your regular responsibilities? (Yes / No y comentario opcional)
  6. What are your ideal working conditions for maximum productivity?
  7. What skills do you have that we could use more effectively?
  8. What professional training or activities have been helpful to you since your last review?
  9. Is there anything else you would like to comment on?
  10. What support do you need from your coordinator? (de Claude; en el boceto sale con el nombre de la coordinadora)
  - **Las 3 preguntas de Claude que se solapaban se quitan** ("What went well…", "What was hard…", "What would I like to learn…"): ya las cubren las 1, 3 y 2.
  - **"In my plan" (Opción)**: en `riskcare` había una columna "In my plan" para llevar una respuesta al plan. Se mantiene como **ajuste de la pregunta de texto** (el que diseña el formulario decide en cuáles sale) y convive con "ofrecer una meta si es Improving" de las áreas: la educadora pulsa **Add to my plan** en esa respuesta y se crea una **meta en borrador** con su texto. Propuesta de partida: en las preguntas 2 y 3. Boceto: sección 1 y vista `#setup`.
  11. Las 7 áreas de calidad NQS, cada una con **Rating** (Improving / Satisfactory / Outstanding), etiquetada QA1–QA7 y "ofrecer una meta si es Improving": 1 Educational program and practice, 2 Children's health and safety, 3 Physical environment, 4 Staffing arrangements, 5 Relationships with children, 6 Collaborative partnerships with families and communities, 7 Governance and leadership.
- **Closing review** (6 preguntas y las 7 áreas):
  - Parte de la educadora: What did I achieve in this plan? / What got in the way? / What do I want to take into my next plan?
  - Parte de la coordinadora: What strengths have I seen? / What should we keep working on? / Do I recommend a new plan? (Yes / No y comentario)
  - Las 7 áreas otra vez, con el mismo Rating, para ver inicio y final lado a lado.
- **Family feedback** (6 preguntas; la casilla del nombre es del sistema):
  - 4 afirmaciones con escala de 1 (Disagree) a 5 (Agree): I feel welcome and well informed / My child is happy and safe / The educator listens to my ideas / I know what my child is learning.
  - 2 comentarios: What does the educator do really well? / Is there anything that could be better?
  - Casilla del sistema (con candado, no se puede quitar): **"The educator may also see my name."** Si no se marca, Helen no puede mostrar el nombre.
- **Mensaje base a los padres** (el de NQSphere; el servicio y cada coordinadora lo cambian, apartado 5):
  - Asunto: `{coordinator} would like your feedback about {educator}`
  - Texto: `Hello, I am {coordinator} from {service}. I would like to know what you think about {educator}. It takes about 3 minutes and helps {educator} keep growing in their work. Your answers come to me first and I may share them with {educator}. You choose if {educator} can also see your name. Please answer by {closing date}. Thank you!` y debajo el botón con el enlace.
  - Sin "she / her" para las educadoras: el mensaje no da por hecho el género de nadie.

## Construido (06/12/2026, hilo Growth Plan; Irene: "Sí, empezar"; primera entrega del paso 1 del orden de construcción)
**Estado: construido en el código, sin probar en pantalla ni contra Supabase; falta el SQL (en el chat, pendiente de ejecutar). Comprobado solo con `npm run typecheck` y `npm run lint`.**
- **Motor de formularios** (`lib/forms/`): tipo nuevo **Rating** (Improving / Satisfactory / Outstanding; respuesta guardada como `improving`, `satisfactory`, `outstanding`), con área de calidad (`qa`: QA1 a QA7) y **"Offer a goal when the answer is Improving"**; en las preguntas de texto, el ajuste **"In my plan"** (`inPlan`). Están en el diseñador, la hoja y el papel. Un maestro puede guardar sus respuestas en otra columna que `answers` (`answersColumn`) y tener una **copia del formulario** con el que se hizo (`formColumn`); la fila ya existe antes de rellenarla (`existing`).
- **Formulario `growth_self`** ("Growth Plan · self-assessment", en Master Data > Forms y en Platform > Forms): las 10 preguntas del apartado 9 y las 7 áreas con Rating obligatorio. Las preguntas 2 y 3 llevan "In my plan". Todo Opción hasta que Irene y Helen lo revisen.
- **Tablas** (`growth_plans`, `growth_goals`, `growth_actions`, `growth_notes`): el plan guarda la autoevaluación (`self_assessment`) y la copia del formulario (`self_form`). Una educadora solo puede tener un plan abierto. Las notas no se editan ni se borran. Ve y cambia un plan quien ve y cambia los registros de esa persona (`can_see_team_member`, `can_edit_team_member`): la educadora, sus coordinadoras y quien gestiona The Team.
- **Pantallas**: **People > Growth Plan** (la educadora: empezar su plan, autoevaluación, metas y acciones, notas) y **People > Growth Plans** (la coordinadora: lista con `data-list`, "Start a plan" y la misma página del plan). Bajo una respuesta marcada "In my plan", o un área valorada Improving, sale **Add to my plan / Add as a goal**: crea una meta en borrador (una vez por pregunta). Las acciones que añade la coordinadora salen como **sugerencia** que la educadora acepta ("Add to my plan") o rechaza ("No thanks"). Cada meta tiene su hilo de notas, y el plan tiene otro.
- **To do** (`lib/todo/providers/growth.ts`): a la educadora, "Write your self-assessment" y las acciones sugeridas; a la coordinadora, autoevaluaciones sin escribir.
- **Diferencias con el boceto**: la autoevaluación se dibuja con la hoja común de formularios (`FormSheet`), no con la tabla del boceto (pregunta / respuesta / In my plan en columnas): el botón sale **bajo cada respuesta**. Las notas de Helen no salen dentro de la fila de la respuesta, solo en las metas y en el plan. (Corregido el 06/12/2026: la fila de pasos y el índice se añadieron después, ver abajo.)
- **Todavía no construido**: ver las entregas siguientes (acuerdo con firma y capa 1 del flujo) y, después, el paso 2. Después, el paso 2 (check-ins, cierre, arrastre), el 3 (opinión de las familias) y el 4 (cursos). Las **evidencias** (ficheros en las notas) tampoco están. **Cerrar un plan** aún no existe: hasta que exista, el plan está abierto (y las pantallas de un plan cerrado están preparadas).
- **Cuidado conocido**: hasta que exista el cierre, la base de datos impide cambiar `closed_on` salvo que una función lo permita a propósito.

## Construido (06/12/2026, hilo Growth Plan; Irene: "Sigue con la firma"; segunda entrega del paso 1: acuerdo con firma dibujada)
**Estado: construido en el código, sin probar en pantalla ni contra Supabase; falta el SQL (en el chat, pendiente de ejecutar; va después del de la primera entrega). Comprobado solo con `npm run typecheck` y `npm run lint`.**
- **Pieza común de firma** (`components/signature/signature-box.tsx`, `lib/signature/image.ts`, tabla `signatures`): caja para dibujar con el dedo, un lápiz o el ratón, copiada limpia de la de `riskcare` (solo leída). La imagen es un PNG de 800 x 240 que se guarda en la base de datos con quién y cuándo; la app comprueba formato y medidas y la base de datos el tamaño. Las columnas para **retirar una firma con motivo** (sin borrarla) están en la tabla, pero todavía no hay pantalla ni función. Las imágenes solo se leen por funciones que comprueban quién puede ver el plan.
- **Acuerdo del plan** (sección 3 de la página del plan; tabla `growth_agreements`): la educadora marca "I have read the whole plan above and I agree to it", dibuja su firma y pulsa **Sign and send**; hace falta al menos una meta en curso (no en borrador). La petición va a **Approvals** (tipo `growth_agreement`, el registro es el plan; la ve y decide quien es coordinadora de la educadora o gestiona The Team). Su coordinadora **decide desde el plan**, no desde la bandeja: *Sign and accept* (marca, dibuja y firma), *Request changes* o *Reject* (con comentario). *Review* en Approvals abre el plan. Un disparador de la base de datos impide decidir de otra forma, para que no se acepte sin firma.
- **Rondas**: cada envío es una ronda y todas se guardan (cambios pedidos o rechazo quedan en "Earlier rounds"). La educadora puede **retirar** un envío que nadie ha decidido (**Take it back**) para cambiar las metas y firmar otra vez.
- **Qué pide un acuerdo nuevo** (Opción de Claude): cambiar, quitar, añadir o poner otra fecha a una **meta** (la lista de metas en curso o logradas). Marcar acciones, añadir acciones o notas, y avanzar una meta a "Achieved" no lo pide. Se guarda una copia de las metas de cada envío. Si las metas cambian **mientras espera**, la coordinadora no puede aceptarlo (lo comprueba la app): hay que retirarlo y volver a enviarlo, para que lo que firma ella sea lo que firmó la educadora.
- **To do**: a la educadora, "Sign and send your plan" y "Your coordinator asked for changes to your plan" (o la rechazó). La coordinadora lo ve en Approvals, que ya cuenta en su To do: no se repite.
- **Limitaciones**: la firma no se puede comprobar vacía en el servidor (la caja solo da imagen cuando se ha dibujado); el plan impreso todavía no lleva las firmas; las metas no se bloquean mientras espera.

## Construido (06/12/2026, hilo Growth Plan; Irene: "Sigue con el flujo"; tercera entrega: capa 1 del flujo)
**Estado: construido en el código, sin probar en pantalla ni contra Supabase; falta el SQL (una tabla, en el chat). Comprobado solo con `npm run typecheck` y `npm run lint`.**
- **Los pasos son datos** (`lib/growth/flow.ts`, reglas puras): seis pasos con su clave, nombre y si están activos: Self-assessment, Goals and actions, Agreement, Check-ins, Family feedback y Closing review. La tabla `growth_flows` guarda una fila por servicio; sin fila, el servicio usa el **flujo usual**.
- **Qué se puede cambiar** (Opción de Claude, a partir del boceto): el **nombre** de cada paso; el **orden de los dos primeros** (autoevaluación y metas pueden cambiar de sitio; el resto mantiene su lugar, como en `riskcare`); **apagar** la autoevaluación y la opinión de las familias (de los demás depende el ciclo del plan); y **cada cuántos meses toca un check-in** (de 1 a 24; por defecto 3). Lo comprueba el servidor y, si algo viene mal, lo corrige al leer.
- **Dónde se cambia**: **Platform > Services > el servicio > Processes > Growth Plan > Edit flow** (`app/(app)/platform/services/[id]/growth-flow.tsx`), solo con `PLATFORM.SERVICES.MANAGE` (Irene). **Use the usual flow** borra la fila del servicio. Se guarda con la clave de servicio tras comprobar el código: la tabla no tiene permiso de escritura para nadie más.
- **Qué hace el flujo en la aplicación**: la página del plan dibuja las secciones en el orden y con los nombres del servicio, numeradas, y no enseña las apagadas; con la autoevaluación apagada no hay hoja ni "Add to my plan", la lista de Growth Plans no tiene la columna Self-assessment y To do no pide la autoevaluación ni la exige antes de firmar el plan.
- **Todavía sin efecto**: el paso Family feedback (aún no existe; cuando exista entra en la misma lista). Los check-ins y el cierre ya están (cuarta entrega).
- **Pendiente de esta parte**: el procedimiento de Governance que se genera del flujo (decidido el 28/11/2026 para `riskcare`) no tiene dónde ir todavía: Governance > Procedures no está construido en NQSphere.

## Construido (06/12/2026, hilo Growth Plan; Irene: "Sigue con el paso 2"; cuarta entrega: check-ins, cierre y arrastre de metas)
**Estado: construido en el código, sin probar en pantalla ni contra Supabase; falta el SQL (cuarto bloque del chat, después de los tres anteriores). Comprobado solo con `npm run typecheck` y `npm run lint`.** Todo lo que sigue es **Opción de Claude** hasta que Irene diga otra cosa; lo decidido por Irene está en el apartado 4 (check-ins como citas de Calendar, cierre abierto por la coordinadora, valoración de las 7 áreas con inicio y final lado a lado, firma de las dos, metas sin terminar al plan siguiente).
- **Check-ins** (sección 4 de la página del plan; tabla `growth_checkins`): cada check-in apunta a **una cita de Calendar** (tipo Meetings, con la educadora invitada y recordatorio el día antes). La coordinadora pulsa **Plan a check-in** (día, horas y sitio), y la app crea la cita con las funciones de Calendar (`appointment_save`) y la fila del check-in. El día, la hora y la respuesta de la educadora **viven en Calendar**: si la coordinadora mueve la cita allí, se mueve aquí. Cuando llega el día, la coordinadora pulsa **Mark as held** y entonces las dos pueden escribir **las notas de ese check-in** (progreso y acuerdos, con autor y fecha). **Cancel it** borra la cita de todas. **Log one that already happened** guarda uno sin cita (una charla, o antes de usar la app). Una cita borrada en Calendar quita el check-in si aún no se había hecho (disparador de la base de datos); uno ya hecho se queda.
- **Cada cuánto toca**: el flujo del servicio (`checkInMonths`, 1 a 24, por defecto 3). Cuenta **desde el último check-in hecho** o, si no hay ninguno, **desde el día en que se aceptó el primer acuerdo**. Estados (`lib/growth/checkins.ts`): no acordado, planificado, "¿se hizo?" (la cita pasó y no se marcó), al día, en los próximos 14 días y tarde.
- **To do** de la coordinadora (entrada Growth Plans): **Check-in late** (rojo), **Check-in due soon** (naranja), **Was the check-in held?**; y **Sign the closing review and close the plan**. De la educadora: **Write your closing review and sign it**. Las invitaciones y el recordatorio de la cita ya salen en el To do de Calendar.
- **Cierre** (sección 6; formulario nuevo `growth_closing`, "Growth Plan · closing review", en Master Data > Forms y Platform > Forms): la coordinadora pulsa **Open the closing review** (el plan guarda una copia del formulario de ese día). Una sola hoja con tres partes: **la educadora** (3 preguntas), las **7 áreas** con Rating (debajo de cada una sale **la valoración del inicio**, de la autoevaluación, para verlas juntas) y **la coordinadora** (strengths, keep working on, **Do I recommend a new plan?** Sí/No y comentario). Las dos pueden escribir en la hoja entera (el motor no separa por persona).
- **Firmas del cierre**: primero firma la educadora (la caja de firma de siempre; hay que guardar antes su parte, y **ya no puede cambiarla**: lo impide la base de datos); después firma la coordinadora y **esa firma cierra el plan** (`closed_on` = el día del servicio). Hasta que la coordinadora firma, puede **Cancel the closing review** (antes "Go back to an open plan"; **Decidido**, Irene, 08/12/2026: el nombre no se entendía). Se borra la firma de la educadora; lo escrito se queda.
- **Arrastre de metas**: al empezar el plan siguiente (**Start the next plan** en el plan cerrado, o **Start my Growth Plan** en la página de la educadora), las metas del último plan cerrado que estaban **en borrador o en curso** se copian al nuevo plan con la misma situación y la etiqueta **Carried over from the last plan**. **No se copian** las acciones ni las notas (quedan en el plan cerrado, que la educadora sigue leyendo bajo "Your last plan"). El plan nuevo se acuerda de nuevo con firmas. Antes de cerrar, la coordinadora puede **descartar** (Dropped) las que no quiera arrastrar.
- **Decidido** (Irene, 06/12/2026: "Sí, una hoja"): el cierre es **una sola hoja** (con la hoja común del motor de formularios) con las dos partes, la de la educadora y la de la coordinadora; las dos pueden escribir en toda la hoja.
- **Opción de Claude, a confirmar**:
  - Las metas **no se bloquean** al abrir el cierre: se pueden seguir marcando como logradas hasta firmar.
  - Un plan **sin acuerdo aceptado** también se puede cerrar (por ejemplo, si la educadora se va).
  - Quien tiene una cita de Calendar con la educadora ya la ve allí; la educadora **acepta o rechaza en Calendar**, no en el plan.
  - La coordinadora necesita `CALENDAR.VIEW.CREATE` (la cadena de Calendar) para planificar; sin ella, solo puede **registrar** check-ins hechos.
- **Todavía sin hacer**: el plan impreso (con las firmas del acuerdo y del cierre), el aviso por email, las evidencias (ficheros en las notas) y la opinión de las familias (paso 3).
- **Limitaciones conocidas**: el motor pide las preguntas obligatorias (las 7 áreas) al guardar la hoja, pero la función de firma solo comprueba que haya algo guardado; un check-in planificado cuya cita no ve quien abre el plan (por ejemplo, quien solo lee con SERVICE.ALL_DATA) no se muestra hasta que se hace.

## Construido (06/12/2026, hilo Growth Plan; Irene: "hazlo todo y lo pruebo junto"; quinta entrega: opinión de las familias, evidencias e impresión del plan)
**Estado: construido en el código, sin probar en pantalla ni contra Supabase; falta el SQL (quinto bloque del chat, después de los cuatro anteriores). Comprobado solo con `npm run typecheck`, `npm run lint` y que `/feedback/<código no válido>` abre sin login y dice "This link is not valid".** Lo decidido por Irene está en el apartado 5; lo demás es **Opción de Claude**.
- **Opinión de las familias** (sección 5 de la página del plan; `lib/growth/feedback*.ts`, `components/growth/family-section.tsx`):
  - La coordinadora pulsa **Ask the parents**. Salen **los padres, madres y tutores (mother, father, guardian) de los niños que la educadora cuida hoy** (Cared for by), una fila por persona aunque tenga varios niños, con los nombres de pila de sus niños y su email; sin email sale apagado ("no email: ask in person"). Elige a quiénes, elige el mensaje, la fecha en que se piden las respuestas (por defecto 14 días) y **Send**.
  - **El email**: lo escrito por la coordinadora (con `{educator}`, `{coordinator}`, `{service}`, `{closing date}`), más siempre dos cosas que no se quitan: la frase de quién ve las respuestas y el botón con **el enlace propio de cada padre**. Nunca lleva el nombre de un niño. Resend (ya configurado) con `NEXT_PUBLIC_SITE_URL` para el enlace; sin esa variable no se envía.
  - **Tres mensajes** (Opción): el de NQSphere (en el código, `BASE_MESSAGE`, el de la propuesta del apartado 9), el **del servicio** (se escribe en **Platform > Services > el servicio > Edit flow**, solo Irene por ahora; no hay pantalla para el Service Admin) y **My message** de cada coordinadora (**Save as my message**). Al enviar, la coordinadora elige con cuál empieza y puede cambiarlo.
  - **La página del padre** `/feedback/<código>` (fuera del login: `lib/supabase/proxy.ts` la deja pasar): el formulario de la ronda, la frase "Your answers go to Helen first and may be shared with Sarah" y la casilla **"Sarah may also see my name"**, siempre presente. Muestra el nombre de la educadora y del servicio, nunca el de un niño. El enlace se contesta **una sola vez**; si la ronda está cerrada o el código no existe, dice lo mismo ("This link is not valid"). El código es largo y aleatorio; **solo se guarda su hash**.
  - **Formulario** nuevo `growth_family` ("Growth Plan · family feedback", en Master Data > Forms y Platform > Forms), con solo los tipos que dibuja la página pública (opción, texto corto y largo, sí/no y texto informativo). Las 4 afirmaciones se contestan de 1 (Disagree) a 5 (Agree) y las 2 de comentario son texto, como en el apartado 9. Cada ronda guarda **una copia del formulario**.
  - **Seguimiento**: por cada padre, "Answered", "Waiting for the answer", "Email failed" o "Not sent". **Remind** reenvía a los que faltan con un enlace nuevo (el anterior deja de valer). **Close the round** hace que los enlaces dejen de funcionar.
  - **Qué ve la educadora**: ~~compartir la ronda entera, con medias, ocultar respuestas sueltas y un resumen~~ **sustituido el 07/12/2026** por compartir **respuesta a respuesta** (ver "Respuestas de los padres: compartir una a una"). Se mantiene que la educadora lee por una función de la base de datos y que las tablas de respuestas **no las puede leer**.
  - **To do** de la coordinadora: "Close the family feedback round" (pasó el día de las respuestas) y, desde el 07/12/2026, "Read the family answers and share them with the educator" (ronda cerrada con respuestas y ninguna compartida).
- **Evidencias**: cada nota (de una meta, del plan o de un check-in) puede llevar **ficheros** (**Attach evidence**: hasta 10, del tamaño máximo del almacén de formularios), guardados en `form-files/<servicio>/growth_evidence/…` con enlaces firmados de una hora, como Documents. La nota sigue sin poder editarse ni borrarse.
- **Imprimir el plan completo** (botón **Print / Download PDF**, arriba a la derecha de la página del plan): un solo documento con una hoja por cada paso que tiene algo: autoevaluación, metas y acciones, acuerdo (con las **firmas dibujadas** de la última ronda aceptada y el historial de rondas), check-ins con sus notas, otras notas y cierre (con las firmas del cierre). **La opinión de las familias no se imprime.**
- **Opción de Claude, a confirmar**:
  - Los padres contados son mother, father y guardian; **grandparent y other** no (Reg 160: parent or guardian).
  - Una sola ronda abierta a la vez por plan. Cada ronda es de un plan; para otra, se cierra la anterior.
  - ~~Una media se enseña aunque la hayan contestado pocos padres.~~ Ya no hay medias (07/12/2026). Con pocas respuestas compartidas, la educadora puede adivinar quién es cada padre aunque no salga el nombre: lo decide Helen al marcar.
  - ~~Compartir es una sola vez.~~ Desde el 07/12/2026 Helen puede quitar la marca de una respuesta (la educadora deja de verla; si ya la leyó, no se puede deshacer).
  - Quien tiene SERVICE.ALL_DATA (solo lee) ve lo compartido, no las respuestas.
- **Sigue sin hacerse**: enlace con cursos (paso 4: depende de que exista Courses), pantalla para que el Service Admin cambie el mensaje del servicio, aviso por email a la educadora al compartir, y reenviar un email sin cambiar el enlace si el servidor del padre lo pierde (se reenvía con uno nuevo).

## Fila de pasos e índice (06/12/2026; Irene: "me gustaba el boceto, con los pasos arriba del todo")
**Estado: construido, sin probar en pantalla.** Estaba **Decidido** en el apartado 1 (fila de cajas de pasos arriba, índice a la izquierda) y se aparcó en la primera entrega con "aún no hay más secciones"; no se retomó al añadir las secciones. Fallo de Claude, ya corregido.
- Arriba del todo, una **caja por paso que está activo** (con el nombre y el orden del flujo del servicio), con tres estados: hecho (verde, con tick), "ahora" (azul) y pendiente (gris), y una línea de estado ("Done", "3 goals", "Both agreed 20/01", "1 done · next 20 Jul", "Open until 28 May", "When Helen opens it"). Cada caja lleva a su sección. `components/growth/plan-steps.tsx`.
- ~~A la izquierda, el índice de secciones.~~ **Quitado (Irene, 07/12/2026: "¿es necesario, si ya tenemos arriba el workflow?")**: las cajas de pasos de arriba hacen de índice y las secciones ocupan todo el ancho. Se borró `plan-toc.tsx`. Esto sustituye lo Decidido del apartado 1 sobre el índice.
- **Opción de Claude**: "ahora" es el primer paso sin terminar; los check-ins no se dan por hechos hasta que se cierra el plan, y con el cierre abierto el "ahora" pasa al cierre. La educadora ve "Not asked yet" en familias hasta que la coordinadora comparte.
- **Fijas al bajar** (Irene, 06/12/2026): la fila de cajas (con el velocímetro) se queda arriba mientras se baja por la página.
- **Goals plegables** (Irene, 06/12/2026: "quizás se puedan plegar"): cada goal es un bloque con barra de color a la izquierda (azul en curso, verde logrado, gris descartado) y "Goal N" arriba; se pliega con la flecha y plegado dice cuántas acciones y notas tiene. Empieza abierto si es el único goal o si la educadora tiene acciones sugeridas por la coordinadora sin contestar (sale "N to answer"); los demás empiezan plegados. Opción de Claude: el estado no se recuerda al recargar.
- **Secciones plegables** (Irene, 07/12/2026: la autoevaluación ocupa sitio y no se vuelve a usar en el año): cada sección del plan (Self-assessment, Goals, Agreement…) se pliega con la flecha de su título; plegada muestra el resumen de su caja ("Done", "2 goals"…). **Opción de Claude**: la autoevaluación empieza plegada cuando ya está hecha y las demás abiertas; el estado no se recuerda al recargar; una caja de pasos o el índice abren la sección a la que apuntan. `components/growth/plan-section.tsx`.
- **Sin hacer del boceto**: el bloque **Needs you** dentro de la página (las notas y sugerencias nuevas). Esas cosas ya salen en To do; si se quiere también aquí, hay que decidirlo.

## Seguimiento de acciones en los check-ins y velocímetro (06/12/2026; Irene)
**Estado: Decidido (06/12/2026, Irene: "construye c y velocímetro"). Construido, sin probar en pantalla; falta el SQL 6.** Boceto: `docs/mockups/nqsphere-growth-plan-followup.html`.
- **Duda de Irene**: los comentarios vivían en cada goal y en cada acción, y los check-ins tenían dos cajas de texto libres. ¿Conviene actualizar las acciones pendientes desde el check-in?
- **Decidido: opción C.** Un check-in **que se ha celebrado** lista las **acciones abiertas** del plan (en curso o atascadas, más las que se actualizaron en ese check-in aunque ya estén hechas). Cada una tiene el botón **Update**: Done / Going / Stuck y "What happened?". La actualización se escribe **una sola vez, sobre la acción**: se guarda como una nota que apunta a la acción (`growth_notes.action_id`) y se ve **también en el goal, bajo la acción**, con la etiqueta "Check-in dd/mm" o "Between check-ins". El mismo formulario está en el goal (botón **Update** de cada acción) para escribir entre check-ins. Quien puede escribir en el plan (la educadora y su coordinadora) puede actualizar.
- **Estados de una acción**: Done, Going (es el "to do" de la base de datos; en pantalla "Going") y **Stuck** (nuevo). Las acciones sugeridas sin contestar y las rechazadas no se actualizan. Una acción hecha se puede reabrir con Update o con la casilla.
- **Las notas de acción no salen** en "Notes on the whole plan", ni en el hilo general del check-in ("What you talked about and agreed"), ni en el hilo del goal: solo bajo su acción (y en el check-in, bajo la acción). En la impresión salen con el nombre de la acción.
- **Una acción con actualizaciones no se puede borrar** (la base de datos lo impide): se deja o se pasa el goal a Dropped. **Opción de Claude.**
- **Velocímetro** (**Decidido**): arriba, a la derecha de las cajas de pasos, dentro de la franja fija: "N %", "N of M actions done" y "N of M goals achieved". Total = acciones de goals no descartados, **sin contar** las sugeridas sin contestar ni las rechazadas; hecho = en Done. Cada acción pesa lo mismo. Además, **una barra pequeña en cada goal** con "N of M actions done". Lo ven la educadora y la coordinadora. `lib/growth/progress.ts`, `components/growth/plan-gauge.tsx`.
- **Check-ins hechos plegables** (Irene, 07/12/2026: "cada check-in hecho se debe poder plegar, esto es larguísimo"): cada check-in celebrado se pliega con la flecha de su fecha; plegado dice cuántas notas tiene. **Opción de Claude**: el último empieza abierto y los anteriores plegados; los que aún no se han celebrado no se pliegan. El estado no se recuerda al recargar.
- **Dudas de Claude sobre el velocímetro** (siguen abiertas, para ver con el uso): baja si se añade una acción; todas las acciones pesan igual; 100 % no significa goals logrados (eso lo siguen decidiendo Sarah y Helen con el estado del goal); con pocas acciones salta mucho. Es un indicador de avance, no una nota para la educadora.
- Una acción atascada (Stuck) entra en el acuerdo y en el total como cualquier otra acción abierta.

## Familias: elegir padres, preguntas de la ronda, evidencias en acciones (07/12/2026; Irene)
**Estado: construido, sin probar en pantalla; falta el SQL 7.**
- **Error del enlace del padre** ("Could not read the link: permission denied for table app_users"): la página pública lee con la clave de servicio y esa clave no tenía permiso sobre `app_users` (ni sobre `services`). Se arregla con dos `grant` de columnas en el SQL 7 (`app_users`: id y full_name; `services`: id y name). No hay cambio de código.
- **Un solo modo de guardar el mensaje** (Irene, 07/12/2026: "son dos cosas"): se quitó la casilla "Save this as my message" y queda solo el botón **Save as my message**, debajo de la vista previa del mensaje, con aviso "Saved". Ya no se guarda al enviar.
- **Elegir padres — Decidido: opción A** (Irene, 07/12/2026: "me gusta la A pero que esa sección sea plegable"): la lista común con una casilla por fila (Parent, Children, Email), búsqueda y ordenar/filtrar por columna; la casilla de la cabecera marca las filas que se ven; botones "Tick all with email" y "Untick all"; contador "N of M will get the email" y "K with no email: ask in person". La sección empieza **plegada** y dice cuántos recibirán el email. **Opción de Claude**: todos los que tienen email empiezan marcados (antes no empezaba nadie); el botón Send dice cuántos emails salen. La lista común ganó `selection` (ver `base-listas.md`).
- **Preguntas de la ronda — Decidido** (Irene, 07/12/2026): la coordinadora personaliza las preguntas que le llegan al padre, igual que el email. Sección plegable **The questions** (empieza plegada, dice "N questions · from: …"):
  - **Start from**: las preguntas del servicio (las de Edit forms), **dos ejemplos que trae la app** — "Example: regular children" y "Example: school holidays" — y **sus plantillas**. Los ejemplos no se cambian, pero se parte de ellos y se guarda una copia propia.
  - Cada pregunta: texto, tipo (**Scale 1 to 5**, **Short answer**, **Written answer**, **Yes / No**), subir, bajar, quitar; **Add a question** (hasta 20). Una pregunta de otro tipo que venga del servicio se conserva y no cambia de tipo. La pregunta sobre el nombre se hace siempre. (Las medias de las de escala ya no existen: Irene, 07/12/2026.)
  - **Banco de plantillas**: **Save as my template** (nombre; si ya existe, se sustituye) y **Delete this template**. Son suyas: nadie más las ve. Tabla `growth_family_templates`.
  - La ronda guarda su propia copia de las preguntas: cambiar o borrar una plantilla después no toca una ronda enviada. El servidor vuelve a comprobar las preguntas (reglas del formulario, tipos permitidos, 1 a 20, sin "show only if" ni obligatorias).
  - **Opción de Claude**: los ejemplos tienen 5 preguntas cada uno (3 de escala y 2 escritas: "regular" es las de siempre sin una; "school holidays" es "disfrutó", "actividades adecuadas", "me informaron", "qué disfrutó más", "qué mejoraría"); redacción a revisar por Irene y Helen. Si el formulario del servicio tiene varias secciones, el editor las junta en una.
  - Pendiente de Irene: si quiere que la plantilla de un servicio sea compartida entre coordinadoras; hoy son personales.
- **Ver lo que se mandó — Decidido** (Irene, 07/12/2026: "no puedo abrir lo que mandé, a quién, las preguntas… necesito poder verlo"): cada ronda (abierta, cerrada o compartida) tiene un bloque plegable **What was sent** con el email tal como lo recibieron los padres (asunto y mensaje con los nombres ya puestos) y las preguntas con su tipo. Es la copia que guardó la ronda, así que no cambia aunque cambien las plantillas. A quién y cuándo ya estaba en la lista de la ronda: ahora cada padre dice "Sent dd/mm · waiting for the answer". Empieza plegado.
- **Evidencias en las acciones — Decidido** (Irene, 07/12/2026: "en las acciones necesito poder subir evidencias: certificados, fotos de lo que he hecho"): el formulario **Update** de cada acción (en el check-in y en el goal) tiene **Attach evidence** (ficheros y fotos, como en las notas). Salen bajo la actualización, con enlace. Se puede actualizar solo con ficheros (el texto sale "Evidence attached."). La subida es la misma de las notas (`components/growth/evidence.tsx`, compartida). Los ficheros van al mismo sitio privado del servicio.

## Respuestas de los padres: compartir una a una (07/12/2026; Irene) y avisos del Calendario
**Estado: construido en el código (typecheck y lint limpios), sin probar en pantalla ni contra Supabase; falta el SQL 8.**
- **Lo que dijo Irene — Decidido** (07/12/2026): "no me gusta la gestión de respuestas de padres. Tengo que saber la respuesta de cada padre, en la lista de padres, y en ese momento, con algún check, indicar que se comparta con la educadora. El resumen de los puntos no me interesa, solo las respuestas individuales."
  - Se **quitan** las medias, el resumen escrito, la elección de preguntas y "Hide this one". Se **quita** el botón Share de la ronda.
  - En la lista **Who was asked** de cada ronda, cada padre que contestó tiene **Read answer** (abre su respuesta debajo de la lista; hay **Read all answers**) y una **casilla delante de la fila**: marcarla comparte esa respuesta con la educadora; desmarcarla la retira. La columna **Educator sees** dice Shared / Not shared. La casilla de la cabecera marca todas las que se ven (con el filtro y la búsqueda), para compartir muchas de golpe. Los que no han contestado no se pueden marcar.
  - La educadora ve **"What the parents said"**: una tarjeta por respuesta compartida, con las preguntas y lo que contestó el padre.
- **Opción de Claude** (a confirmar por Irene):
  - Compartir se puede hacer **con la ronda abierta o cerrada**; la educadora ve la respuesta en cuanto se marca.
  - **Se puede retirar** una marca. Si la educadora ya la había leído, no se puede deshacer; la pantalla lo avisa con "They see an answer as soon as you tick it".
  - **El nombre**: en la tarjeta de la respuesta, "Show their name to the educator" (solo si el padre marcó la casilla; la base de datos lo impide si no). Sin marcar, sale "A parent".
  - **Paso 5 del plan** (Family feedback): hecho cuando se ha compartido alguna respuesta ("Shared dd/mm" = la primera).
  - **To do**: "Read the family answers and share them with the educator" sale cuando la ronda está cerrada, tiene respuestas y no se ha compartido ninguna. **Defecto conocido**: si Helen decide a propósito no compartir nada, el aviso no se va hasta que cierre el plan. Si Irene quiere, se añade un "Nothing to share".
  - Las columnas de la ronda `shared_at`, `shared_summary` y `shared_keys` y `hidden_keys` de cada respuesta quedan sin uso (las rondas ya compartidas con el sistema anterior se pasan a respuestas compartidas en el SQL 8). Se pueden borrar más adelante.
  - Las respuestas de la educadora salen mezcladas dentro de cada ronda, sin orden de llegada.
- **Calendario — aviso de invitación sin contestar** (Irene, 07/12/2026: "una bola, u otro color… como experto mira qué se podría hacer"). **Opción de Claude**: una **bola** sólida junto a la cita (naranja; roja si es hoy o mañana, la misma regla que el To do), además del borde discontinuo que ya había: en la casilla de la cita, en el cuadro de la semana, junto al número del día del mes y en la lista del día; una **píldora naranja arriba** ("1 waiting for your answer") que lleva a la primera; y una línea de leyenda bajo "Show". Se probó que compila; no se vio en pantalla.
- **To do de invitaciones — Opción de Claude** (Irene: "Adriana tiene el aviso del siguiente check-in en el calendario pero no en la pantalla principal como tarea"). El código **ya generaba** "Answer the invitation: …" (y el número 1 de Calendar sale de ese mismo To do). Probable causa: Home enseña solo las **5 primeras** filas, ordenadas por color y después por la fecha de la cita, y la invitación (fecha lejana) quedaba la sexta. Ahora la invitación se ordena **por hoy** y no por el día de la cita, así que sube por delante de lo que vence más adelante. No se pudo comprobar como Adriana. Si sigue sin salir, hay que ver su lista completa en /todo.

## Closing review: cada una escribe su parte (08/12/2026; Irene)
**Estado: construido (typecheck y lint limpios), sin probar en pantalla ni contra Supabase. Sin SQL.**
- **El fallo**: la coordinadora abrió el cierre y escribió, pero al guardar se exigían las 7 áreas (obligatorias), que son de la educadora: no se guardó nada y la educadora no veía nada.
- **Lo que dijo Irene — Decidido**: la coordinadora puede escribir su sección antes que la educadora, porque es quien abre el proceso.
- **Opción de Claude** (a confirmar): cada una escribe **solo su parte** (la educadora todo menos "The coordinator"; la coordinadora solo esa). La otra parte se ve, sin poder cambiarla ("the educator writes this part"). Así ninguna pisa lo de la otra. Antes las dos podían escribir en todo.
- Las obligatorias se piden solo a quien le tocan. El formulario se abre ya listo para escribir mientras la parte de quien entra esté vacía.
- La educadora no puede firmar sin haber rellenado y guardado su parte (lo comprueba el servidor; la función de la base de datos solo comprueba que haya algo guardado).
- La sección de la coordinadora se reconoce por su clave `coordinator`: si un servicio la borra en Edit forms, la coordinadora no tendrá dónde escribir.
- La educadora ve lo que la coordinadora guarde **en cuanto lo guarda**, sin esperar a firmar.

## Closing review: la valoración del principio también al escribir (08/12/2026; Irene: "arréglalo")
**Estado: construido (typecheck y lint limpios), sin probar en pantalla.** Debajo de cada área sale "At the start of the plan: …" para comparar con la nueva, ahora **también mientras se rellena** (antes solo después de guardar).

## Error en Platform al abrir un servicio (08/12/2026)
"permission denied for table growth_flows": el SQL del flujo (tercer bloque) solo daba permiso a las personas y no a la clave de servicio, que usan la pantalla Edit flow y su guardado. Fallo de Claude. Se arregla con el SQL 9 (un grant).

## Los plegados se recuerdan (08/12/2026; Irene)
**Estado: Decidido** (Irene, 08/12/2026: "debería guardar la última configuración"). Construido (typecheck y lint limpios), sin probar en pantalla. Sin SQL.
- Antes no se guardaba nada: cada vez se volvía al estado de fábrica (por eso unas secciones salían abiertas y otras no).
- Ahora se quedan como se dejaron: secciones del plan, goals, check-ins hechos, rondas, "Who was asked", "What was sent", "Update another action" y "What the parents said". Lo que nunca se ha tocado sigue su estado de fábrica (una ronda o un check-in nuevos salen abiertos).
- **No se recuerdan** los dos bloques de una ronda nueva (elegir padres y preguntas), que empiezan plegados como pidió Irene.
- **Opción de Claude**: se guarda **en el navegador** (ese ordenador y ese navegador), sin tabla. En el móvil o en otro ordenador sale de fábrica. Si Irene quiere que le siga a cualquier aparato, hace falta una tabla (SQL). Pieza común: `useFold` en `components/app-shell/fold.tsx`.
- Al recargar la página puede verse un instante el estado de fábrica antes de aplicarse el guardado.
- Esto cierra el "Pendiente" de recordar plegados de "Revisión de parches".

## Cómo se ve la respuesta de un padre (08/12/2026; Irene)
**Estado: Decidido** (Irene, 08/12/2026: el número suelto "es muy feo… más fácil mostrar lo mismo que ven los padres"). Construido, sin probar en pantalla.
- La coordinadora (al abrir una respuesta) y la educadora (en "What the parents said") ven las preguntas **como las vio el padre**: las burbujas "1 Disagree … 5 Agree" (o Yes / No) con la elegida marcada, y el texto escrito. Una sola pieza para las tres pantallas: `components/feedback/family-answers.tsx`. Sin contestar, una pregunta de burbujas se ve con las burbujas **vacías** (Irene, 08/12/2026: "es confuso ver en una respuesta bolas y en otra no") y una escrita dice "No answer".

## Fallo corregido: una acción marcada Done no salía en el check-in (08/12/2026; Irene)
**Estado: corregido (typecheck y lint limpios), sin probar en pantalla. Sin SQL.**
- La lista "Actions updated in this check-in" solo miraba las notas escritas en ese check-in, y un cambio de estado sin texto ni ficheros no escribía nota.
- Ahora **todo Update deja una nota**, también si solo cambia el estado ("Marked as done." / "going" / "stuck"). Además salen en el check-in las acciones marcadas Done **el mismo día** del check-in, aunque se marcaran desde la meta.
- Consecuencia: una acción con un cambio de estado hecho por Update ya no se puede borrar (tiene historial). La casilla de la meta sigue sin escribir nota.

## Cambiar la fecha de un check-in (07/12/2026; Irene: "¿y si quiero cambiar la fecha?")
**Estado: construido (typecheck y lint limpios), sin probar en pantalla ni contra Supabase. Sin SQL.**
- La tarjeta de un check-in que aún no se ha celebrado tiene **Change date**: día, horas y sitio ya rellenos, sin salir del plan. Cambia la misma cita de Calendar (conserva título, nota, recordatorio e invitada). Antes solo se podía desde Calendar (abrir la cita y Edit).
- Si cambia el día o la hora, la educadora vuelve a "waiting" y tiene que aceptar otra vez (regla de Calendar); la pantalla lo avisa antes de guardar.
- Solo puede **quien planificó** el check-in (regla de Calendar). A otra coordinadora le sale "Only <nombre>, who planned it, can change its day."
- **Opción de Claude**: **Cancel it** sigue borrando sin pedir confirmación; si Irene quiere, se pide.

## Revisión de parches y listas largas (07/12/2026; Irene: "piensa el mejor diseño por usabilidad… revisa todo lo que hemos ido poniendo como parches")
**Estado: hecho lo de abajo (construido, sin probar en pantalla). Lo marcado "Pendiente" lo decide Irene.**
- **Una ronda con 25 padres** (Decidido por Irene, 07/12/2026: "o lo pliegas, o un botón o lo que sea"): la ronda enseña una línea con las cuentas ("3 answered · 21 waiting · 1 email failed") y la lista de padres está **plegada** si son más de 5 (abierta si son pocos). La lista es la **lista común** (buscar, ordenar y filtrar por estado: Answered / Waiting / Email failed / Not sent) con columnas Parent, Email, Status y Date. El botón de recordar dice a cuántos ("Remind the 21 who have not answered"). Antes era una lista suelta, que no cumplía la regla de las listas.
- **Rondas plegables**: la última ronda empieza abierta y las anteriores plegadas (como los check-ins).
- **Check-in más corto**: dentro de un check-in celebrado salen solo las **acciones actualizadas en ese check-in**; las demás acciones abiertas están detrás de "Update another action (N open)". Antes salían todas las abiertas en cada check-in. **Opción de Claude.**
- **Una sola pieza para plegar**: `components/app-shell/fold.tsx` (título con flecha, resumen y contenido que se oculta sin borrarse). La usan: elegir padres, preguntas de la ronda, quién fue preguntado, qué se mandó y el resto de acciones del check-in.
- **Pendiente (Claude lo propone, Irene decide)**:
  - Los plegables con cabecera propia (goals, secciones del plan, check-ins, rondas) siguen con su código; se pueden pasar a la pieza común cuando se toquen.
  - `family-section.tsx` es largo: dividirlo en nueva ronda / ronda / compartir.
  - Todos los plegables vuelven a su estado inicial al recargar. Si Irene quiere que recuerden lo que dejó abierto, se hace una vez para todos.
  - Padres marcados por defecto: el botón dice cuántos emails salen; si Irene teme un envío a todos por error, se puede pedir confirmación cuando son más de N.
  - Plantillas de preguntas: hoy personales; ¿compartidas por el servicio?
  - Revisar el diff de `lib/forms/kinds.ts` y `lib/forms/records.ts` antes del commit (cambios grandes de otros pasos; los ficheros están en CRLF).

## Valores que gestiona el propio servicio (08/12/2026; Irene)
**Construido (typecheck y lint limpios), sin probar en pantalla ni contra Supabase; falta el SQL 10.**
- **Decidido** (Irene, 08/12/2026: "el valor de media para los follow ups lo debería gestionar el propio servicio… debe estar en su lado"): cada cuántos meses toca un check-in lo cambia el servicio.
- **Decidido** (Irene, 08/12/2026: "Sí, la rueda"): una **rueda junto al título de People > Growth Plans** ("Growth Plan settings"), no una pantalla única de ajustes como en `riskcare`.
- Dentro: la frecuencia y el mensaje del servicio a los padres. Los dos **salen de Edit flow** (Platform), que se queda con los pasos; "Use the usual flow" ya no los borra.
- **Opción de Claude**: la rueda la ve quien tiene el permiso nuevo `PEOPLE.GROWTH_PLANS.MANAGE` (el SQL 10 se lo da al Service Admin). Pieza común para otros módulos: `components/app-shell/settings-gear.tsx`. Regla que propone Claude: el valor de un módulo va en su módulo; los que usen varios (festivos, terms) irían en una pantalla del servicio cuando exista el primero.
- Para ver la rueda, el Service Admin necesita Growth Plans en su menú (SQL 10).
- **Decidido** (Irene, 08/12/2026: "No, solo los suyos"): los avisos de Growth Plans en el To do (y el número del menú) salen **solo para las educadoras que cada persona coordina** (`team_links`), también para quien ve todos los planes. Construido en `lib/todo/providers/growth.ts` (typecheck y lint limpios, sin probar).
  - Consecuencia: una educadora **sin coordinadora** no genera aviso a nadie; en la lista de Growth Plans sale "Coordinator: None".
  - Sigue igual: una petición de acuerdo llega a **Approvals** también al Service Admin, que puede decidirla (así está en `lib/approvals/kinds.ts`).
- **Pendiente de confirmar**: "ya la modificación del flow no hace falta". Claude entiende que cambiar los pasos no tiene que estar en el lado del servicio (sigue solo en Platform, con Irene).

## Qué pasa al plan siguiente (08/12/2026; Irene)
**Construido (typecheck y lint limpios), sin probar en pantalla ni contra Supabase; falta el SQL 11, y sin él la página de un plan da error.**
- **Decidido** (Irene, 08/12/2026): al cerrar un plan se abre otro, **siempre hay uno**. Los goals sin terminar se **marcan antes de la firma**, en una sección propia.
- **Decidido** (Irene, 08/12/2026: "sí, construye el plan que me decías"):
  - Lista común con casilla, todos marcados; el que se desmarca se queda en el plan cerrado.
  - Cada goal marcado lleva sus **acciones sin terminar** (en marcha o atascadas). Las hechas, las sugeridas sin contestar, las notas y las evidencias se quedan.
  - Las dos pueden marcar hasta que **firma la educadora**; después queda fijo (lo impide la base de datos). Para cambiarlo, cancelar el cierre.
  - La firma de la coordinadora cierra el plan y **abre el siguiente**, salvo que quite la casilla "Open the next plan" (la educadora se va).
- **Decidido** (Irene, 08/12/2026): en el cierre las áreas se ven en dos columnas, **al principio** (no se puede cambiar) y **ahora**; lo de ahora **va a la autoevaluación del plan nuevo**. También salen las dos en el papel.
- **Opción de Claude**:
  - Las valoraciones del cierre salen ya marcadas en la autoevaluación nueva, pero **no se dan por guardadas**: la educadora las revisa, contesta lo demás y guarda. Así no sale "Done" sin haber escrito nada. La coordinadora las ve con la nota "The areas come from the closing review of the last plan".
  - Un goal nacido de un área recuerda de cuál, para que la autoevaluación nueva diga "In the plan" y no lo ofrezca dos veces.

## Firmar el cierre guarda la hoja (08/12/2026; Irene: "Sí, que guarde")
**Estado: Decidido. Construido (typecheck y lint limpios), sin probar en pantalla. Sin SQL.**
- **El fallo**: las áreas estaban marcadas pero sin guardar, y al firmar salía "Answer …". Peor para la coordinadora: podía firmar, cerrar el plan y perder lo que no había guardado.
- Ahora **el botón de firmar guarda primero** lo que se esté escribiendo en la hoja y después firma. Si falta algo obligatorio, lo dice y no firma. 
- **Decidido** (Irene, 08/12/2026: "el save está en la parte del coordinador… es confuso"): el botón de guardar sale **al final de la parte de quien escribe** (la educadora, antes de la sección de la coordinadora), como **Save my part**, con "Signing saves it too."
- **Opción de Claude**: se mantiene ese botón porque la coordinadora escribe antes y no puede firmar hasta que firme la educadora, y para seguir otro día. Ahora se puede guardar **a medias**; lo obligatorio se pide al firmar.

## Lista de Growth Plans: abiertos y cerrados (08/12/2026; Irene)
**Estado: Decidido** (Irene, 08/12/2026: "aquí tenemos que tener el típico click the archived or closed"). Construido (typecheck y lint limpios), sin probar en pantalla. Sin SQL.
- La lista abre con los planes **abiertos**; **Closed** enseña los cerrados, con su número.
- **Opción de Claude**: se quita la columna "Plan" (en cada vista todos son iguales) y en Closed la última columna es la fecha de cierre. La vista se recuerda al volver de un plan. El selector es el de Helpdesk, ahora pieza común (`components/app-shell/segmented.tsx`).

## Borrar un goal (08/12/2026; Irene)
**Estado: Decidido** (Irene, 08/12/2026: "Sí, así"). Construido (typecheck y lint limpios), sin probar en pantalla. Sin SQL.
- El icono de borrar sale en **todos los goals** y pregunta antes. Borra también sus acciones.
- Si hay **notas, actualizaciones o evidencias** (del goal o de sus acciones), no se borra: se ofrece **Mark as Dropped**.
- El estado ya no sale dos veces: quien puede cambiarlo ve solo el desplegable.

## Preguntas para Irene
Ninguna abierta (08/12/2026).

## Pendiente
- Los formularios de partida están propuestos en el apartado 9 (Opción). La autoevaluación ya lleva las 9 preguntas de `riskcare` (06/12/2026). Falta que Irene y Helen revisen: preguntas, orden y tono, y qué preguntas llevan "In my plan".
- Si Irene quiere, pegar las preguntas de Closing review y Family feedback de `riskcare` para compararlas (consulta de solo lectura en el chat).
- Anotar en `base-procesos.md` que lo decidido el 28/11/2026 (turnos, modo, pasos con formulario) pasa a "capa 2, solo si un servicio la pide" para Growth en NQSphere (Irene confirmó la capa 1 el 06/12/2026).
- SQL de Growth (4 tablas, RLS y comprobaciones): Irene lo ejecuta y prueba con una educadora y una coordinadora de verdad.
- SQL del acuerdo y las firmas (segundo bloque del chat): Irene lo ejecuta después del primero y prueba el recorrido entero: la educadora firma y envía, la coordinadora acepta con su firma, y también pedir cambios.
- SQL del flujo (una tabla, tercer bloque del chat): Irene lo ejecuta y prueba Edit flow: apagar la autoevaluación, cambiar el orden de los dos primeros, renombrar un paso y ver el efecto en la página del plan de una educadora de ese servicio.
- SQL del paso 2 (cuarto bloque del chat: check-ins, cierre y arrastre): Irene lo ejecuta después de los otros tres y prueba el recorrido entero: la coordinadora planifica un check-in (con `CALENDAR.VIEW.CREATE`), la educadora lo ve en Calendar, la coordinadora lo marca como hecho y las dos escriben notas; después abre el cierre, la educadora valora y firma, la coordinadora firma y el plan se cierra; por último se empieza el plan siguiente y las metas sin terminar llegan.
- SQL del paso 3 (quinto bloque del chat: familias, evidencias y mensaje del servicio): Irene lo ejecuta y prueba: enviar una ronda a un padre de verdad (con `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY` y `EMAIL_FROM` en `.env.local`), contestar desde el móvil sin login, cerrar, compartir y mirar como educadora que solo sale lo compartido (con y sin la casilla del nombre); adjuntar un fichero a una nota; imprimir el plan.
- SQL 6 (sexto bloque del chat: seguimiento de acciones): Irene lo ejecuta y prueba: en un check-in celebrado, Update sobre una acción (Done / Going / Stuck + texto), ver la misma actualización bajo la acción en el goal con la etiqueta del check-in, escribir una actualización entre check-ins desde el goal, ver que el velocímetro y la barra del goal se mueven, y que una acción con actualizaciones no se deja borrar.
- SQL 7 (séptimo bloque del chat: permisos del enlace del padre y plantillas de preguntas): Irene lo ejecuta y prueba: abrir el enlace del email de un padre (ya no debe dar el error de `app_users`); en una ronda nueva, la sección de padres plegada con todos marcados y la casilla de la cabecera con búsqueda; cambiar las preguntas, guardar una plantilla, empezar otra ronda desde ella y desde cada ejemplo; adjuntar un certificado a la actualización de una acción.
- SQL 8 (octavo bloque del chat: compartir respuestas una a una): Irene lo ejecuta y prueba: contestar con el enlace de un padre, en la lista de la ronda pulsar **Read answer**, marcar la casilla de esa fila, y como educadora ver la tarjeta en "What the parents said" (sin nombre; con "Show their name…" solo si el padre marcó la casilla); desmarcar y ver que desaparece; marcar con la ronda abierta; invitar a una educadora a un check-in y ver la bola en Calendar y la fila en To do.
- Siguiente entrega: el paso 4 (enlace con cursos), cuando exista el módulo Courses.
- Si el SQL del acuerdo falla al insertar en `approval_requests` (una restricción sobre `kind` o columnas que no existen), Irene pega el error y la definición de la tabla.
- Si la base de datos tiene una restricción sobre qué `kind` puede tener `form_definitions`, hay que añadir `growth_self` (Irene lo dirá si falla al publicar).
