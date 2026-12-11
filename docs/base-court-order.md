# base-court-order — Care > Court Order (plan del niño con orden judicial o plan de crianza)

Creado: 30/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 30/11/2026, en el chat)
- El Court Order se implementa **como Medical Condition Plan e Individual Support Plan** (mismo motor de planes, `lib/medical-plan`).
- Hay que crear **un minimisation plan para el tipo Court Order** (un padre no puede estar cerca de la familia) y **otro para un Parental Order** (más ligero: los padres alternan días de recogida). El Word de partida es el de `C:\Borrar\20260715 dd-  .docx` (plantilla vacía con las filas del Parental Order de Jonas); el Court Order sale del Word de Koa (`Downloads\Koa_Pomare_Hughes_Court_Order_Minimisation_Plan.docx`).
- Se crea **el formulario** que Irene asigna al servicio y que **cada servicio puede cambiar** (base en el Master, Duplicate y Publish, como los demás formularios).
- **Firmas al final**: el **padre responsable del niño en el sistema** (si el maestro trae dos, se elige uno, **como en Medical Condition**), la **educadora** y el **servicio**.
- El workflow se gestiona **como el resto** (Services > servicio > Processes); **desde ahí se crea el procedimiento informativo** (Governance > Procedures).
- **Sustituir lo que ya había**: el Risk Assessment "Court order or parenting plan" (Irene: "sustitúyelo si eso ya estaba hecho").
- **El otro padre NO puede ver el plan** (Irene, 30/11/2026: "Sí, así"; a diferencia de Medical Condition, donde lo lee): la persona a la que va la orden puede ser uno de los padres y el plan contiene las medidas de seguridad. Solo el padre elegido lo ve en el portal y recibe avisos y emails. Riesgo conocido: si el elegido es la persona restringida, ve las estrategias.

## Opción de Claude (provisional, pendiente de que Irene la confirme; las tres se preguntaron en el chat y no se contestaron, se construyó la recomendada)
- **Un solo menú, dos formularios**: Care > **Court Order** (un solo check del niño "Has court order or parenting plan", una sola línea en Safe Control, un solo flujo). Al crear el plan la educadora elige el formulario **Court Order** o **Parental Order** (como ADHD / Autism / Additional Needs en Individual Support).
- **La cabecera del Word vive dentro del formulario** (no en el código): tipo de orden, fecha, fecha de fin, personas con restricciones, personas autorizadas a recoger, resumen de restricciones, notas y "¿tiene el servicio copia de la orden?". Más los párrafos del texto que se firma. Educadora, niño, padres y fechas salen del sistema.
- **Activity + Risk + Potential injury van juntos en la columna Risk** de cada fila ("Activity: ... Risk: ... Potential injury: ..."), con el nivel de riesgo (matriz ACECQA) y la estrategia de la educadora. Sin columnas nuevas (no se toca Medical Condition ni Individual Support). Límite de 300 caracteres por riesgo.
- **Dos pasos**: "About the order" (preguntas del formulario) y "Minimisation plan" (filas del formulario, que la educadora puede cambiar); el segundo empieza cuando el primero está completado. Flujo base: los dos los hacen educadora, coordinadora o admin (**el padre no rellena, lee y firma**). Firmas: padre, educadora, servicio (cadena `medical_plan`). Irene lo cambia por servicio en Processes como los otros.
- El padre elegido se marca con un **radio en la ventana "New plan"** (igual que Parent Requirement; no hay paso 1).
- **No hay envío automático a firmar** al completar el último paso (Parent Requirement sí): la educadora lee el pack y pulsa "Send for signatures".
- Sin comunicación, sin copia del médico ni fecha del médico. Revisión anual (creación + 12 meses) en calendario y avisos AL-E34.
- **Formularios base del Master** (SQL `migration_court_order_plans.sql`): "Court Order" (8 preguntas, 3 párrafos, 17 filas) y "Parental Order" (8 preguntas, 3 párrafos, 11 filas), escritos por Claude a partir de los dos Word, generalizados (sin nombres: `{child}`). **Niveles y textos por revisar por Irene.**

