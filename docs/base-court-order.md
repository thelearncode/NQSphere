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
