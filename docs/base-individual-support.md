# base-individual-support — Individual Support Plans (mismo motor que Medical Condition)

Creado: 22/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 22/11/2026, en el chat)
- Menú nuevo en **Care**, debajo de Medical Conditions: **Individual Support Plans**. Muy parecido a Medical Conditions: se hacen con formularios con risk assessments (filas de riesgo con nivel), **mismos pasos por ahora**, y la base se copia al cliente como hasta ahora (un servicio nuevo recibe su copia del flujo; los formularios se duplican y publican para él).
- Hay que crear **formularios base de risk assessment** para **ADHD Support Plan**, **Autism Support Plan** y **Additional Needs Support Plan**.
- **Se reutiliza el motor de Medical Condition** (Irene: "ok, hazlo de esa manera"), no se copia. Cada tipo de plan (`kind`) tiene su propia lista de bloques; hoy los dos tienen los mismos cuatro. **Irene, como Master, puede cambiar los bloques de cada tipo por servicio** (orden, activar o desactivar, nombre, turnos y firmas) en Services > servicio > Processes. Por ahora es lo mismo que Medical Condition **adaptando textos y algunos campos**.

## Construido (22/11/2026; solo tipos; sin probar en pantalla ni contra Supabase)
- **Tipos de plan** en `lib/medical-plan/kinds.ts` (puro): `medical_condition` e `individual_support`. Cada uno declara su ruta (`m/medical-conditions`, `m/individual-support-plans`), el tipo de formulario simple que da las filas de riesgo, la clave de su flujo en `fdc_service.process_flows`, el nombre del procedimiento de Governance y **todos los textos** (pantalla, listas, correos, acuerdo del padre, frases de firma, avisos). Un tipo nuevo = una entrada ahí + su menú + su tipo de formulario + sus formularios base.
- **Datos**: columna `medical_plans.plan_kind` (por defecto `medical_condition`: lo que ya existe no cambia). Las cinco tablas del motor son las mismas. SQL `migration_individual_support_plans.sql` (columna, tipo de formulario `individual_support_plan` con etiqueta "Individual Support" y los tres formularios base del Master).
- **Motor**: `lib/medical-plan/server.ts` y `flow-server.ts` leen y escriben según el tipo; las listas filtran por tipo; los correos y enlaces usan los textos y la ruta de cada tipo. `ensurePlanForChild`, `loadChildrenWithoutPlan`, archivar un plan, desmarcar al niño, `countOpenPlans` y Safe Outing **solo miran los planes de Medical Condition** (la marca del niño es su disparador): un Individual Support Plan nunca arranca por la marca ni la quita.
- **Pantallas**: la misma `MedicalPlanScreen` con `kind`; el slug decide el tipo (`kindOfSlug`) en staff y en el portal del padre. Menú de staff (Care), menú del padre (My Workspace, con su bola) y registro de módulos.
- **Flujo por servicio**: `individual_support` en `PROCESS_FLOWS`; Services > servicio > Processes muestra **una tarjeta por tipo** (Edit flow, copia propia, procedimiento). Un servicio nuevo recibe la copia de los dos flujos (`giveOwnFlowCopies`); `defaultFlowOf(kind)` es la base de cada tipo (el bloque "condition" se llama "Information about the support need").
- **Procedimiento de Governance**: se genera por tipo ("Individual Support Plan"); el botón **Generate from processes** del Master crea los dos.
- **Avisos**: los mismos códigos, con el nombre del plan como variable `{plan}` (y `{report}` para el documento del profesional): AL-E32, AL-E34, AL-E35, AL-C02, AL-C03, AL-E36, AL-P05, AL-P06. AL-E33 (niño con marca y sin plan) es solo de Medical Condition. Cada aviso abre la pantalla de su tipo.
- **Formularios**: nuevo tipo simple `individual_support_plan` ("Individual Support") con las mismas filas, validación y editor que Medical Condition (`isRiskFormKind`); Master Data > Forms y Service Data > Forms lo gestionan igual (duplicar, publicar, editar la copia). Formularios base del Master: **ADHD Support Plan** (19 filas), **Autism Support Plan** (17) y **Additional Needs Support Plan** (17).

