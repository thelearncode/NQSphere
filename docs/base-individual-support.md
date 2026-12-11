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

## NQSphere (10/12/2026)

Hilo "Care – Support Plans". **Estado: todo en Opción** (propuesta de Claude). No se programa nada hasta que Irene apruebe el boceto. Lo de arriba cuenta cómo se hizo en `riskcare`: es referencia, no el diseño de NQSphere.

Boceto: http://localhost:4317/nqsphere-care-support-plans.html (`docs/mockups/nqsphere-care-support-plans.html`). Partes:
- Educadora: `#educator` (lista: "Needs you" y una tarjeta por niño con Hard situations / What helps), `#read` (el plan para leer y firmar; puede proponer un cambio en una estrategia), `#ask` (pedir un plan para un niño).
- Assistant o relief: `#assistant` (solo la guía rápida; es una propuesta, ver punto 4).
- Coordinadora: `#coordinator` (lista común de todos los planes y las peticiones de las educadoras), `#new` (ventana New plan), `#prepare` (el plan en borrador: cajas de partes arriba y la misma hoja, editable).
- Padre: `#parent` (rellena su parte; firma al final, como en Medical Conditions).
- Diseño por servicio: `#design` (preguntas y filas de partida de las estrategias) y `#design-plan` (quién hace qué y firmas).

### Lo común: el de Medical Conditions
La pantalla del plan, la lista, las cajas de partes, la hoja, las firmas, la propuesta de la educadora, el historial, Chat, To do y Calendar son los de `base-medical-condition.md`, "NQSphere (10/12/2026)", y su boceto (`nqsphere-care-medical-conditions.html`). El boceto de Support Plans copia su estructura y su estilo (lo dibujé primero solo con `base-care.md` y lo rehíce cuando apareció el de Medical Conditions). Medical Conditions aceptó las cuatro propuestas de este hilo sobre lo común: un formulario por tipo de plan con una pregunta de tipo que trae filas de partida, el communication plan como sección, la marca "Quick guide" y todo el contenido en el formulario. Aquí solo va lo propio de Support Plans.

### Lo que se queda de lo ya decidido en riskcare
- Mismo motor y misma pantalla que Medical Conditions (22/11/2026 y 03/12/2026).
- Un plan por necesidad de apoyo, siempre de un niño (22/11/2026).
- Tipos de partida: **ADHD**, **Autism** y **Additional Needs** (22/11/2026).
- Educadora (03/12/2026): recuadro azul **"Quick guide"** (no es una urgencia), "Hard situations / What helps" en las tarjetas, "About the support need" y **"Strategies"** en la hoja.
- El padre cambia General information y About the support need; el resto no (22/11/2026).
- Preguntas propias de este tipo: **Strengths and interests** y **What helps** (22/11/2026). El informe del profesional se sube o se contesta "no lo tenemos" con un motivo.
- El acuerdo del padre: que lo lean el personal de relevo, los asistentes y los voluntarios, y que la información se comparta con otros profesionales solo con su consentimiento por escrito.
- El communication plan propio ("SP communication plan", 22/11/2026): sigue existiendo, pero como sección del diseño de Support Plans (ver punto 1).

### Lo que propongo hacer mejor que en riskcare (Opción, con pros y contras)

**1. Un solo diseño "Support Plan" por servicio, no cuatro formularios.**
En `riskcare` había tres formularios de riesgos (ADHD, Autism, Additional Needs). El communication plan era un cuarto formulario, que el plan encontraba porque **su nombre empezaba por "SP"**. Si alguien le cambiaba el nombre, el plan dejaba de encontrarlo.
Ahora **"Type of support need"** es una pregunta con candado (elegir una). Cada respuesta trae sus **filas de partida** de la tabla de estrategias. Lo que solo vale para un tipo se hace con "Show only if". Por ejemplo, "Sensory profile" solo sale en Autism.
- Pro: el communication plan, la información general y lo que se firma se escriben una vez, no tres. Un tipo nuevo, por ejemplo "Speech and language", es una respuesta más con sus filas, sin formulario nuevo. Desaparece la regla del nombre "SP".
- Contra: el diseño es más largo, porque lleva las filas de los tres tipos. El diseñador enseña las de un tipo cada vez.
- Cambia lo de `riskcare`: la coordinadora ya no elige un formulario al crear el plan, sino el **tipo de necesidad**.

**2. Las preguntas de "About the support need" salen del diseño, no del código.**
En `riskcare` eran las mismas preguntas de Medical Condition con otro texto (unos 40 textos en `kinds.ts`). Añadir un bloque nuevo, como objetivos o reuniones con profesionales, era trabajo de código (Pendiente del 22/11/2026). Ahora el servicio añade una sección "Goals" o "Meetings with professionals" desde el diseño.
- Pro: cada servicio pregunta lo que necesita y nadie tiene que programar.
- Contra: depende de la pieza "Table" del motor, que propone Medical Conditions (para "Hard situations", los profesionales, el communication plan y las estrategias).

