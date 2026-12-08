# base-calendario — Fechas del sistema en el calendario

Creado: 22/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 22/11/2026, en el chat)
- Si un plan tiene **fecha de renovación**, esa fecha sale en el calendario de **todos los implicados, incluidos los padres**. Los padres **todavía no tenían calendario**: se les añade.
- Entran también la **renovación del plan del médico** (en Individual Support, el informe del profesional) y la **fecha de caducidad de la medicación** (Medication), para la educadora y para los padres.

- **Las fechas se calculan al abrir el calendario, no se guardan** (Irene, 22/11/2026: "Sí, así"). Una fecha que cambia en el plan cambia sola en todos los calendarios y los planes que ya existen aparecen sin SQL. Contra, aceptado: no son citas de verdad, no se aceptan ni se rechazan y no tienen recordatorio propio.

## Construido (22/11/2026; solo tipos, lint y revisión del código; sin probar en pantalla)
- **Calendario del padre**: `/dashboard/parent/m/calendar` (ya estaba en su menú, mostraba una página vacía). Es la misma pantalla de todos los roles (`components/appointments/calendar-page.tsx`). El padre ve las citas a las que lo invitan y las fechas del sistema; **no crea citas** (`canCreate` ya lo impedía).
- **Fechas del sistema** (`lib/appointments/system-dates.ts`): se **calculan al abrir el calendario**, no se guardan. Salen como citas de todo el día, solo lectura, del tipo **Compliance** (el violeta que ya existe), con un enlace "Open the …" al plan o al formulario.
  - **Next check del plan** (`review_due_on`): "Review of the Medical condition plan: Niño (condición)". Igual para Individual Support.
  - **Renovación del plan del médico / informe del profesional** (`action_plan_due_on`): "Doctor's medical plan to renew: …" o "Professional's report to renew: …".
  - **Caducidad de la medicación**: "Medication expires: nombre (niño)". Fecha = la del **último recibo** (la que escribe la educadora al recibir la medicina); si todavía no hay recibo, la del formulario. Solo formularios cuyo periodo **no ha terminado**.
- **Quién lo ve**: las mismas personas que ven el plan o el formulario. Educadora: los suyos. Coordinadora y administradora: los de las educadoras que ven. Padre: los de sus hijos. No entran los planes archivados.

## Opción de Claude (provisional, a confirmar por Irene)
- Los avisos de la portada AL-E34 y AL-E35 siguen como estaban.
- **Todos los planes no archivados**, también los que están en borrador, si tienen la fecha (la lista ya enseña "Next check" en los borradores). Los avisos de la portada solo miran los planes activos.
- **Tipo Compliance** para las tres, sin crear un tipo nuevo (no hace falta SQL). Cada persona le da su color en su calendario.

## Boceto del calendario de la educadora (04/12/2026)

**Estado: Opción** (boceto de Claude). Pedido de Irene: "me haces también un mockup del calendario". Boceto: `docs/mockups/koolanga-educator-calendar.html`, con el mismo menú lateral que el inicio completo (`base-menu-basico.md`). Enlaces para capturas: `#week` (semana del 7 de diciembre), `#event` (una invitación), `#due` (una fecha que viene de un menú) y `#new` (cita nueva).

- **Un solo calendario para todo** (Irene, 04/12/2026: "todo debe aparecer en el calendario de arriba"). Por eso Compliance Calendar sale del menú Governance.
- **Arriba**: flechas, el mes, Today, Month / Week y "New appointment".
- **Vista de mes**: casillas con hasta 2 cosas y "+N more"; el día de hoy en azul. Al pulsar un día, su lista sale a la derecha; al pulsar una cosa, se abre su ficha.
- **Vista de semana**: horas de 7:00 a 20:00, una fila "All day" arriba y una línea roja con la hora actual.
- **A la derecha, tres tarjetas**:
  - el día elegido, con todo lo que tiene;
  - **Waiting for your answer**: las invitaciones con Accept y Decline (ya existen en el código: responder a una cita);
  - **Show**: un filtro por tipo, con color y cuántas hay este mes.