## Decidido (Irene, 22/11/2026, en el chat): SP communication plan
- El Communication Plan **no se comparte**, pero **no hay un tipo nuevo**: el del Individual Support Plan es **un formulario del tipo Communication Plan** que se llama **"SP communication plan"** (Irene: "es del tipo Communication Plan; el nombre es SP communication plan"). **Habrá una base en el Master y Irene la duplicará** para cada servicio, como los demás formularios.
- **Opción de Claude (cómo lo reconoce el plan)**: como el tipo es el mismo, el Individual Support Plan usa el Communication Plan publicado del servicio **cuyo nombre empieza por "SP"** y el Medical Condition Plan usa los demás (`commFormFitsKind` en `lib/medical-plan/kinds.ts`). Si se le cambia el nombre y deja de empezar por "SP", el plan lo deja de encontrar. Base del Master "SP communication plan" (23 líneas: 9 educadora, 6 supervisor, 8 padres, sin lenguaje médico; redactada por Claude, **pendiente de revisar**). SQL `migration_individual_support_communication.sql` (ejecutar después de `migration_communication_plan_form.sql`; limpia la primera versión, que tenía un tipo propio).

## Decidido (Irene, 22/11/2026, en el chat): el padre y los bloques (vale para Medical Condition y Individual Support)
- El padre puede cambiar **cualquier cosa de General information y de Information about the condition / support need**. El resto de bloques (Communication plan, Risk minimisation plan) no. Y su firma, como siempre.
- Si el padre cambia un bloque que el personal ya había completado (plan todavía en borrador), el bloque **vuelve a quedar pendiente para educadora / coordinadora / administradora**, con una nota, para que sepan que cambió algo. El padre no reabre nada: ya lo ve editable. La educadora siempre ha podido reabrirlo a mano.
- Al padre se le ofrecen **Save** y **Save and mark as completed**; **no** tiene "Return to…" (eso es del personal). Puede guardar a medias.
- En el historial de comunicaciones del plan, el cambio de manos sale como las demás: "The plan is now with <persona>".
- **Opción de Claude**: quién puede cambiar qué bloque sigue saliendo de los **turnos del flujo** (si "Parent / guardian" tiene turno en el bloque). No se añade un check nuevo por bloque en el Master: duplicaría los turnos. A confirmar.
- **Opción de Claude**: el bloque reabierto vuelve al último turno que tiene personal (no al del padre). Si el flujo es educadora y luego padre, la educadora lo revisa y lo pasa otra vez al padre. A confirmar.
- **Flujo base, orden de los pasos** (Irene, 23/11/2026; vale para Medical Condition e Individual Support): los **tres primeros pasos son libres** y el **Risk minimisation plan no se puede tocar en desorden**: empieza cuando los tres anteriores están completados. Está en la plantilla base (`DEFAULT_FLOW.after = ['minimisation']`), para que no dependa de acordarse de cambiarlo en cada servicio; Edit flow tiene una casilla por paso ("Starts only when every step before it is completed"). Los servicios que ya tienen su copia del flujo **no cambian**: hay que marcar la casilla en su Edit flow o rehacer la copia.
- **Preguntas obligatorias por rol** (Irene, 26/11/2026; vale para Medical Condition e Individual Support): los detonantes con su reacción (y la medicación cuando hace falta) los conoce el padre, no siempre la educadora o la coordinadora. Se exigen **solo al padre** en la plantilla base (`DEFAULT_FLOW.required.condition = ['parent']`). Es un ajuste del flujo: Edit flow, en el paso de la condición, "Mandatory questions are required from" (una casilla por rol). Quien no está marcado puede guardar y completar el paso sin ellas. Un flujo guardado antes de esto las sigue exigiendo a todos, así que cada servicio que ya tiene su copia (Koolanga) hay que cambiarlo a mano. De momento solo el paso de la condición; el de General information (un padre con nombre y teléfono) sigue exigido a todos. Riesgo conocido: si el personal completa el paso sin detonantes y el padre nunca lo abre, el plan puede llegar a firma sin ellos; se evita con un turno del padre después del personal.
- Un plan ya enviado a firmar o firmado no reabre bloques: el cambio del padre retira las firmas y el plan vuelve a "esperando firmas" (09/11/2026).