**3. Sin check en la ficha del niño: la educadora pide el plan ("Ask for a support plan").**
⚠️ **Esto contradice lo Decidido por Irene el 23/11/2026** en `riskcare` ("hay que añadir en los check individual support plan"). Lo propongo porque `base-care.md` dice "sin check que lo dispare", pero **lo decide Irene**.
- Cómo funciona: la educadora escribe qué ha notado y si lo ha hablado con la familia. La petición llega al To do de la coordinadora, que pulsa "Start the plan" o "Not needed" (con un motivo). En la lista de la coordinadora sale como aviso azul. El padre también podría pedirlo desde su portal (no está dibujado).
- Pro:
  - Una necesidad de apoyo no es como una condición médica: muchas veces no hay diagnóstico y la familia tiene que estar de acuerdo antes de empezar. Un check que marca al niño como "pendiente", en rojo, se adelanta a esa conversación.
  - La petición lleva lo que ha visto la educadora, y eso le sirve a la coordinadora para hablar con la familia.
- Contra:
  - No sale la celda roja en Safe Control ni el icono del niño en las listas.
  - Si nadie lo pide, nada avisa.
  - Es una pieza pequeña más: una petición con texto, que se apoya en To do.
- Si Irene prefiere el check: es la misma regla que Medical Conditions (el check no crea el plan; el niño queda pendiente hasta que alguien lo empieza; quitar el check pide motivo y archiva los planes de este tipo). El botón "Ask" sobra.

**4. Assistant y relief ven la guía rápida (solo eso).**
Hoy (05/12/2026) un assistant o un relief solo ve la ficha, Medical Conditions y Medication del niño (`lib/children/buttons.ts`, `forCare`). Pero el padre, al firmar, autoriza que el personal de relevo lea el plan. Y la estrategia más repetida es "read the quick guide with every relief educator".
- Propuesta: el assistant y el relief ven **solo la guía rápida** de Support Plans, en la ficha del niño y en "What you need to know". No ven el diagnóstico, los informes, las firmas ni la tabla de estrategias.
- Pro: cuidan al niño igual que la educadora, y la app cumple lo que el padre ha autorizado.
- Contra: cambia lo decidido el 05/12/2026, y se enseña información sensible a más personas (aunque sea poca).

**5. El nivel del plan en la lista es el más alto de sus estrategias.**
La lista común tiene la columna Level. En Support Plans propongo que sea el nivel más alto de las filas de estrategias, calculado, sin pregunta aparte.
- Pro: no hay que escribir nada más.
- Contra: un plan con una sola fila "High" sale "High", aunque el resto sea bajo.

### Datos de ejemplo del boceto
Los niños de `base-bocetos.md` no tenían necesidades de apoyo. En el boceto:
- Emma White tiene Autism y su plan espera la firma de la educadora.
- Jack Taylor tiene ADHD, en borrador, con el padre Sam Taylor.
- Noah Reid tiene Speech and language delay, del tipo Additional needs, con la renovación pendiente.
- Ava Smith tiene Autism, firmado.
- Para Leo Brown, Sarah pide un plan.

Coordinadora: Helen Clark. Service Admin: Mary Ross. Los mismos que en el boceto de Medical Conditions.

### Pendiente
- La pieza "Table" del motor de formularios (la propone y la dibuja Medical Conditions).
- El contenido de las filas de partida de ADHD (19), Autism (17) y Additional Needs (17), y las líneas del SP communication plan. Hay que pasarlos de las bases de `riskcare` al diseño nuevo. Los redactó Claude el 22/11/2026 y **siguen pendientes de que Irene los revise** (contenido pedagógico y niveles).
- El texto que firma el padre (en el boceto, 4 frases resumidas de las 5 de `riskcare`).
- Si el padre puede pedir un plan desde su portal (punto 3). No está dibujado.

### Preguntas para Irene
1. ¿Check en la ficha del niño (lo decidido el 23/11/2026) o "Ask for a support plan" sin check (punto 3)?
2. ¿El assistant y el relief ven la guía rápida de Support Plans (punto 4)?
3. ¿Mismo nombre en todas partes? El menú se llama "Support Plans", pero el botón del niño se llama "Individual Support" (`lib/children/buttons.ts`) y en `riskcare` era "Individual Support Plans". Propongo **"Support Plans"** en el menú, en el botón y en la hoja ("Support Plan").
4. ¿Revisión cada 12 meses, como Medical Conditions, o más a menudo (por ejemplo 6), porque un niño pequeño con apoyo cambia rápido? Se cambia en "Who does what", por servicio.
5. ¿Te parece bien que la coordinadora elija el **tipo de necesidad** al crear el plan, en vez de un formulario (punto 1)?
