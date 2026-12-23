# Reglas de los planes por servicio: quién los empieza, quién los aprueba y quién los firma

Creado: 19/12/2026 (hilo GENERAL). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Afecta a los planes del niño que usan el mismo motor (`lib/care-plans`): Medical Conditions, Support Plans, Parent Requirements y Court Order. Risk Assessments entraría con la misma pieza cuando se haga.

## Decidido (Irene, 19/12/2026)

- **Lo decide cada servicio, para cada tipo de documento** (Irene: "que el admin del servicio decida qué documentos puede crear la educadora directamente o pasa antes por un coordinador"). Dos ajustes distintos, que no se mezclan:
  1. **Quién lo empieza y si hay aprobación.** Tres casos: solo la coordinadora lo empieza (la educadora se lo pide); la educadora lo escribe y **llega a la coordinadora, que lo aprueba antes de pasar a firmas**; o la educadora lo escribe y pasa directo a firmas.
  2. **Quién firma la última versión.** Servicio, padre y educadora: el servicio decide cuántas firmas y de quién.
- **Aprobar no es lo mismo que firmar.** Aunque lo cree la coordinadora (sin aprobación, porque nadie se aprueba a sí mismo), el padre y la educadora firman igual si el servicio lo pide.
- **Sin mínimos puestos por Irene** (Irene: "lo decidirá el servicio, y deberá ponerlo como fijo"): el servicio puede quitar cualquier firma, también la del padre. Claude avisó de que, sin la firma del padre, la familia nunca firma; Irene mantiene que lo decide el servicio.

- **Aprobar y firmar de una vez** (Irene, 19/12/2026: "Sí, confirmado"): si la educadora lo escribe, hay aprobación y Service está marcada, la coordinadora aprueba y firma (dibujo) en el mismo paso, como el acuerdo de Growth Plan (`growth_decide_agreement`). La firma del servicio sale **primera** en la tira del plan. Si no hay aprobación (lo escribió la coordinadora o está desmarcada), la firma del servicio sigue **al final**, como hoy. Con Service sin marcar, aprobar es un clic, sin dibujo.

## Opción (Claude, 19/12/2026), a confirmar

- **Pantalla**: una lista en Master Data (`data-list`), una fila por documento. Columnas: "Who can start it" (desplegable: "Coordinator only" o "Educator or coordinator"; la coordinadora siempre puede, Irene 19/12/2026: "educator can start no significa que solo ella"), "Coordinator approves" (solo si empieza la educadora), y las casillas Parent, Educator y Service (la coordinadora).
- **Sin ninguna fila guardada, todo sigue como hoy**: `coordinatorStarts` (solo Court Order) y las firmas del diseño (padre, educadora y servicio; en Parent Requirements, padre y educadora). El servicio solo guarda lo que cambia.
- **Avisos, no bloqueos**: si el servicio quita la firma del padre (o todas), la pantalla avisa ("the family will not sign this document"), pero lo deja hacer.
- **Aprobación con la pieza común Approvals**: un tipo nuevo `care_plan` (`decidesOnRecord`, decide su coordinadora o el Service Admin, `subject_id` = la educadora). Pedir cambios devuelve el plan a la educadora con el comentario; Reject no se ofrece en los planes. Mientras espera, la educadora no edita, como con el plan en firmas.
- **Cada versión nueva** se aprueba y se firma otra vez (las firmas ya guardan el número de versión). Una versión nueva usa los ajustes del servicio de ese momento. Los planes ya creados no cambian: cada uno guarda su copia del diseño (`frame`).
- **Parent Requirements**: la casilla "The coordinator signs too, last" del diseño desaparece (es Service). Si Educator está desmarcada y la educadora lo escribe, lo envía sin firmar.
- **Piezas que cambian**: `lib/care-plans/kinds.ts` (`coordinatorStarts`), `model.ts` (`lifeSteps`, `pendingFor`), `plan-view.tsx`, `requirement-view.tsx`, `requirement-actions.ts` (`signersFor`) y el panel "Who does what" del diseñador de formularios.
- **SQL en el chat** (cuando se haga): tabla de reglas por servicio y tipo; el tipo `care_plan` y su disparador; y que `care_plan_send` rechace enviar sin aprobación cuando la regla la pide. Claude no ve las funciones `care_plan_send` y `care_plan_sign`: si comprueban por su cuenta quién firma, también hay que cambiarlas.