## Decidido (Irene, 23/11/2026, en el chat): check "Has individual support plan" en el niño
- **Decidido (Irene: "hay que añadir en los check individual support plan")**: la ficha del niño (alta y edición, los tres roles) lleva un check **Has individual support plan**, al lado de Has medical condition plan. **Sustituye** a la Opción "Arranque solo a mano: sin marca en la ficha del niño ni aviso de niño sin plan".
- **Decidido (el mismo mensaje, vale también para Medical Condition)**: el check **no crea ningún plan**. El niño queda **pendiente**: aviso AL-E33 en el dashboard (variante "Child who needs individual support has no plan yet", rojo) y celda roja en la línea "Individual support plan" de Safe Control, hasta que la educadora empieza el plan a mano (Care > Individual Support Plans: caja "Support need without a plan" con "Start the plan", o New plan). Icono propio junto al nombre en la lista de niños.
- **Decidido (Irene, 23/11/2026: "sí, que se guarde")**: desmarcar el check funciona como en Medical Condition: si el niño tiene planes abiertos de este tipo se pide un motivo y se archivan; archivar el último plan de este tipo desmarca el check. Cada tipo mira solo su propio check y sus propios planes (un Medical Condition Plan no satisface el check de Individual Support, ni al revés).
- **SQL**: `migration_children_individual_support_flag.sql` (columna `children.has_individual_support_plan boolean not null default false`). **Pendiente de ejecutar por Irene** antes de abrir la app con este código. Al crear un niño el check se guarda con un `update` justo después del RPC `admin_create_child` (el RPC no tiene el parámetro). Sin el SQL, Safe Control y los avisos siguen funcionando sin este check, pero las listas de niños fallan al pedir la columna.
- **Código**: `kinds.ts` (`childMark` pasa de booleano a la columna del check), `child-link.ts`, `child-mark-field.tsx`, `medical-plan-alerts.ts`, `safe-outing/grid-rules.ts`. Sin probar en pantalla ni contra Supabase.

## Opción de Claude (provisional, a confirmar por Irene)
- **Formulario de riesgos propio** ("Individual Support"), para que el desplegable del plan no mezcle Allergy con Autism.
- **Arranque solo a mano**: New plan desde Care > Individual Support Plans (niño, necesidad de apoyo, formulario). (La parte "sin marca en la ficha del niño ni aviso de niño sin plan" quedó sustituida el 23/11/2026: ahora hay check; ver arriba.)
- **Cadena de firma del servicio compartida**: la cadena `medical_plan` de la educadora firma los dos tipos.
- **Campos adaptados** en el bloque "Information about the support need": mismas preguntas de Medical Condition con otro texto (por ejemplo "Situation or trigger / How the child reacts", "Is the child able to use their calming or support tools on their own?") y **dos preguntas más** que solo tiene este tipo (**Strengths and interests**, **What helps**), guardadas en el mismo jsonb (`condition_info`, sin columna nueva). El profesional pasa a ser "Specialist or therapist" y el plan del médico "Report or support plan from the professional" (copia o "Not applicable" con motivo, y fechas, como antes).
- **Textos de firma** propios de este tipo: el acuerdo del padre no habla de póster con foto ni de medicación; añade el consentimiento por escrito para compartir información con otros profesionales.
- **Niveles de riesgo y contenido de los tres formularios**: los redacté yo (riesgo inicial, sin contar las estrategias). **Pendiente de que Irene los revise** (contenido pedagógico y niveles).
- Los textos del historial antiguo y las frases de los avisos que cita el procedimiento siguen en inglés estándar.

