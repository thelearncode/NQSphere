# Risk Assessments (proceso nuevo)

## Punto de partida (03/12/2026)
- **Decidido** (Irene, 03/12/2026, en `base-menu-basico.md`): "Lo que tenemos para RA no va a continuar". Hace falta un proceso nuevo y claro en el que la educadora participe en la creación de las RA y vaya guiada.
- Lo que ya existe en el código y se puede reutilizar (Claude, revisado el 03/12/2026):
  - la matriz de riesgo de ACECQA (`lib/ra-template/risk-matrix.ts`);
  - las columnas del plan de minimización: Activity, Hazard, Risk, Controls, Who, When (`plan-columns.ts`);
  - la biblioteca de excursiones (`lib/excursion-library`);
  - el envío de authority forms a los padres (`lib/ra-instance/authority-forms.ts`);
  - la renovación, que hoy copia las tablas de adultos (`renewal-carry.ts`);
  - la fecha de vencimiento (`due-date.ts`).
- **Regla ya decidida que se mantiene** (Irene, 26/09/2026, en `due-date.ts`):
  - una RA vale 12 meses desde que se **crea**;
  - una excursión de un solo día vale hasta ese día.

## Lo que pide Irene (03/12/2026)
- **Varios tipos**:
  - excursiones por un lado;
  - por otro, Water hazard, Sleep and rest, Residence environment, Digital devices, Animals, Transport…
- **Renovación**: se hace una copia de todo, se revisa, se firma y la nueva versión se activa.
- **Padres**:
  - reciben los authority forms de las RA que los necesitan;
  - al empezar la renovación se les avisa de que los recibirán.
- **Repositorio de plantillas** de excursiones de todo tipo y de las demás RA.
- **Al copiar una plantilla, la educadora la personaliza**: su procedimiento para subir y bajar del vehículo, y qué medidas toma si hay niños con necesidades especiales. El plan de minimización tiene que quedar personalizado.
- **Un medidor de personalización**: 0 % si es igual que la plantilla, 100 % si se han adaptado todas las líneas del plan.
- **En la lista, ver claramente las fechas de vencimiento y los estados.**
- "Es la parte más importante de todo lo que hemos hecho hasta ahora."

## Propuesta: bocetos de la educadora (03/12/2026)

**Estado: Opción** (propuesta de Claude; pendiente de Irene).

Bocetos:
- `docs/mockups/koolanga-educator-risk-assessments.html`: la lista. Con `#library` abre la biblioteca.
- `docs/mockups/koolanga-educator-ra.html`: personalizar una excursión nueva, Perth Zoo. Con `#renew` abre la renovación de Water hazard.

### Tipos
- **Excursions**:
  - one-off: vale hasta el día del viaje y después queda **Finished**, sin renovación;
  - regular (por ejemplo, todos los martes): 12 meses y se renueva.
- **Your home**: Residence environment, Water hazard, Sleep and rest, Digital devices, Animals y Transport.
  - Una de cada por educadora, obligatoria; 12 meses; se renuevan, nunca se archivan.
- **Quién necesita authority form de los padres**: lo marca el admin en cada plantilla. En el boceto lo llevan las excursiones, Water hazard y Transport.

### Estados (lo que ve la educadora)
1. **Draft**: personalizándola.
2. **With coordinator**: esperando la revisión.
3. **Changes requested**: la coordinadora la devuelve con un comentario.
4. **Active**: aprobada y dentro de fecha.
5. **Renewal due**: activa, pero vence en 30 días o menos.
6. **Renewing**: la versión nueva está en marcha y **la anterior sigue activa**.
7. **Expired**: pasó la fecha sin una versión nueva aprobada. Lo que cubre no se puede hacer; por ejemplo, los niños no van a esa excursión.
8. **Finished**: excursión de un día ya hecha.
9. **Replaced**: versión antigua, guardada en History.

Las firmas de los padres van **aparte del estado**: una columna "Parents" con "3 of 5 signed". Un niño sin firma no va.