## Hecho (Claude, 19/12/2026): quién empieza y quién firma. Sin probar en pantalla

Typecheck y lint limpios. SQL dado en el chat (tabla `care_plan_rules`, cadena `MASTER_DATA.PLAN_RULES` para el Service Admin). **Falta ejecutarlo** y probar con personas de cada rol.
- **Pantalla** Master Data → **Plan rules** (`/master-data/plan-rules`, `components/care-plans/plan-rules-screen.tsx`), como el boceto, con la columna "Coordinator approves first" (solo si empieza la educadora; ver más abajo). "Who can start it", Parent, Educator y Coordinator signs, la tira "qué pasa", los avisos y "Back to the standard rules". Solo se guarda lo que difiere del estándar: una fila igual al estándar se borra, así el servicio sigue los cambios del diseño y del código.
- **Se leen en el servidor** (`lib/care-plans/rules-read.ts`, `rulesFor`), con la clave de servicio: la tabla tiene RLS sin políticas, nadie la lee desde el navegador. Sin la tabla o sin fila, valen los valores de antes.
- **Dónde se aplican**: `createPlan` (quién empieza y las firmas del plan nuevo), lista de planes (a quién se ofrece "New plan"), To do ("needs a plan and has none"), Parent Requirements (quién empieza, y si firma la coordinadora). Una **versión nueva** (`changePlan`) y "Update to the current design" toman las firmas de las reglas de ese día; el diseño del plan no cambia.
- **Desviaciones del boceto**, que Claude decidió al programar (**Opción**):
  - **Hay que marcar al menos una firma.** No dejo guardar sin ninguna: no he visto cómo cierra un plan la base de datos si no firma nadie.
  - **Parent Requirements: Parent y Educator quedan siempre marcadas** y solo cambia Coordinator. La hoja está hecha para dos firmas y quien la escribe firma al enviarla (decidido el 16/12). Para quitarlas hay que repensar esa hoja.
  - **La base de datos no comprueba quién empieza**, igual que pasaba con `coordinatorStarts`: lo comprueba la app. Las firmas sí van en el diseño de cada plan (`frame`), que las funciones ya leen.
- **Sin cambiar**: el panel "Who does what" del diseñador sigue siendo de Irene y fija el orden de las firmas y el valor de partida.

## Hecho (Claude, 19/12/2026): la aprobación de la coordinadora y "aprobar y firmar de una vez". Sin probar en pantalla

Programado con las funciones `care_plan_send`, `care_plan_sign`, `care_plan_withdraw`, `care_plan_change` y `growth_decide_agreement` que Irene pegó. Typecheck y lint limpios. **SQL dado en el chat; falta ejecutarlo.** Decisiones que Claude tomó al programar (**Opción**):
- **Qué plan lleva aprobación**: el que **empieza la educadora**, en un servicio con "Coordinator approves first" marcada. Se guarda en el propio plan (`frame.plan.approval`), con las reglas de ese día. Lo que escribe la coordinadora no se aprueba. Parent Requirements no tiene aprobación (su hoja es otra: quien la escribe la firma al enviarla).
- **No hay estado nuevo del plan.** Sigue siendo `draft` mientras la coordinadora decide; una columna nueva `care_plans.approval` vale `asked` o vacío. Así no cambia el CHECK de `status` ni ninguna pantalla que ya lo usa.
- **Pasos**: la educadora pulsa **Send for approval** (`care_plan_ask_approval`, que crea la petición en Approvals, tipo `plan_<kind>`, `subject_id` = la educadora). Mientras espera no edita y puede **Take it back** (`care_plan_unask`). La coordinadora (acceso "edit" al niño) pulsa **Approve** o **Approve and sign** desde el plan (`care_plan_decide`): aprueba, pasa a "Waiting for signatures" y, si el servicio firma, dibuja su firma en el mismo paso (es la primera: `care_plan_sign` ya exige el orden de `frame.plan.signers`). **Request changes** devuelve el plan a la educadora con el comentario, que ve en un aviso amarillo y en el History.
- **Solo se decide desde el plan**: un disparador sobre `approval_requests` rechaza cualquier otra forma de decidir o retirar estas peticiones (igual que `growth_agreement`). En Approvals, Review abre el plan.
- **`care_plan_send` rechaza** enviar un plan con aprobación: ni la coordinadora lo manda directo, tiene que aprobarlo (si no, la firma del servicio, que va primera, quedaría sin dar).
- **En la tira del plan** aparece el paso "Coordinator approves" (o "approves and signs", con su firma primera). En To do: la educadora ve "Send the plan for approval"; la coordinadora, "Approve the plan" / "Approve and sign the plan" (y la petición también sale en Approvals).
- **No comprueba la base de datos** que la educadora no edite mientras espera (lo hace la app; Claude no ha visto `care_plans_guard`).
- **Limitaciones conocidas**: archivar un plan que espera aprobación deja la petición abierta en Approvals; la coordinadora solo aprueba si la educadora ya lo envió (no aprueba un borrador por su cuenta).