## Construido (30/11/2026; solo tsc y eslint; sin probar en pantalla ni contra Supabase)
- `lib/question-forms/court-order.ts` (tipo de formulario `court_order_plan`, etiqueta "Court Order": preguntas + texto firmado + filas en un solo array), `lib/question-forms/kinds.ts`, `minimisation.ts` (las filas ignoran los items con `kind`), editor `components/question-forms/requirement-form-modal.tsx` (`kind="court_order_plan"`, con la sección de riesgos), `app/dashboard/admin/service-data/court-forms-actions.ts`, Master Data > Forms y Service Data > Forms.
- `lib/medical-plan/kinds.ts`: cuarto tipo `court_order` (slug `court-order`, check del niño `has_court_order_or_parenting_plan`, bloques `condition` y `minimisation`, `formHasRows`, `otherParentSees: false`, `allParentsOnSheet`, turnos base propios). `flow.ts` (`baseFill`, `baseRequired`), `server.ts` (el formulario da también las filas; elegir formulario las reemplaza; privacidad del otro padre en `visibleRow`, `loadRows`, destinatarios de mensajes; sin envío automático), `procedure.ts` (procedimiento propio), `lib/processes/flows.ts` (tarjeta en Services > Processes).
- Pantallas: `medical-plan-screen.tsx` (ayuda), `plan-paper.tsx` (cabecera con todos los padres; "Review on"), `plan-list.tsx`, `plan-view.tsx`.
- Niño: `child-link.ts` (al desmarcar se pide motivo y se archivan los planes **y** los RA antiguos abiertos), botón de la barra del niño y columna de la lista abren `m/court-order?child=`, portal del padre (`parent-menu.ts`, `child-access.ts`, `tab-counts.ts`, `layout.tsx`).
- Safe Control (`grid-rules.ts`, `grid.ts`): la línea Court order toma el estado del plan; rojo si hay marca y ni plan ni RA histórico.
- Avisos: `catalog.ts` (variante `court` de AL-E33, C02, C03, P05, P06), `medical-plan-alerts.ts` (AL-E33 también para este tipo).
- **Sustituye al RA**: la plantilla (starter) "Court order or parenting plan" se **borra** de `lib/ra-template/starters.ts`; el tipo `court_order_parenting_plan` queda **retirado** (`retired-types.ts`: nadie crea plantillas nuevas, los RA ya hechos y sus plantillas siguen como histórico) y **ya no es obligatorio** por el check del niño (`child-flag-rules.ts`, `children-pending-signatures.ts`): el aviso AL-E23 ya no sale.

## Ficheros de la orden (30/11/2026; solo tsc y eslint; sin probar en pantalla ni contra Supabase; no hace falta SQL)
**Decidido** (Irene, 30/11/2026: "se debe poder subir los ficheros que haya de la orden").
- En el paso **About the order** aparece la sección **Copies of the order** (fotos JPG/PNG/WebP y PDF), debajo de las preguntas y antes de los botones. Reutiliza lo del plan médico (`medical_plan_files`, bucket `MP_FILE_BUCKET`, `addMedicalPlanFile` / `removeMedicalPlanFile`): mismos límites y mismo historial ("file added / removed").
- **Opción de Claude** (provisional): los ficheros **no son obligatorios** y **no forman parte de lo que se firma** (añadir o quitar uno no retira firmas, como la copia del plan del médico). Los **sube y borra el personal** (educadora, coordinadora, admin; también con el plan enviado a firmas); el **padre elegido solo los abre** (el servidor lo rechaza si un padre intenta añadir o borrar). La hoja impresa del pack lista los nombres de los ficheros.

## Pantalla de la educadora: rediseño de usabilidad (03/12/2026, menú básico de Koolanga)

