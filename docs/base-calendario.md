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