## Pendiente

- **Boceto aprobado (Decidido, Irene, 19/12/2026: "Lo apruebo")**, con "Who can start it" como desplegable. Con él quedan decididas la pantalla (lista de ajustes con la tira "qué pasa" y los avisos), la vista de la educadora, la de aprobar y firmar y el To do. Siguen como Opción el resto de puntos de este apartado (tabla, `care_plan`, SQL) y el nombre de la entrada. Boceto: `docs/mockups/nqsphere-plan-rules.html` (http://localhost:4317/nqsphere-plan-rules.html; partes `#list`, `#educator`, `#approve`, `#approve-plain`, `#todo`). Entrada nueva **"Plan rules"** en Master Data, junto a Forms (el nombre está por decidir). Muestra la lista de ajustes con la tira "qué pasa" (si lo escribe la educadora / si lo escribe la coordinadora), los avisos, la pantalla de la educadora, la de aprobar y firmar (con y sin firma del servicio) y el To do. Los valores del boceto son un ejemplo de servicio que ha cambiado reglas.
- Nombre de la entrada del menú: "Plan rules" (propuesta). "Documents" ya existe para los documentos del equipo.
- Quién puede reabrir un plan firmado (Claude no lo ha comprobado) y qué pasa con "Suggest a change" de la educadora cuando hay aprobación.
- Noticeboard tiene la misma pregunta abierta (`base-updates.md`, "Quién puede publicar"): esta pieza podría servirle. No se toca hasta que Irene lo diga.

## La educadora y los cambios (23/12/2026). Vale para todos los planes del niño

**Decidido** (Irene, 23/12/2026):
- Con **Coordinator only**, la educadora **solo lee y firma** ("Solo leer y firmar"). No edita, no devuelve a borrador, no envía, no copia, no archiva ni borra. Puede sugerir cambios.
- Donde sí puede cambiarlo, lo cambia, lo firma y llega al resto para firmar.
- Si alguien lo cambia y había firmas, las firmas se limpian y hay que volver a firmar.
- Quien vuelve a firmar ve qué cambió (Irene: "sería perfecto").

Hecho por Claude, sin probar en pantalla. "Coordinator only" se mira con las reglas de hoy, también en planes ya empezados (**Opción**). Lo comprueba la app, no la base de datos. Lo que cambió tras devolver a borrador necesita el SQL del 23/12 dado en el chat (**falta ejecutarlo**).

**Decidido** (Irene, 23/12/2026: "Sí, ella primero"): si la educadora cambió el plan (devuelto a borrador tras haber firmas, o copia de uno firmado) y lo envía ella, **firma primero** y después los demás; el padre recibe el aviso cuando le toca. En ese caso el padre no rellena su parte: firma o devuelve. La primera versión y lo que envía la coordinadora siguen el orden de siempre (**Opción** de Claude). Con aprobación de la coordinadora no cambia: ella aprueba y firma antes.

**Pendiente**: cambiar la fecha de renovación mientras está en firmas no limpia firmas (así se decidió antes, el mismo día).