### La lista
- **Contadores arriba**, que también filtran: All, **Needs you**, Expired, Due in 30 days, In progress, Waiting for parents y Active.
- **Sin bloque "Needs you" aparte** (Irene, 03/12/2026: "the needs you quizas complica mucho la vista de la lista en si de los ra? quizas podemos poner eso a la derecha del dashboard?"). **Estado: Opción**. Sustituye al bloque del primer boceto. En su lugar:
  - los avisos salen en la columna **To do** del inicio (ver `base-menu-basico.md`);
  - en la tabla, dentro de cada grupo, **primero las que necesitan algo**: caducada, borrador con viaje cercano, vence pronto, cambios pedidos y firmas que faltan;
  - esas filas llevan un **borde de color a la izquierda** (rojo: caducada o cambios pedidos; naranja: borrador o vence pronto; azul: firmas que faltan), **el motivo en una línea bajo el estado** ("Children can't go until you renew it") y el **botón principal** (Renew, Continue, Start renewal, Open, Remind 2);
  - el contador "Needs you" muestra solo esas filas;
  - las excursiones ya hechas (Finished) van al final del grupo.
- **Tabla agrupada** en Excursions y Your home. Columnas:
  - el estado;
  - **Valid until** con la fecha, "in 12 days" o "Expired 5 days ago" en color y una barrita del tiempo que queda;
  - **Personalised**, con su barrita y su %;
  - **Parents**;
  - la acción.
- Pestañas Current e History (versiones antiguas y excursiones hechas).

### Biblioteca (repositorio)
- Dos pestañas: **Excursions** y **Your home**, con las 6.
- **Excursions: lugares reales de Koolanga** (Irene, 04/12/2026; antes eran tipos genéricos como "parque" o "playa"). 11 plantillas: Bathers Park, Joondalup Library, AQWA, Perth Zoo, Landsdale Farm, Morley Shopping Centre, TAFE Playgroup, Yanchep Primary School y las genéricas Bus or train trip, Community event y Other place. Se quitaron Swimming pool or lessons y Beach. Las RA de ejemplo de la lista usan estos mismos lugares (TAFE Playgroup, Perth Zoo, Landsdale Farm, Joondalup Library, Bathers Park y AQWA), cada una con "You have 1" en su tarjeta.
- Cada tarjeta muestra: número de líneas, riesgo más alto, cuántas educadoras la usan y si los padres firman.
- Botón **"Make it yours"**. Las de Your home dicen "You have it", porque solo hay una por casa.

### Personalizar ("Make it yours")
- **Datos que salen solos de lo que ya está en la app (reutilizar)**:
  - el coche y sus sillas, de Transport, con el aviso de si el registro está al día;
  - los niños que van;
  - el ratio (1 adult : 4 children).
- **Líneas "Must be yours"**: la plantilla marca las que no pueden quedarse como están. En el boceto:
  - "Getting in and out of the car", que es el procedimiento de embarque y desembarque;
  - **una línea por cada niño con condición médica o plan de apoyo que va**, creada sola a partir de Medical Conditions y Support Plans, con un consejo de qué escribir.

  Sin ellas no se puede firmar.
- **Cada línea** muestra la actividad, el peligro, el nivel de riesgo (matriz de ACECQA), el texto y su etiqueta:
  - From template;
  - Adapted;
  - Added by you;
  - Not applicable, con motivo;
  - Must be yours.
- **Editar una línea**: se ve "Koolanga's template says…" encima, con el texto de la plantilla, y se escribe la versión propia. Si se guarda sin cambiar nada, sigue contando como plantilla.
- **"Add a line"** para riesgos propios, por ejemplo un punto de encuentro si alguien se pierde.

### El medidor de personalización
- Un semicírculo en el panel de la derecha, siempre visible: "50 % · 7 of 14 lines are yours".
- Debajo, el desglose: From template, Adapted, Added y Not applicable.
- **Cuenta como "tuya"** una línea adaptada, añadida o marcada Not applicable con motivo.
- **Fórmula**: líneas tuyas / todas las líneas. Igual que la plantilla = 0 %.
- Colores: rojo por debajo del 40 %, ámbar del 40 al 69 % y verde desde el 70 %.
- Sale también en la lista, en cada RA.
- Debajo, **"Before you can sign"**: lo que falta, con un enlace a cada línea pendiente.

### Renovación
- **Empezar la renovación hace tres cosas**:
  - copia toda la versión, incluidas las líneas adaptadas: el medidor no vuelve a 0;
  - **avisa a las familias** de que recibirán el nuevo authority form;
  - deja la versión anterior **activa** hasta su fecha.
