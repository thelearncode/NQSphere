# base-care — el bloque Care en NQSphere (lo común a sus siete menús)

Creado: 10/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Lo de cada menú sigue en su documento: `base-medical-condition.md`, `base-individual-support.md` (Support Plans), `base-parent-requirements.md`, `base-court-order.md`, `base-medication.md`, `base-daily-routine.md` y `base-weekly-menu.md`. Esos documentos cuentan cómo se hizo en `riskcare`: sirven de referencia, no son el diseño de NQSphere. Cada hilo añade en el suyo una sección "NQSphere (fecha)".

## Decidido (Irene, 10/12/2026, en el chat)
- Se empieza el bloque Care mientras sigue Governance: Medical Conditions, Support Plans, Parent Requirements, Court Order, Medication, Daily Routine y Weekly Menu.
- **Un hilo por menú** ("Care – <Menú>") y **un boceto por menú**.
- En `riskcare` estaba todo montado: se lee, pero **no se copia si se puede hacer mejor**.
- **Los campos de los formularios cambian por servicio**: el formulario base se copia al servicio y el servicio lo cambia. Es el ciclo del motor de NQSphere (`base-formularios.md`, "NQSphere: un solo motor de campos por servicio"): base del Master → Duplicate for a service → Assigned → Publish → la copia es del servicio.

## Opción de Claude (10/12/2026): el esqueleto común, para que los siete hilos dibujen lo mismo

**Por qué**: cuatro de los siete menús eran en `riskcare` el mismo motor (`lib/medical-plan`: Medical Condition, Individual Support, Court Order y, al final, Parent Requirement). Si cuatro hilos los dibujan a la vez cada uno a su manera, saldrán cuatro pantallas casi iguales y distintas. Este esqueleto es el punto de partida de todos; si un hilo cree que algo de aquí no vale, se lo dice a Irene en su hilo en vez de apartarse.

### 1. Los planes del niño (Medical Conditions, Support Plans, Court Order, Parent Requirements)
- **Una sola pieza "plan del niño"**: mismas pantallas, mismos estados, mismas firmas; cambia el tipo de plan y su formulario. Nada de cuatro pantallas.
- **Un plan por cosa** (por condición, por necesidad, por orden, por requisito), siempre de un niño.
- **El contenido sale del motor de formularios**, no del código: preguntas por secciones y, donde haga falta, la **tabla de riesgos** (filas con riesgo, nivel y estrategia). Cada servicio adapta su copia.
- **Pasos del plan configurables por servicio** (como "Processes" en `riskcare`): qué secciones hay, en qué orden, quién rellena cada una y quién firma. La base de cada tipo la pone Irene.
- **Una hoja** (la hoja de papel de NQSphere con Print / Download PDF) para leer, firmar e imprimir. El padre ve un único documento, sin pasos.
- **Firmas**: con la pieza común de firma (`lib/signature`). La del supervisor, con la pieza común de aprobación (`lib/approvals`) si encaja.
- **Historial de cambios** completo, y un cambio en algo ya firmado vuelve a pedir firmas.
- **Renovación** (normalmente 12 meses) en el **Calendar** (`lib/calendar`) y lo pendiente en **To do** (`lib/todo`). Nada de sistemas de avisos propios.
- **Lo que distingue a cada tipo** (lo decide su hilo con Irene):
  - Medical Conditions: el check del niño lo dispara; comunicación, copia del plan del médico.
  - Support Plans: formularios ADHD, Autism, Additional Needs. **Corrección (Claude, 10/12/2026)**: aquí ponía "sin check que lo dispare", y es un error de Claude: Irene decidió el 23/11/2026 que el niño sí tiene el check "Has individual support plan" (`base-individual-support.md`). El hilo Support Plans propone quitarlo; lo decide Irene.
  - Court Order: el otro padre no lo ve; formularios Court Order y Parental Order; ficheros de la orden.
  - Parent Requirements: es solo un acknowledgement, sin tabla de riesgos ni pasos para la educadora.
- **Quién es dueño de lo común**: el hilo **Care – Medical Conditions** propone la pantalla del plan y la tabla de riesgos del motor; los otros tres la usan tal cual y solo dibujan lo propio de su tipo.

### 2. Los registros del día (Medication, Daily Routine, Weekly Menu)
- Tienen **pantalla propia** (no son un plan): Medication es un registro con dosis y firmas por día; Daily Routine, filas por niño y hora; Weekly Menu, comidas por día y semana.
- **Lo que cada servicio cambia** (campos de la medicación, secciones de la rutina, comidas del menú) sale del motor de formularios, con su base y su copia por servicio.

