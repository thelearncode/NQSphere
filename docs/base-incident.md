# Incident (Incident, Injury, Trauma and Illness Record)

## Situación de partida (03/12/2026)
- En el código hay una entrada de menú `incidents` ("Incident", en singular, Irene 04/11/2026). Los padres también la tienen en su menú (`lib/menus/parent-menu.ts`), pero está sin construir (`built: false` en `lib/parent-portal/child-access.ts`).
- Irene pasó como muestra un registro real de otro sistema. Lleva:
  - quién lo rellena y los datos del niño;
  - categoría, fecha, hora, lugar, testigo, qué pasó y la causa;
  - tres cuadros fijos: enfermedad, niño desaparecido, niño llevado o encerrado;
  - un dibujo del cuerpo y unos 30 tipos de lesión;
  - lo que se hizo: si vinieron servicios de emergencia y si se fue al médico;
  - cómo evitar que se repita y a quién se avisó (padre, coordinadora, otra agencia, regulador);
  - la firma del padre y sus notas.
- La muestra tiene datos reales y delicados. No se ha copiado nada; el boceto usa los niños de ejemplo.
- Irene (03/12/2026): "the incident must be sent to the families. perhaps some status management".

## Pantalla de la educadora: boceto (03/12/2026)

**Estado: Opción** (propuesta de Claude; pendiente de Irene). Boceto: `docs/mockups/koolanga-educator-incident.html`. Enlaces: `#new` (registro nuevo), `#draft` (borrador de Noah) y `#returned` (el de Mia, devuelto).

### Estados (propuesta)
Draft → Waiting for family → Coordinator to review → Closed, con un desvío: **Returned to you** (la coordinadora lo devuelve con una pregunta y la educadora lo reenvía).
- **Draft**: la educadora lo está escribiendo. Debajo sale el plazo: "Send it to the family before 10:20 am tomorrow" (24 horas desde el incidente, Regulation 86).
- **Send to family**: lo recibe el padre en la app, y la coordinadora lo ve a la vez.
- **Waiting for family**: el padre lo lee, puede añadir una nota y firma "I have been told about my child's incident". La educadora tiene "Remind".
- **Coordinator to review**: la coordinadora lo revisa y lo cierra, o lo devuelve con una pregunta.
- **Closed**.
- Dentro de la hoja, una barra de pasos: Written, Sent to family, Family signed, Coordinator reviewed.

### Pantalla
- **Needs you**: el borrador por terminar, el devuelto por la coordinadora (con su pregunta) y el que espera la firma del padre.
- **Lista**: cuándo, niño, qué fue, estado y familia ("Signed by…"). Filtros por estado y por niño.

### La hoja, en 6 bandas
1. **The child**: un toque en la foto. Fecha de nacimiento y edad salen solas. Un registro por niño.
2. **What happened**:
   - Injury, Illness, Trauma, Incident o Near miss; fecha, hora y lugar; testigo; qué pasó y por qué.
   - Bajo "What happened?" sale el aviso "The family will read this. Don't write other children's names."
   - Los tres cuadros fijos de la muestra pasan a ser opciones ("The child was missing", "The child was taken from the service", "Locked in or out").
3. **The injury or illness**:
   - Solo sale si es Injury, Illness o Trauma.
   - El cuerpo de frente y de espalda: se toca para marcar.
   - Los 10 tipos más comunes, con "More" para el resto.
4. **What you did**:
   - Primeros auxilios y si se dio medicación.
   - Si vino ambulancia o policía y si se fue al médico. Con un Yes (o con alguna de las tres opciones de la banda 2) sale el aviso rojo de **posible incidente grave**: la coordinadora debe avisar al regulador en 24 horas.
   - Cómo evitar que se repita.
5. **Who was told**: el padre (el que recibe los formularios) y la hora. La coordinadora queda avisada sola al enviar. "Otra agencia" y "regulador" los rellena la coordinadora.
6. **Signatures**: la educadora firma; el padre firma en la app.

### Por decidir
- Si los estados son estos o se simplifican: por ejemplo, sin la revisión de la coordinadora cuando no es grave.
- Si va a los dos padres o solo al que recibe los formularios (como en Medical Conditions).
- Si "Near miss" va aquí o es otro registro.
- Cómo y dónde ve la coordinadora los incidentes graves (pantalla sin diseñar).
- La pantalla del padre para leer y firmar (sin diseñar).
- Si con varios niños implicados se ofrece "copy for another child".

## Pendiente
- Risk Assessment: Irene (03/12/2026) quiere estudiarlo con calma antes de diseñarlo.

## Child Safety Concern, menú aparte (04/12/2026)

**Estado: Decidido el menú** (Irene, 04/12/2026: "quizás un menú nuevo Child safety concern en safety bloque?"); **el contenido es Opción**.
- Por qué va aparte de Incident (Claude, 04/12/2026): un incidente se envía a las familias; una preocupación de protección infantil **nunca** debe llegar a ellas, porque puede afectar a la propia familia.
- Va en el bloque Safety, justo después de Incident.
- Propuesta para la pantalla (sin boceto todavía): qué se ha visto u oído, con las palabras exactas del niño; fecha y hora; a qué niño afecta; si hay peligro inmediato (entonces, primero llamar al 000). Se envía solo a la coordinadora; la educadora ve sus envíos y el estado, pero no se comparte con nadie más.
- Por decidir: quién más lo ve en el servicio, si la assistant puede abrirlo y qué hace la coordinadora después (aviso a las autoridades según la ley de WA).