**Estado: Opción** (boceto de Claude, pendiente de que Irene lo apruebe). Mismo lenguaje que Medical Conditions (`base-medical-condition.md`): sin workflow, lista y plan como documento, solo propone cambios al texto de las estrategias y firma al final. Boceto: `docs/mockups/koolanga-educator-court-order.html` (http://localhost:4317/koolanga-educator-court-order.html, arrancando "mockups"; `#plan` abre el plan).
- **Lo que la educadora necesita de verdad es saber quién puede recoger al niño y quién no.** Por eso:
  - **Tarjeta por niño**: tipo (Court order en rojo, Parenting plan en gris), **Can collect** (verde) y **Must not collect** (rojo), estado y "Open plan".
  - **Parenting plan con días alternos**: la tarjeta dice **quién recoge hoy** ("Today (Thursday): Peter collects").
  - **Recuadro rojo "At pick-up"** al principio de la hoja: quién puede recoger (con teléfono), quién no (nombre, relación, fecha de fin de la orden y **foto**: Decidido, Irene, 03/12/2026: "sí foto"; corrige un "sin foto" anterior del mismo día que fue un error) y **qué hacer si aparece** ("Do not release Koa... Call 000, then the mother and the coordinator").
- Etiqueta **Confidential** en la lista y en el plan ("only you, the coordinator and one parent see this"), porque el otro padre no lo ve (Decidido, 30/11/2026).
- Secciones de la hoja: At pick-up, 1 About the order (con la copia de la orden), 2 Minimisation plan, 3 Signatures (padre, educadora, servicio).
- **Opción de Claude** sobre la foto (es un dato muy sensible): la sube solo la coordinadora o el admin, con el consentimiento del padre que tiene la orden; se ve solo en el plan y en el recuadro "At pick-up", no en listas ni tarjetas; se borra al archivar el plan.
- **Por decidir**: si "quién recoge hoy" del parenting plan se rellena con un calendario semanal dentro del formulario; si el recuadro "At pick-up" sale también en el inicio de la educadora cuando el niño está presente.

## Pendiente
- **Ejecutar `migration_court_order_plans.sql`** (SQL en el chat) antes de abrir Care > Court Order.
- En Master Data > Forms: **Duplicate** "Court Order" y "Parental Order" para cada servicio y **Publish**. Un servicio sin copia publicada no puede empezar planes de este tipo.
- Services > servicio > Processes > **Court Order Plan**: **Make its own copy** (servicios que ya existen) y **Generate the procedure**; en Master Data > Procedures, **Generate from processes**.
- Probar en pantalla con educadora, coordinadora, admin y padre.
- Confirmar las Opciones de arriba que siguen sin contestar (un menú con dos formularios, cabecera dentro del formulario, Activity + Risk + Potential injury juntos, envío manual a firmar).
- **SQL aparte, opcional**: retirar (Archived) las plantillas Master del RA "Court order or parenting plan" que haya publicadas (como se hizo con Dietary); las copias de los servicios no se tocan.
- Texto de ayuda de `lib/tab-info-data` (Court Order sigue diciendo "Coming soon" y "View opens the Risk Assessments").

## NQSphere (10/12/2026)

Hilo "Care – Court Order". **Todo es Opción** (propuesta de Claude) hasta que Irene lo diga. No se programa nada hasta que Irene apruebe el boceto. Lo de arriba (riskcare, 30/11 y 03/12/2026) es la referencia, no el diseño de NQSphere.

Boceto: `docs/mockups/nqsphere-care-court-order.html` (http://localhost:4317/nqsphere-care-court-order.html, con el servidor "mockups"). Partes:
- Coordinadora (Helen Clark): `#list`, `#new` (nuevo plan), `#write` (borrador de Emma), `#history`, `#opened` (quién lo abrió).
- Educadora: `#educator` (lista de Sarah Jones), `#sign` (Priya Patel lee y firma el plan de Ava).
- Relief (Paula Mills): `#relief` (la ficha de Ava, solo "At pick-up").
- Padre: `#parent` (Rachel Smith firma), `#other-parent` (Craig Smith, el padre con la orden).
- Diseño del formulario por servicio (Mary Ross, Service Admin): `#design`, `#design-parenting` (filas de partida del parenting arrangement).

### Lo común (base-care.md) y lo que es solo de Court Order
- **Opción**: Court Order usa **la pieza común "plan del niño"** que dibuja el hilo Care – Medical Conditions (`nqsphere-care-medical-conditions.html`): la lista común, la hoja con bandas numeradas, la tabla de riesgos (Risk, Strategy, Who, Level, con sus cinco niveles), la sugerencia de la educadora, las firmas, el historial y la renovación en Calendar y To do. El boceto de Court Order no la vuelve a diseñar: la usa con los datos de este menú.
- **Solo de Court Order** (lo que dibuja este boceto):
  1. El recuadro **"At pick-up"** encima de la hoja.
  2. La persona restringida, que **nunca firma ni ve el plan**.
  3. Los **ficheros de la orden**, que no forman parte de lo que se firma.
  4. La **fecha de fin de la orden**, con su aviso.
  5. Los **días de recogida** del parenting arrangement.
  6. **Quién ve el plan**: el otro padre no lo ve (Decidido, 30/11/2026).
  7. **Quién lo abrió**.

### Propuesta (Opción)
1. **Un solo formulario por servicio, con dos clases de orden.** Es lo que propone el hilo Support Plans para todos los planes, y encaja con el motor, que tiene un diseño por tipo y servicio.
   - La primera pregunta, con candado, es **"Kind of order"**: *Court or intervention order* (alguien no puede recoger) o *Parenting arrangement* (los padres se turnan).
   - Cada respuesta trae sus **filas de partida** de la tabla de riesgos. Lo que solo vale para una clase se hace con "Show only if".
   - Sustituye a los dos formularios de riskcare (Court Order y Parental Order).
   - Pro: un solo diseño que mantener por servicio y un solo menú.
   - Contra: el formulario es algo más largo para el Service Admin.
2. **"Quién puede recoger" y "quién no" salen de las personas del niño, no del plan.** Children and Parents ya tiene en `child_contacts` la casilla "Can collect" y la fila roja "Must not collect" (Decidido, 05/12/2026).
   - El plan no vuelve a escribir esos nombres. La pregunta del sistema **"Who must not collect {child}"** elige entre las personas del niño, o añade a alguien que no está. Al elegirlo, marca "Must not collect" en People con la nota "Court order until <fecha>". Quitarlo del plan quita la marca, y pide el motivo.
   - Pro: un solo sitio para el dato. La lista, la ficha del niño y la relief dicen siempre lo mismo.
   - Contra: el plan firmado depende de un dato que vive fuera. Por eso el papel impreso guarda cómo estaba al firmar, y cambiar a la persona restringida pide las firmas otra vez.
3. **El riesgo de riskcare, resuelto: la persona restringida no puede ser el padre que firma.**
   - En "New plan", los padres con "Must not collect" salen en gris, con el motivo: "He can never sign or see this plan".
   - Si después se marca así al padre que firmaba, el plan se para y pide elegir a otro padre.
   - El servidor lo comprueba también: nadie con "Must not collect" para ese niño puede abrir el plan, sus ficheros ni sus avisos.
4. **"At pick-up"**, arriba del plan y en "What you need to know" de la ficha del niño:
   - quién puede recoger, con su teléfono;
   - quién no, con su foto y la fecha de fin de la orden;
   - la respuesta a "If that person arrives";
   - en un parenting arrangement, quién recoge hoy.

   Lo forman las personas del niño y las preguntas marcadas "Quick guide", la marca que propone Support Plans. Medical Conditions la usa para "In an emergency".
5. **La assistant y la relief ven "At pick-up", pero no el plan.** Ya está decidido que ven quién puede recoger y quién no, y que no ven los detalles de Court Order (`base-ninos-padres.md`, 05/12/2026). Así se resuelve el riesgo "la relief no conoce la orden" sin depender de que la educadora se acuerde. Hoy el botón Court Order del niño no es `forCare` (`lib/children/buttons.ts`), y se queda así. El recuadro va en la ficha.
6. **Quién ve el plan** (fijo para este tipo; el servicio no lo cambia):
   - lo ven las educadoras del niño, su coordinadora, el Service Admin y el padre que firma;
   - no lo ven los otros padres ni nadie con "Must not collect";
   - el padre que firma lo ve en su portal con la etiqueta "Confidential".
7. **Quién lo prepara y quién firma**:
   - lo prepara la coordinadora, con la copia de la orden que trae la familia;
   - la educadora lee, sugiere cambios a una estrategia (la pieza común) y firma;
   - firman, en este orden, el padre, la educadora y el servicio. El orden se cambia en Services > Processes, como en todos los planes;
   - el envío a firmar es manual ("Send for signatures").
8. **Ficheros de la orden** (Decidido, 30/11/2026, que se puedan subir). Pregunta del sistema "Copies of the order", con la pieza común `lib/files`:
   - los sube y los quita el personal, también después de firmar;
   - el padre que firma solo los abre;
   - no forman parte de lo que se firma.

   Se quita la pregunta "¿tiene el servicio copia de la orden?": ya lo dice que haya un fichero.
9. **Fin de la orden**: "Ends on" es una pregunta del sistema. Pone el fin en Calendar y, 30 días antes, un To do a la coordinadora: "check whether it was renewed". No quita la marca "Must not collect" sola: la orden puede renovarse y quitarla por error es peligroso. La revisión del plan sigue siendo cada 12 meses o cuando llega una orden nueva.
10. **Foto de la persona restringida**: la sube la coordinadora, con el consentimiento del padre que firma. Se ve en el plan y en "At pick-up" (también la relief), nunca en las listas, y se borra al archivar el plan (es lo de 03/12/2026).
11. **"Who opened it"** (nuevo): una pestaña del plan, que solo ven la coordinadora y el Service Admin, con quién abrió el plan, sus ficheros o el recuadro, y cuándo.
    - Pro: es un dato muy sensible (dónde está el niño y quién no puede acercarse), y así el servicio puede contestar "¿quién lo sabía?".
    - Contra: una tabla más, que solo escribe.
12. **La casilla del niño** "Court order or parenting plan" (`child_needs`, 06/12/2026): si está marcada y el niño no tiene plan, el niño sale en rojo en la lista y en To do. Al firmarse el plan, la falta queda cubierta.
13. **Sustituye al Risk Assessment** "Court order or parenting plan" (Decidido, 30/11/2026): en NQSphere no se crea esa plantilla.

### Lo que el motor de formularios necesita para esto (lo común lo propone Medical Conditions)
- La **tabla de riesgos**, con filas de partida según una respuesta. Medical Conditions la llama pregunta "Table · risk".
- Una **pregunta enlazada a las personas del niño** ("Who must not collect"), parecida a la pregunta enlazada de Transport (`SystemField.linked`), que además escribe la marca en `child_contacts`.
- **"Pick-up days"**, nuevo: semana A y semana B, de lunes a viernes, con la persona que recoge, elegida entre las que pueden recoger. Solo hace falta si se quiere el "Today: Tom collects".
- La marca **"Quick guide"** en una pregunta.

### Pendiente
- Irene: revisar el boceto.
- Decidir las preguntas de abajo.
- Esperar al boceto común de Medical Conditions, aprobado, para ajustar la hoja.
- Ejecutar el SQL (tablas de los planes, `child_contacts`) cuando se programe. No hay SQL todavía.

### Preguntas para Irene
1. **El padre con la orden, ¿sigue entrando en la app para ese niño?** Hoy no vería el plan, pero sí los días del niño, su educadora y **la dirección de la educadora**, que en Family Day Care es su casa. Propuesta: al marcar "Must not collect" por una orden, la app pregunta "Does the order let him see information about the child?". Si la respuesta es no, el niño desaparece de su app. Toca también al hilo de Children and Parents.
2. **Un solo formulario con "Kind of order"** (propuesta) **o dos formularios**, Court Order y Parental Order, como en riskcare.
3. **En un parenting arrangement, ¿lo ven y lo firman los dos padres?** No hay persona restringida y el calendario afecta a los dos. Propuesta: no, se aplica la misma regla que en la orden (un padre), por sencillez y porque un parenting plan también puede ser conflictivo.
4. **"Pick-up days"** (semana A y B) **o solo un texto** "Pick-up arrangement", sin el "Today: Tom collects". El texto es más sencillo. La cuadrícula es más útil para la educadora y la relief, pero es un tipo nuevo del motor.
5. **¿Ven la assistant y la relief la foto de la persona restringida** en "At pick-up"? Propuesta: sí, porque son quienes más la necesitan.
6. **"Who opened it"**, ¿sí o no?