- **Barra de pasos**: Copy made → Families told → Check every line → Sign → Coordinator approves → Parents sign → Version 3 active.
- **Revisar cada línea**: "Still right" o "Change". No se puede firmar hasta revisarlas todas.
- **Las novedades de la plantilla** desde la versión anterior salen en amarillo ("New in Koolanga's template"). Un resumen de qué cambió va en el panel de la derecha.
- **Al aprobarse**: la versión nueva se activa, la anterior pasa a History y salen los authority forms nuevos.
- La nueva versión vale 12 meses desde que se hizo la copia (regla de 26/09/2026).

### Riesgos del medidor (Claude lo dice explícitamente)
- **Se puede engañar**: cambiar una coma también es "cambiar". Opciones:
  - a) que cuente solo si cambian varias palabras (por ejemplo, 5 o más);
  - b) que la coordinadora vea el texto de la plantilla y el de la educadora lado a lado (ya está en el boceto) y decida;
  - c) usar la revisión con IA que ya existe en el código (`minimisation-ai-review.ts`) para avisar si un cambio es solo de forma.

  Propuesta: a) + b).
- **¿Mínimo para enviar?** Se puede exigir un % mínimo por plantilla (por ejemplo, 50 %). Propuesta: no bloquear por % (las líneas "Must be yours" ya obligan) y que la coordinadora vea el %.

### Por decidir
- Si la regla de los 12 meses sigue siendo desde la creación (decidido el 26/09/2026) o pasa a contar desde la aprobación. Claude cree que es mejor desde la aprobación: un borrador que tarda en aprobarse no pierde validez.
- Cuántos días antes empieza "Renewal due" (el boceto usa 30).
- Qué tipos llevan authority form y si a los dos padres o al que recibe los formularios.
- Qué pasa con un niño cuyo padre no firma una RA de casa (Water hazard, Transport).
- Si una plantilla nueva publicada a mitad de año avisa a las educadoras o espera a la renovación.
- **La pantalla de la coordinadora**: revisar con el medidor y la comparación con la plantilla, aprobar o pedir cambios (sin diseñar).
- **La pantalla del admin**: el repositorio de plantillas, las líneas "Must be yours", qué tipos llevan authority form y las versiones (sin diseñar).
- **La pantalla del padre**: el aviso de renovación y la firma del authority form (sin diseñar).
- Cómo se pasan las RA actuales al proceso nuevo.

## Registro de aparatos digitales (04/12/2026)

**Estado: Decidido el sitio** (Irene, 04/12/2026): una entrada **Digital Devices** en Master Data, después de Transport. **El contenido es Opción** (boceto de Claude).

> 05/12/2026: el registro de aparatos tiene ahora documento propio, `base-digital-devices.md`, con boceto nuevo (`nqsphere-digital-devices.html`). Lo de abajo es la primera idea; lo que vale está allí.

- Por qué no va dentro de la RA de Digital devices (Irene, 04/12/2026): "el servicio debe aprobar ese digital device, el coordinador debería poder tener una lista… si cambia el digital device tendría que cambiar el RA y no tiene sentido".
- **La RA de Digital devices lee el registro, no lo copia**: cambiar o añadir un aparato no cambia la RA; solo el aparato necesita aprobación. En la renovación anual, la coordinadora ve la lista de ese momento.
- Boceto: `docs/mockups/koolanga-educator-digital-devices.html` (`#device` abre el formulario). Copia la pantalla de Transport:
  - "Needs you": un aparato no aprobado con el comentario de la coordinadora ("Fix and send") y otro esperando aprobación ("Remind").
  - Una tarjeta por aparato: tipo, de quién es, estado (Approved, Waiting, Not approved), si hace fotos o vídeos y dónde van, contraseña, quién más lo usa y quién lo aprobó.
  - **Digital Device Form**: el aparato (tipo, marca y modelo, de quién es), fotos y vídeos (si los hace y dónde van; aviso si van a la galería o a una nube personal, por el National Model Code de 2024), quién más lo usa y seguridad (contraseña, bloqueo automático). Botón "Send for approval".
- Por decidir:
  - **La lista de la coordinadora**: todos los aparatos de sus educadoras, filtro por estado y Approve / Not approved con comentario (sin boceto; el menú de la coordinadora está pendiente).
  - Si un aparato aprobado caduca o se revisa cada año con la RA.
  - Si los aparatos de la assistant van aquí o en My Team.