- **Tipos y colores** (propuesta):
  - Meetings (azul), Compliance visits (violeta), Programming (rosa) y Other (verde azulado): los tipos que ya existen en el código.
  - **Excursions** (verde), **nuevo**: salen solas de las RA. Las regulares se repiten (TAFE Playgroup cada lunes, Bathers Park martes y jueves, Joondalup Library los miércoles) y las de un día, en su fecha. Si la RA caducó, la salida sale **tachada en rojo** ("Can't go"); si está en borrador o esperando a la coordinadora, con **borde discontinuo**.
  - **Due dates** (naranja), **cambia**: las fechas del sistema que ya calcula el código (renovación de planes y caducidad de la medicación), más las de otros menús: RA que caduca, curso que vence, certificado que caduca, menú por publicar, simulacro por hacer. Hoy en el código son del tipo Compliance (violeta); la propuesta es un tipo propio, en naranja como los avisos, para no confundirlas con las visitas.
  - **Holidays** (gris), **nuevo**: días festivos con el servicio cerrado (Christmas Day, New Year's Day).
- **Ficha de una fecha que viene de un menú**: dice de dónde sale ("calculated from Medication, read only"), que cambia sola si cambia allí, y un botón para ir a ese menú.
- **Ficha de una invitación**: fecha, sitio, quién va, recordatorio, una nota y Accept / Decline.
- **Cita nueva**: qué, tipo (Meeting, Programming, Other), fecha y horas o todo el día, a quién invita, dónde y recordatorio.
- Los títulos de las fechas del sistema se acortan para que quepan en la casilla del mes, por ejemplo "Mia: medication expires".

### Por decidir (calendario)
- Si las excursiones y los festivos entran en el calendario y de dónde salen los festivos (ajustes del servicio).
- Si las Due dates pasan a ser un tipo propio en naranja (necesita un cambio pequeño en el código, sin SQL si se calcula igual que ahora).
- Si la educadora puede crear citas de tipo Compliance Visit o solo la coordinadora.

## Pendiente
- Probar en pantalla con educadora, padre, coordinadora y administradora.
- Si se quiere un tipo propio (por ejemplo "Renewals") o que la caducidad de la medicina avise por email o alerta, hay que decidirlo.

## NQSphere: Calendar (06/12/2026, hilo "GENERAL – Calendar")

Pedido de Irene (06/12/2026): "quiero tener también el calendario, porque ya a partir de ahora hay muchos recordatorios, por ejemplo cuando los documentos se tienen que renovar (WWC, driver licence). Antes de seguir con otros menús quiero tener ya esta opción".

Lo de arriba (22/11/2026) es de `riskcare`; sigue valiendo lo **Decidido**: las fechas de los menús se calculan al abrir el calendario, no se guardan. El boceto es `docs/mockups/koolanga-educator-calendar.html` (http://localhost:4317/koolanga-educator-calendar.html, `#due` abre una fecha que viene de un menú).

Qué hay hoy en NQSphere: la entrada Calendar (`/calendar`, cadena `CALENDAR.VIEW`) sale en el menú y abre "This screen is not built yet". "Coming up" del inicio está vacío esperando al calendario. No hay tabla de citas.

### Propuesta de Claude (06/12/2026)
**Estado: Opción**, a confirmar por Irene.
- **Una sola fuente de fechas por menú, para To do y para Calendar.** Cada menú con fechas dice una vez "estas son mis fechas" (qué, cuándo, de quién, enlace). To do coge las que vencen en 30 días o ya vencieron; Calendar las pinta todas en su día. Así las dos pantallas nunca dicen cosas distintas, y un menú nuevo con fechas sale solo en los dos sitios.
- **Fechas de la primera versión** (las que ya existen en NQSphere):
  - My Documents y Documents: la caducidad de cada documento (WWC, driver licence, first aid, seguro…).
  - Other Adults, Transport (vehículos y sillas), Animals y Digital Devices: las preguntas de fecha que caducan (la WWC de un adulto, el registro del coche…) y el día en que alguien cumple 18 y le falta la WWC.
  - Cuando se construyan Medication, Risk Assessments, Courses, etc., añaden sus fechas igual.
- **Cómo salen**: una entrada de todo el día, en su fecha de caducidad (no 30 días antes: eso ya lo avisa To do), en naranja ("Due dates"), solo lectura. Al pulsarla: de qué menú viene, que cambia sola si cambia allí, y el botón de ese menú ("Upload the new one", "Open").
- **Quién ve qué**: lo mismo que ve en el menú de origen. La educadora, lo suyo. La coordinadora, lo suyo y lo de sus educadoras. El Service Admin, lo de todo el equipo.
- **Pantalla** (la del boceto): mes y semana, Today, flechas; a la derecha el día elegido y "Show" (filtrar por tipo). Una sola pantalla para todos los roles.
- **Coming up** del inicio: lo del calendario de los próximos 10 días.

### Preguntas para Irene (06/12/2026)
1. **Por partes o todo junto.** Claude recomienda **A**.
   - A: primero el calendario con las fechas de los menús (sin SQL) y Coming up; justo después, las citas propias (New appointment, invitar, Accept / Decline), que necesitan tablas. Pros: rápido, resuelve ya los recordatorios. Contra: unos días sin poder crear citas.
   - B: todo de una vez. Contra: tarda más en estar y hay más que probar a la vez.
2. **Coordinadora y Service Admin: las fechas de su equipo.** Claude recomienda **A**.
   - A: salen en su calendario, con un filtro "Only mine" en "Show". Pros: ve qué caduca el mes que viene a cada educadora y puede planificar. Contra: con muchas educadoras, el mes se llena (se agrupan con "+N more").
   - B: solo sus fechas; lo de su equipo, solo en To do cuando ya está en rojo. Pros: calendario limpio. Contra: no ve lo que viene.

### Respuestas de Irene (06/12/2026)
- **Decidido**, pregunta 1: **por partes** ("ok, hazlo por partes"). Primero el calendario con las fechas de los menús y Coming up; después, las citas propias.
- **Decidido**, pregunta 2: **cada persona ve en su calendario solo lo suyo** ("la educadora solo lo suyo y en el to do, o en los listados verá lo de las educadoras"). Claude entiende que vale para todos los roles: la coordinadora y el Service Admin ven lo de su equipo en To do y en las listas (Documents, The Team), no en el calendario. A confirmar por Irene si se refería a otra cosa.

### Construido, parte 1 (06/12/2026)
Sin SQL. Typecheck y lint limpios.
- **Una sola pieza para To do y Calendar** (`lib/menu/sources.ts`): cada menú da sus cosas a través de una "fuente" atada a su entrada del menú; solo corren las de las entradas que la persona puede abrir. To do (`lib/todo/engine.ts`) y Calendar (`lib/calendar/engine.ts`) la usan las dos.
- **Las fechas de las listas, en un solo sitio** (`lib/forms/list-dates.ts`): lo que caduca y el día en que alguien cumple 18 con la WWC vacía. To do avisa con ellas (`lib/todo/providers/list-records.ts`, mismo comportamiento que antes) y Calendar las pone en su día.
- **Fuentes del calendario** (`lib/calendar/sources.ts`): My Documents (el día en que caduca cada documento, el último confirmado) y Animals, Transport, Digital Devices y Other Adults (sus fechas que caducan y los 18 años). Solo lo de la propia persona, sin archivados. Un menú nuevo con fechas añade su fuente ahí.
- **Pantalla** `/calendar` (`app/(app)/calendar/page.tsx`, `components/calendar/calendar-screen.tsx`), la misma para todos los roles:
  - Arriba: flechas, el mes o la semana, Today y Month / Week. Sin "New appointment" hasta la parte 2.
  - Mes: semanas de lunes a domingo, hasta 2 cosas por día y "+N more", hoy en azul, el día elegido con borde azul. Pulsar un día lo elige; pulsar una cosa abre su ventana.
  - Semana: fila "All day" con las fechas, y las horas de 7:00 a 20:00 con la línea roja de la hora actual (vacías hasta que haya citas).
  - Derecha: el día elegido con sus cosas, y "Show" con Due dates (naranja), su casilla y cuántas hay este mes o esta semana.
  - Ventana de una fecha: "Due date · calculated from My Documents, read only", la fecha, "This date comes from … If the date changes there, it changes here by itself." y el botón del menú ("Upload the new one" u "Open").
  - `?date=AAAA-MM-DD` abre el calendario en ese día.
- **Coming up** del inicio (`components/calendar/coming-up.tsx`): lo de los próximos 10 días (hoy incluido), hasta 6, con la fecha en una cajita y el menú de origen. Cada fila abre el calendario en su día. Lo ya pasado no sale: si hay que hacer algo, está en To do. Solo sale a quien tiene Calendar (antes salía vacío a todos).
- **Opción de Claude**, a confirmar:
  - Un documento que ya caducó sigue saliendo en su fecha (en el pasado). Con uno nuevo esperando revisión, la ventana lo dice y el botón es "Open".
  - "Other documents" también salen si tienen fecha de caducidad; su botón es "Open" (no se sustituyen).
  - Semana de lunes a domingo.

**Probado (Claude, 06/12/2026)**, como coordinadora de Koolanga (la sesión abierta en el navegador):
- El calendario abre en mes y en semana, con las flechas, `?date=` y el día elegido. Ella no tiene documentos con fecha, así que sale vacío, que es lo correcto.
- El inicio enseña Coming up ("Nothing in the next 10 days") y To do sigue igual (por ejemplo, "Adriana: 1 thing expired in Transport", que ya sale de la pieza común). Sin errores en la consola.

**Sin probar**: el calendario con fechas de verdad (hace falta entrar como una educadora con documentos o registros con fecha): las fechas en el mes, "+N more", la ventana y su botón, y Coming up con filas.

### Pendiente
- Irene: probar como educadora con documentos (WWC, driver licence) y registros con fecha.
- Parte 2: citas propias (New appointment, invitar, Accept / Decline, recordatorio), con sus tablas y SQL.
- Cuando se construyan Medication, Risk Assessments, Courses, etc., cada uno añade su fuente de fechas.

## Parte 2: citas propias (06/12/2026)

Irene (06/12/2026): "Sí, parte 2". Se parte del boceto `koolanga-educator-calendar.html` (`#new`, `#event`). **Estado: Opción** de Claude en todo lo que no dijo Irene, a confirmar.

### Qué hay (construido; SQL ejecutado por Irene el 06/12/2026, "fue bien"; sin probar con datos)
- **Tablas** `appointments` (servicio, quién la hizo, título, tipo, día, hora de inicio y de fin —las dos vacías = todo el día—, sitio, nota, recordatorio) y `appointment_guests` (una fila por invitada, con su respuesta: waiting, accepted o declined). Cerradas, como las del Chat: todo pasa por funciones `appointment_*` y `appointments_mine`.
- **Cadena nueva `CALENDAR.VIEW.CREATE`** ("Make appointments and invite people"): quien la tiene ve "New appointment" y puede editar y borrar las suyas. Ver el calendario y contestar invitaciones solo pide `CALENDAR.VIEW`. Irene la reparte en Roles (el SQL solo crea la cadena).
- **Tipos**: Meetings (azul), Programming (rosa) y Other (verde azulado), fijos en el código. Due dates sigue naranja.
- **Invitar**: a las personas con las que se puede chatear (`chat_people`), la misma regla que el Chat, así no hay otra regla que aprender. Se ve también quién más está invitada y qué ha contestado.
- **Pantalla**: "New appointment" arriba; el mes y la semana (con horas, y las que se solapan una al lado de otra); la tarjeta "Waiting for your answer" con las invitaciones por contestar; la ventana de una cita con fecha, sitio, quién va, recordatorio y nota, y Accept / Decline (invitada) o Edit / Delete (quien la hizo). Una cita que se rechaza queda tachada; una sin contestar, con borde discontinuo.
- **Aviso de invitación sin contestar** (Irene, 07/12/2026, **Opción de Claude**, hecho en el hilo Growth Plan): además del borde discontinuo, una **bola** sólida (naranja; roja si es hoy o mañana, como el To do) en la casilla de la cita, en el cuadro de la semana, junto al número del día y en la lista del día; una píldora arriba "N waiting for your answer" que lleva a la primera; y una línea de leyenda. En To do, "Answer the invitation" se ordena como de hoy (no por el día de la cita) para que no quede lejos de las 5 primeras de Home. Sin probar en pantalla.
- **Editar**: si cambia el día o las horas, las invitadas vuelven a "waiting". Quitar a alguien de la lista le quita la cita.
- **To do** (entrada Calendar): "Answer the invitation: …" (naranja; rojo si es hoy o mañana) y el **recordatorio** ("Coming up: …") desde 1 día o 1 hora antes hasta que empieza. Se calcula al momento, sin guardar nada.
- **Coming up** del inicio incluye las citas (con su hora en la lista del día).

### Opción de Claude, a confirmar
- Solo tres tipos; "Compliance visit" llega con el menú de Compliance Visits (pendiente de decidir si la educadora puede crearlo).
- Una cita dura un solo día. No se repiten (no hay "cada lunes").
- El recordatorio sale en To do, no por email. Los emails (invitación y recordatorio) quedan para después.
- La invitada que rechaza ve su cita tachada (puede aceptarla luego). Quien la hizo ve quién rechazó.
- El calendario lee 3 meses atrás y año y medio adelante; más allá, vacío.
- Borrar una cita la borra para todas las invitadas, sin aviso.
- Las horas son siempre las de la zona horaria del servicio.

### Quién más crea citas
- **Growth Plan** (06/12/2026, ver `base-growth-plan.md`): la coordinadora planifica los check-ins como citas de Meetings con la educadora invitada, con las mismas funciones `appointment_*`. El check-in guarda solo el id de la cita; el día, la hora y la respuesta se leen de aquí. Si se borra la cita, se borra el check-in que aún no se hizo.

### Pendiente
- Irene: dar `CALENDAR.VIEW.CREATE` a los roles que correspondan (en Roles), y probar.
- Emails de invitación y de recordatorio; citas que se repiten; tipo Compliance visit; excursiones y festivos (ver "Por decidir" arriba).

## Fechas de Training y Courses (08/12/2026, hilo "People – Courses")
- **Construido** (Opción de Claude): la fecha límite de un curso asignado o por renovar y el día que caduca lo hecho (curso o certificado de fuera). Las mismas líneas que My Training. Sin probar con un usuario real.