### 3. Para los siete
- Toda lista usa `components/list/data-list.tsx` (`base-listas.md`).
- Los botones del niño ya existen (`lib/children/buttons.ts`): cada menú rellena su línea (`href`, `count`, `alert`) y nada más.
- **Mismo concepto, mismo nombre** en todas las pantallas: estados Draft, Waiting for signatures, Signed, Renewal due, Archived (los que apliquen).
- Bocetos en `docs/mockups/nqsphere-care-<menú>.html`, con el marco y el estilo de los últimos `nqsphere-*` y los niños de ejemplo de `base-bocetos.md`. Educadora, coordinadora, padre y el diseño del formulario por servicio, cada uno con su `#`.
- Todo empieza en **Opción**; no se programa nada hasta que Irene apruebe el boceto.

## Lo común que proponen los hilos (10/12/2026, Opción)
Los siete bocetos están hechos. El detalle está en la sección "NQSphere (10/12/2026)" de cada documento. Lo que vale para más de un menú:
- **Pregunta "Table" en el motor** (propuesta por Medical Conditions): columnas con tipo (también Risk level con la matriz ACECQA), filas de partida fijas o según una respuesta, filas que empiezan con datos del niño, columna donde la educadora propone un cambio. La usan los planes. **Medication y Weekly Menu no la necesitan**: las dosis van en su propia tabla y los días de la semana ya son la repetición.
- **Un formulario por tipo de plan y servicio**, con una pregunta con candado "Type of …" (condición, necesidad, clase de orden) que trae sus filas de partida. Sustituye a elegir entre varios formularios.
- **Marca "Quick guide"** en cada pregunta: forma el recuadro de arriba del plan ("In an emergency", "Quick guide", "At pick-up"), "What you need to know" de la ficha del niño y lo de Medication "only if needed".
- **"Who does what" dentro del diseño del plan** (quién rellena cada parte, orden de firmas, cada cuánto se revisa), bloqueado para el Service Admin. Sustituye a Services > Processes de `riskcare`.
- **Firma del servicio por Approvals** (un nivel), sin la cadena `medical_plan`.
- **Mensajes por Chat** ("Chat with …" con enlace al plan), sin historial de comunicaciones propio.
- **Avisos solo en To do y Calendar**: un proveedor común `care-plans` para los cuatro planes; nada de códigos AL-… propios.
- **Un plan firmado guarda las preguntas y el texto con los que se firmó**; lo que cambia después sale en amarillo para quien tiene que firmar otra vez.
- **Una tabla `care_plans` para los cuatro planes**, con `care_plan_revisions`, `care_plan_events` y `care_plan_suggestions`. Las firmas en `signatures`.
- **Orden para programar** (propuesta de Parent Requirements): primero Parent Requirements, como base de la pieza común (lista, hoja, firmas, renovación, History); Medical Conditions añade encima las partes, la tabla y las propuestas de la educadora.
- **Lo que el servicio cambia en los registros del día** también sale del motor: Medication (secciones que se preguntan al firmar, al recibir o en cada dosis), Daily Routine (secciones del tablero, con secciones propias como Sunscreen) y Weekly Menu (las comidas como preguntas de "Each day").

## Diferencias entre los bocetos que hay que igualar (las decide Irene)
Mismo concepto, mismo nombre y mismo aspecto en los cuatro planes:
1. **La lista de la educadora**: Medical Conditions y Support Plans usan tarjetas por niño y "Needs you"; Parent Requirements y Medication, la lista común `data-list` (lo que pide `base-listas.md`).
2. **Dónde se firma**: Medical Conditions, una caja debajo de la hoja ("Sign the plan"); Parent Requirements, en la fila de cada uno dentro de la tabla de firmas (decidido para Parent Requirements el 23/11/2026).
3. **Orden de las firmas**: Medical Conditions y Court Order, padre → educadora → servicio; Parent Requirements, primero quien lo escribe.
4. **Nombre de la fecha**: "Next check" (Medical Conditions) o "Renewal" (Parent Requirements, palabra de Irene del 23/11/2026).
5. **Nombre del menú**: "Support Plans" en el menú e "Individual Support" en el botón del niño.
6. **Assistant y relief**: Support Plans propone que vean la guía rápida; Court Order, que vean "At pick-up". Hoy solo ven la ficha, Medical Conditions y Medication (05/12/2026).

## SQL ejecutado (16/12/2026)
Irene ejecutó los SQL que faltaban de Care (Medical Conditions fase 5, Court Order, acceso de padres, Parent Requirements y Weekly Menu) y la consulta de comprobación dio `true` en los cinco. Las fases 1, 2 y 4 de los planes y el SQL de Medication ya estaban ejecutados. Sustituye a los "falta que Irene ejecute el SQL" de los documentos de cada menú. **Queda probar en pantalla**, y dar los permisos de `CARE.*` que falten a cada rol (la relief usa el rol EDUCATOR).

## Pendiente
- Irene: revisar los siete bocetos, igualar las diferencias de arriba y contestar las preguntas de cada documento.
- Daily Routine propone usar el motor nuevo para su diseño, y eso cambia lo decidido el 09/11/2026 ("Daily Routine no usa el motor de formularios", que era el motor viejo). Lo decide Irene.
