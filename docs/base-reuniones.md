# base-reuniones — Governance > Meetings and Decisions

Creado: 08/12/2026 (hilo "Governance – Meetings and Decisions"). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: `docs/mockups/nqsphere-meetings.html` (http://localhost:4317/nqsphere-meetings.html).

**Estado (08/12/2026): programado.** SQL ejecutado por Irene sin errores. Tipos y lint limpios. Con el Service Admin cargan las tres pestañas, My actions, Home y Calendar, y se abren las ventanas de decisión, reunión y tipos de reunión. **Sin probar:** guardar cualquier cosa, la ficha de una decisión y de una reunión, las actas, correos, adjuntos, impresión y la vista de la educadora. La convocatoria del 13/12 (abajo) está sin probar en pantalla.

## Decidido (Irene, 08/12/2026)
- El menú maneja **agenda, minutes y decisions**, para saber en el futuro por qué se hizo cada cosa. Con buscador.
- También se registran las decisiones que **no salen de una reunión** (por email, por una llamada…).
- (10/12/2026) En "Where" de la reunión, casilla **At the office**, marcada de entrada en las reuniones nuevas: pone la dirección de la oficina (la de la ficha del servicio); si se desmarca, se escribe otro sitio. Sin dirección en la ficha, la casilla no sale.
- (10/12/2026) Una reunión nueva de tipo **Management** sale marcada como Confidential (se puede desmarcar). Al editar una reunión no cambia sola.
- Se construye a partir del boceto ("construye"). Las preguntas de abajo no se contestaron: lo construido en ellas sigue siendo **Opción**.

## Opción de Claude (08/12/2026), tal como está construido

### La idea
- **La decisión es la pieza principal**; la reunión es solo una de las formas de tomarla. Hay **una sola lista de decisiones**, venga de donde venga.
- Un menú con tres pestañas: **Decisions**, **Meetings**, **Actions**. Se abre en Decisions.

### Registrar una decisión
- Botón **Record a decision**. Primero se elige cómo se tomó: Meeting, Email, Phone call, In person, Text or chat.
- Obligatorio: qué se decidió (una frase), por qué, fecha, quién decidió y tema.
- Según el cómo: pegar el email o adjuntar PDF o foto; en una llamada o en persona, quién estaba y qué se dijo, con la casilla **Email them what was agreed** (sin marcar de entrada; el correo lleva la decisión y el porqué, nunca las notas).
- Opcional: actions, persona o policy de la que trata, fecha de revisión, Confidential.
- **Finish later**: guarda lo apuntado deprisa. Sale en la lista como "To finish" y en el To do de quien lo escribió.
- Número automático por año (D-26-001).
- Se guardan dos fechas: cuándo se decidió y cuándo se escribió (y quién).

### No se reescribe la historia
- Una decisión guardada no se borra ni se cambia. Se corrigen erratas (queda el historial) o se **reemplaza por otra nueva**, y las dos quedan enlazadas ("Replaces / Replaced by").

### Reuniones
- Una sola página que pasa por tres estados: **Agenda → Minutes → Shared**. Las actas se escriben encima de la agenda; se guardan solas.
- Puntos fijos por tipo de reunión, que el servicio puede cambiar (**Meeting types**), y una lista de temas que esperan reunión.
- En cada punto: notas, **Decision** y **Action**. La decisión entra sola en la lista de decisiones.
- La reunión **es una cita del Calendar**: se edita desde la reunión, no desde el Calendar. Los invitados entran al enviar la invitación (ver abajo).
- Al compartir, las actas se bloquean; un cambio posterior se añade debajo con su fecha.
- La educadora **no tiene el menú** (sigue lo del 04/12/2026): si está invitada, lee las actas desde la cita en su Calendar.

### Quién ve qué
- Entran en el menú Service Admin y coordinadora.
- **Confidential**: lo ven Service Admin y quien lo escribió, lo decidió o estuvo en la reunión. Se cambia en Roles (autorización "See confidential decisions and meetings").
- Las decisiones tomadas en una reunión confidencial salen confidenciales.

### Actions
- Qué, quién y para cuándo. Salen en el To do y el Calendar de esa persona ("My actions"), aunque no tenga el menú.
- Es el mismo concepto que Quality > Actions: una sola pieza para los dos.

### Buscador
- La lista común (`data-list.tsx`): busca en la decisión, el porqué, las notas y el email pegado; y filtra por tema, cómo, fecha, quién y estado. En Meetings busca también en agenda y actas.

## Convocatoria y agenda (Irene, 13/12/2026: "Constrúyelo"), **Decidido** y programado
Quien convoca prepara la agenda antes de enviarla; los invitados, desde la convocatoria, ven la reunión y la agenda y añaden puntos.
1. Al crear la reunión es un borrador ("Not sent"): solo sale en el Calendar de quien convoca; en la lista la ve quien tiene el menú. Sale en su To do ("Send the invitation") hasta que la envía.
2. Un solo botón, **Send invitation**: entra en el Calendar de los invitados y les llega un correo. Luego se llama **Send again**.
- (Irene, 13/12/2026) El correo **no lleva la agenda**: lleva un enlace a la reunión, donde siempre está la última versión. Y con mejor aspecto.
- **Opción**: el correo lleva quién convoca, día, hora, sitio y el botón "See the agenda and answer". Diseño común en `lib/email/layout.ts` (vale para el resto de correos; hoy lo usan la invitación y "what we agreed" y, desde el 18/12/2026 —Irene: "cámbialos"—, también los avisos de `notifyPeople` (firmas, cursos, Helpdesk, Medication…), el email de feedback a las familias y el aviso de cambio de una policy; **Decidido** (Irene, 18/12/2026: "que ponga el nombre del servicio para people. NQSphere es solo en el contacto con el admin"): arriba sale el nombre del servicio de quien hace la acción; solo sale "NQSphere" sin servicio (la invitación al admin, que escribe Supabase, y la gente de la plataforma). Sin probar enviando). Vista: `docs/mockups/nqsphere-email-invitation.html`.
3. El invitado abre la reunión desde su Calendar ("See the agenda"): fecha, sitio, invitados y agenda al día, y contesta Going o Can't go. **Añade puntos** (salen con su nombre) y puede quitar los suyos, no los de los demás.
4. Al empezar las actas ya no se añaden puntos. Las notas no se ven hasta que se comparten.
- Si las actas se comparten sin haber enviado la invitación, la reunión entra igualmente en el Calendar de los invitados.
- **Opción** (recomendada, sin contestar): los puntos de los invitados entran directos en la agenda, sin que quien convoca tenga que aceptarlos.
- Segundo SQL (13/12/2026) ejecutado por Irene sin errores.

## Preguntas para Irene
1. Si la educadora invitada puede leer las actas desde su Calendar.
2. Quién ve las decisiones y las actas: Service Admin y coordinadora, y si "Confidential" así le vale.
3. Si reemplazar en vez de editar le vale.

## Pendiente
- Probar en pantalla.
- Ver las decisiones de una policy desde la página de la policy.
- Que Quality > Actions use estas mismas actions.
- Adjuntar emails guardados (.eml, .msg): el almacén solo admite PDF y fotos. Mientras, se guarda como PDF o se pega el texto.
- El buscador no resalta la palabra encontrada.
- Para más adelante: reenviar un email a una dirección de NQSphere para que cree la decisión. Contra: hay que recibir correo y controlar quién puede enviar.