## Pantalla de la educadora: mismo diseño que Medical Conditions (03/12/2026)
- **Decidido** (Irene, 03/12/2026: "el de support plan es prácticamente lo mismo"): la educadora de Koolanga ve Support Plans con el mismo diseño aprobado para Medical Conditions (`base-medical-condition.md`, "Pantalla de la educadora: rediseño de usabilidad"): lista con "Needs you" y tarjeta por niño, el plan como documento, solo propone cambios al texto de las estrategias (la coordinadora acepta) y firma al final. Una sola pantalla para los dos tipos, no una copia.
- **Opción de Claude**: en la tarjeta del niño y en el recuadro de arriba del documento, "Triggers / What to do" pasa a "Hard situations / What helps", y el recuadro rojo "In an emergency" pasa a un recuadro azul neutro **"Quick guide"** (Hard situations, Signs he needs support, What helps, Calming tools), porque no es una urgencia médica. En el documento, "About the condition" pasa a "About the support need" (con Strengths and interests y el informe del especialista) y "Minimisation plan" a **"Strategies"**. Boceto: `docs/mockups/koolanga-educator-support.html` (http://localhost:4317/koolanga-educator-support.html, arrancando "mockups").

## Pendiente
- Ejecutar `migration_individual_support_plans.sql` **antes** de abrir la app con este código (las consultas de los planes ya piden `plan_kind`).
- Probar en pantalla con educadora, padre, coordinadora y admin (no probado).
- Para cada servicio: duplicar y publicar para él un formulario "Individual Support" (ADHD, Autism, Additional Needs); sin ellos no se puede empezar un plan. Después, Services > Processes > Individual Support Plan: **Make its own copy** (servicios que ya existen) y **Generate the procedure**.
- Duplicar y publicar para cada servicio también el **SP communication plan** (sin él, el plan empieza con la comunicación vacía). Su nombre debe seguir empezando por "SP".
- Añadir o quitar **bloques** distintos a los cuatro de hoy (por ejemplo objetivos o reuniones con profesionales) es trabajo de código: se definirían por tipo en `kinds.ts` y guardarían su contenido en un sitio genérico.
- Si hace falta un icono propio para el menú (hoy `HandHelping`).
- **Tercer tipo del motor (23/11/2026)**: el Parent Requirement (Care > Parent Requirements) usa este mismo motor con un solo bloque; ver `base-parent-requirements.md`.

## NQSphere (10/12/2026, puesto al día el 16/12/2026)

Hilo "Care – Support Plans". **Estado: programado el 16/12/2026** (ver "Construido" y "Opciones que ha elegido Claude"). Lo que no está en "Decidido" sigue en Opción. Lo de arriba cuenta cómo se hizo en `riskcare`: es referencia, no el diseño de NQSphere.

**Cambio del 16/12/2026.** Irene pidió "plantillas para los diferentes tipos de plan, con un plan base que luego puede cambiar cuando se instancia" y que se mirara Medical Conditions. Mi primera propuesta (10/12) era un solo formulario con una pregunta "Type of support need" que traía las filas de partida. **Se sustituye por el modelo de Medical Conditions: marco + plantillas.** Motivo (el que ya dio Medical Conditions): un servicio que tiene su copia del formulario no recibe las filas nuevas o corregidas de la base; con una plantilla por tipo, cada una sigue el ciclo normal de los formularios.

### Decidido (Irene, 16/12/2026, en el chat)
- **El modelo marco + plantillas** (ADHD, Autism, Additional needs y las demás), con New plan "plantilla o en blanco": "sí".
- **El communication plan va dentro de cada plantilla** (como en Medical Conditions), no como plantilla aparte. Irene, 16/12/2026: "el communication plan está en cada plantilla".
- **El Service Admin puede crear plantillas nuevas** (por ejemplo "Speech and language"). Irene, 16/12/2026.
- **Check en la ficha del niño** ("Has individual support plan"), como se decidió el 23/11/2026. **No hay "Ask for a support plan"**. El check no crea el plan: el niño queda pendiente (aviso rojo a la coordinadora) hasta que alguien lo empieza; quitar el check pide motivo y archiva los planes de este tipo.
- **Quick guide para todos, y assistant y relief ven además el resto**: el recuadro azul "Quick guide" (lo más importante del niño, arriba del plan) lo ven todos los roles. El assistant y el relief ven también el plan entero, solo para leer (no firman ni cambian).
- **Nombre "Support Plans"** en el menú, en el botón del niño y en la hoja ("Support Plan"): "sí".
- **Fecha de renovación**: va en el propio documento, como una pregunta de fecha ("Renew this plan on") que caduca y aparece en el **Calendar** y en To do. Cuándo se propone la fecha y con cuántos meses es Opción (ver más abajo).


Boceto: http://localhost:4317/nqsphere-care-support-plans.html (`docs/mockups/nqsphere-care-support-plans.html`). Partes (`#`):
- Educadora: `#educator` (lista: "Needs you" y una tarjeta por niño con Hard situations / What helps) y `#read` (el plan para leer y firmar, con la tira de vida; puede proponer un cambio en una estrategia).
- Assistant o relief: `#assistant` (el plan entero, solo para leer; ver Decidido).
- Coordinadora: `#coordinator` (lista común, con la columna Missing, y el aviso rojo del niño que tiene el check y no tiene plan), `#new` (New plan: **plantilla o en blanco**, la educadora usa la misma ventana), `#prepare` (el plan en borrador: nota de la plantilla de la que salió, cajas de partes y la misma hoja, editable).
- Padre: `#parent` (rellena su parte; firma al final, como en Medical Conditions).
- Service Admin (Master Data > Forms): `#templates` (lista de plantillas, con "New template"), `#template` (editar una plantilla: sus estrategias y su communication plan), `#design` (el marco: preguntas) y `#design-plan` (quién hace qué, firmas, cuándo se cierra).
- Irene (Platform > Forms): `#platform` (las bases, "Duplicate for a service" y las copias de cada servicio).

### Lo común: el de Medical Conditions
La pantalla del plan, la lista, las cajas de partes, la hoja, las firmas, la propuesta de la educadora, el historial, Chat, To do, Calendar **y el modelo de plantillas** (marco + plantillas, ciclo de los formularios, "New plan: plantilla o en blanco", el plan se queda con su copia) son los de `base-medical-condition.md`, "NQSphere (10/12/2026, puesto al día el 16/12/2026)", y su boceto (`nqsphere-care-medical-conditions.html`). Aquí solo va lo propio de Support Plans. **Tira de vida del plan y columna "Missing"** (hecho / ahora / pendiente, con To do por cada pendiente): la misma pieza, más corta porque Support Plans no tiene Medication: Created and prepared → Parent reads and signs → Educator signs → Service signs (Approvals) → Closed. Está en `#read` y `#prepare`, y "Missing" en `#coordinator`.

### Lo que se queda de lo ya decidido en riskcare
- Mismo motor y misma pantalla que Medical Conditions (22/11/2026 y 03/12/2026).
- Un plan por necesidad de apoyo, siempre de un niño (22/11/2026).
- Tipos de partida: **ADHD**, **Autism** y **Additional Needs** (22/11/2026). Ahora son tres **plantillas**.
- Educadora (03/12/2026): recuadro azul **"Quick guide"** (no es una urgencia), "Hard situations / What helps" en las tarjetas, "About the support need" y **"Strategies"** en la hoja.
- El padre cambia General information y About the support need; el resto no (22/11/2026).
- Preguntas propias de este plan: **Strengths and interests** y **What helps** (22/11/2026). El informe del profesional se sube o se contesta "no lo tenemos" con un motivo.
- El acuerdo del padre: que lo lean el personal de relevo, los asistentes y los voluntarios, y que la información se comparta con otros profesionales solo con su consentimiento por escrito.
- El communication plan propio ("SP communication plan", 22/11/2026): sigue existiendo, ahora **dentro de cada plantilla** (sus 9 líneas Who / Will).

### El modelo: marco + plantillas (Opción, el de Medical Conditions)

**A. El marco "Support Plan"** (uno por servicio, tipo `Plan frame`): las cinco partes (General information, About the support need, Communication plan, Strategies, Signatures), sus preguntas, quién rellena cada parte, el orden de las firmas, cada cuántos meses se revisa, el título de la guía rápida y cuándo se cierra el plan (sin medicina: partes hechas y firmas). "Who does what" lo cambia solo Irene. La pregunta "Type of support need" **ya no existe**: el tipo es la plantilla de la que sale el plan.

**B. Las plantillas** (varias por servicio), una por tipo de necesidad: nombre, "para qué sirve", estrategias y communication plan. El Service Admin puede crear plantillas nuevas.
- Una por tipo. **ADHD** (19 filas), **Autism** (17) y **Additional needs** (17). Cada una lleva nombre, "para qué sirve" (lo ve quien elige) y las filas de la tabla de estrategias: riesgo, estrategia, quién y nivel. Un tipo nuevo ("Speech and language") es una plantilla nueva, sin tocar el marco.
- **El communication plan va dentro de cada plantilla** (decidido): 9 líneas "Who / Will" con `{child}` y `{service}`. Cada plantilla se edita una vez por servicio. Se acaba la regla del nombre que empieza por "SP".
- Ciclo de cada plantilla, el de todos los formularios: Irene crea la base en Platform > Forms → "Duplicate for a service" (Assigned) → la adapta → Publish → el Service Admin la cambia y la publica en Master Data > Forms. No hay asignar: publicar la deja disponible. Archive la quita de la lista; los planes ya hechos no cambian.

**C. El plan**, que nace de una plantilla (o en blanco) y se queda con su propia copia.
- **New plan**: niño, plantilla (las publicadas del servicio o **"Blank: no template"**) y nombre de la necesidad de apoyo (obligatorio). En blanco, la tabla de estrategias empieza vacía. El communication plan empieza con el del servicio.
- El plan recuerda de qué plantilla salió pero no depende de ella: cambiar la plantilla solo cambia los planes nuevos. Se puede cambiar, quitar o añadir filas en el plan.
- El nombre de la necesidad ("Speech and language delay") y el tipo ("Additional needs") se distinguen: el nombre lo escribe la coordinadora; el tipo es la plantilla. La lista enseña los dos.

### Lo que propongo hacer mejor que en riskcare (Opción, con pros y contras)

**1. Las preguntas de "About the support need" salen del marco, no del código.**
En `riskcare` eran las mismas preguntas de Medical Condition con otro texto (unos 40 textos en `kinds.ts`). Añadir un bloque nuevo, como objetivos o reuniones con profesionales, era trabajo de código (Pendiente del 22/11/2026). Ahora el servicio añade una sección "Goals" o "Meetings with professionals" en el marco.
- Pro: cada servicio pregunta lo que necesita y nadie tiene que programar.
- Contra: depende de la pieza "Table" del motor, que propone Medical Conditions.
- Lo que solo vale para un tipo (por ejemplo "Sensory profile" solo en Autism) ya no se hace con "Show only if" en un formulario único: o va en el marco para todos, o va como fila en la plantilla. Propongo el marco con las preguntas comunes y las filas por tipo en las plantillas. **Contra de este modelo**: una pregunta que solo tiene sentido en Autism sale también en ADHD (vacía). Si molesta, "Show only if" sobre la plantilla de origen del plan (Opción, no dibujada).



**2. El nivel del plan en la lista es el más alto de sus estrategias.**
La lista común tiene la columna Level. En Support Plans propongo que sea el nivel más alto de las filas de estrategias, calculado, sin pregunta aparte.
- Pro: no hay que escribir nada más.
- Contra: un plan con una sola fila "High" sale "High", aunque el resto sea bajo.

### Datos de ejemplo del boceto
Los niños de `base-bocetos.md` no tenían necesidades de apoyo. En el boceto:
- Emma White tiene Autism y su plan espera la firma de la educadora.
- Jack Taylor tiene ADHD, en borrador, con el padre Sam Taylor; nació de la plantilla ADHD.
- Noah Reid tiene Speech and language delay, de la plantilla Additional needs, con la renovación pendiente.
- Ava Smith tiene Autism, firmado.
- Leo Brown tiene el check en su ficha y no tiene plan: aviso rojo para la coordinadora.

Coordinadora: Helen Clark. Service Admin: Mary Ross. Los mismos que en el boceto de Medical Conditions. Plantillas del servicio: ADHD, Autism, Additional needs, Speech and language, Sensory processing, Emotional wellbeing and behaviour, Physical disability or mobility, Hearing or vision, Developmental delay, General, y el marco.

### Pendiente
- La pieza "Table" del motor de formularios (la propone y la dibuja Medical Conditions) y el tipo de formulario de plantilla (`care_template_*`; aquí `care_template_support` y el communication plan), que se acuerda con ese hilo.
- El contenido de las plantillas ADHD (19), Autism (17) y Additional needs (17), y las 9 líneas del communication plan (copiadas en cada una): **redactado el 16/12/2026 en `docs/plantillas-support-plans.md`**. Irene dijo el 16/12/2026 que no hace falta revisarlo ahora: es una base para personalizar. El documento trae además otras seis plantillas (Speech and language, Sensory processing, Emotional wellbeing and behaviour, Physical disability or mobility, Hearing or vision, Developmental delay) y General, y las preguntas de partida del marco. El nombre de la plantilla de ADHD, Autism y Additional needs se queda como en `riskcare`. Hay que pasarlos de las bases de `riskcare` a plantillas. Los redactó Claude el 22/11/2026 y **siguen pendientes de que Irene los revise** (contenido pedagógico y niveles). Las filas del boceto son un ejemplo corto.
- El texto que firma el padre (en el boceto, 4 frases resumidas de las 5 de `riskcare`).

### Preguntas para Irene
Las de la primera ronda, el communication plan y quién crea plantillas están contestadas (ver Decidido). Queda: revisar el contenido de las plantillas, cuando quieras.

### Probado y no probado (16/12/2026)
- Probado: el boceto en el servidor "mockups" a 1536 × 864, sin errores en la consola. Se abrieron todas las partes, con la tira de vida en `#read` y `#prepare` y la columna Missing (`#educator`, `#read`, `#assistant`, `#coordinator`, `#new`, `#prepare`, `#parent`, `#templates`, `#template`, `#design`, `#design-plan`, `#platform`). En `#new`, cambiar la plantilla (ADHD, Autism, Blank) cambia el texto de filas. De la primera ronda (10/12): barra de propuesta al escribir en una estrategia y el Yes/No de medicación del padre. Tras las respuestas de Irene (16/12/2026): se volvieron a abrir las 13 partes sin errores; `#assistant` enseña el plan entero y `#coordinator` el aviso rojo.
- No probado: en `#template` el cambio de plantilla solo compara filas; los botones Publish, Save, Send y Request no hacen nada; móvil ni impresión. No hay código: nada contra Supabase.

### Construido (16/12/2026; typecheck y lint limpios; probado en parte, ver abajo)
Irene, 16/12/2026: "en cuanto puedas codifica". Se usa la pieza común de los planes del niño (hilo Care – Medical Conditions: build).
- `lib/care-plans/kinds.ts`: entrada `support` (menú Support Plans, `/care/support-plans`, check `individual_support` de la ficha del niño, código `CARE.SUPPORT_PLANS`).
- `lib/care-plans/support-frame.ts`: el marco (formulario `plan_support`) con las cinco partes. Quick guide con las cuatro preguntas de About the support need (Hard situations, signs, What helps, Calming tools); título "Quick guide". Sin pasos de medicina: la pregunta de medicación es un Yes/No normal, el detalle va en un Medication form.
- `lib/care-plans/support-seed.ts`: diez plantillas generadas de `docs/plantillas-support-plans.md` (el documento es la fuente): ADHD, Autism, Additional needs, Speech and language, Sensory processing, Emotional wellbeing and behaviour, Physical disability or mobility, Hearing or vision, Developmental delay y General. Cada una lleva su communication plan (las mismas 9 líneas). Mientras no haya copias publicadas, se ofrecen estas (igual que Medical Conditions).
- Páginas: `app/(app)/care/support-plans/page.tsx` y `[id]/page.tsx`. Botón del niño "Support Plans" con enlace.
- **Hecho por la pieza común (16/12/2026)**: las tablas admiten `support`; assistant y relief leen el plan (solo lectura) si su rol tiene el código `CARE.SUPPORT_PLANS` (botón del niño con `forCare: true`); Calendar y To do de la renovación (`renew_on` y `review_on`, 30 días antes). La fecha de la pregunta "Renew this plan on" es la fecha de revisión del plan (una sola fecha en lista, Calendar y To do).
- **Añadido el 16/12/2026 (Irene: "quiero la sección Care terminada")**:
  - Quick guide azul (no es una urgencia); la tabla se llama "Strategies" en New plan, en las plantillas y en sus recuentos.
  - Aviso "Read only" para assistant y relief en el plan.
  - "Hard situations and how the child reacts" es una tabla (situación / cómo reacciona), como en `plantillas-support-plans.md`.
  - Informe del profesional: para mandar el plan a firmar hay que subirlo o escribir por qué no hay ("If there is no report, why").
  - Quitar el check de la ficha del niño archiva sus planes de apoyo abiertos con el motivo escrito (`lib/care-plans/need.ts`); la ventana lo avisa.
  - "Renew this plan on" se propone al crear el plan y otra vez al abrir la revisión de un plan caducado.
- **SQL**: Support Plans no tiene SQL propio. Usa el común de los planes del niño. El código `CARE.SUPPORT_PLANS` se da a cada rol en Platform > Roles (Educator, Coordinator, Parent, Assistant, Relief).
- **Probado en la app (16/12/2026, como Service Admin)**: lista con "Support need" y "Next check"; New plan con las diez plantillas y "Blank"; plan de prueba "TEST ADHD" de Alicia Solino (19 estrategias y 9 líneas de comunicación); editar y guardar, también la tabla "Hard situations" y el motivo sin informe; "Update to the current design" trae las preguntas nuevas; Quick guide en azul; la fecha de renovación cambiada en el plan sale en la lista; las diez plantillas en Master Data > Forms > Plan templates.
- **No probado**: enviar y firmar (ni la exigencia del informe ni el texto en la ventana de firma); revisar un plan caducado; quitar el check de la ficha; la vista de educadora, assistant, relief y padre; el aviso del niño con el check y sin plan; crear o editar una plantilla; To do; imprimir; móvil.
- **Arreglado y comprobado en pantalla (16/12/2026)**: "Update to the current design" ya no sigue saliendo después de pulsarlo (hilo Medical Conditions: build), y la guía rápida de Support Plans sale en azul también en la ficha del niño.

### Opciones que ha elegido Claude (16/12/2026; para revisar al probar)
1. **La fecha de renovación se propone al crear el plan**, a 12 meses (configurable en "Who does what"), no al firmarlo. Motivo: la fecha va dentro de lo que se firma y un plan firmado no se puede cambiar. Se puede modificar antes de mandarlo.
2. **Quitar el check archiva los planes; archivar un plan no quita el check.** El niño queda otra vez como "necesita plan". Contra: si ya no lo necesita, hay que quitar el check (que es lo que archiva).
3. **Informe o motivo**: se exige al mandar a firmar, no al guardar el borrador.
4. **Quick guide azul** y la palabra **"Strategies"** en lugar de "Risk minimisation plan" (la columna sigue llamándose "Risk", la de la tabla común).
5. **Texto de la firma**: las cuatro frases y la casilla.

- **Niveles de riesgo (Decidido, Irene, 22/12/2026)**: todas las filas de las plantillas salen ya con nivel y se puede cambiar. Los valores son Opción de Claude (ver `plantillas-support-plans.md`). Solo afecta a los planes nuevos.
- **Borrar o archivar (Decidido, Irene, 22/12/2026: "se debe comportar como medical condition plan")**: sin ninguna firma se puede borrar (botón Delete); si se firmó, solo se archiva. Ya lo hacía la pieza común desde el 20/12/2026.
- **22/12/2026 (Opción)**: primera pregunta de "About the support need": "What support does the child need?" (obligatoria y en la Quick guide; lo pidió Irene). "Renew this plan on" pasa al final de "Strategies". En los planes, cada respuesta escrita va en su cuadro, como las tablas. En "Communication plan" ya no sale la cabecera "Will" suelta.
- **Fechas (Irene, 22/12/2026: "deben aparecer las dos fechas")**: creación y renovación en la lista (columnas "Created" y "Renewal"), arriba del plan y en las tarjetas de padre y educadora. Lista y plan los hizo el hilo Medical Conditions en la pieza común; las tarjetas, este hilo.
- **Impresión (Irene, 22/12/2026: "con el mismo diseño")**: la hoja impresa de los formularios (`lib/forms/print-html.ts`) usa el diseño de la pantalla: secciones en tarjeta con el color del área, preguntas encima de la respuesta, tablas en su cuadro y, en los planes, cada respuesta escrita en el suyo.

- **Fechas de los documentos (Irene, 23/12/2026)**: la fecha de renovación de un informe o plan del médico se pide junto al fichero al subirlo (obligatoria si hay fichero) y se ve además en "Dates", sin poder cambiarla allí. Vale para Support Plans ("New report due on") y Medical Conditions.

- **Documento firmado (Decidido, Irene, 23/12/2026)**: no se modifica; se archiva y se copia. Ver `base-documentos-firmados.md`.

- **Plan necesario sin firmar (Decidido, Irene, 23/12/2026)**: si el niño tiene marcada la necesidad y no hay plan firmado en vigor, sale en rojo en To do para la educadora y todas las coordinadoras hasta que se firme, aunque ya exista un borrador. Sustituye, para este caso, al aviso gris del 21-22/12.
