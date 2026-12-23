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

## Lo que pide Irene (23/12/2026)

Bocetos: http://localhost:4317/nqsphere-ra.html (inicio, cuadrícula, lista, biblioteca, analytics y settings) y http://localhost:4317/nqsphere-ra-editor.html (el RA por dentro, el formulario del padre y la biblioteca del admin). Entonces no había **nada programado**; lo programado está al final, en «Construido en la app».

**Decidido** (Irene, 23/12/2026, en el chat; donde choque con la propuesta del 03/12, vale esto):
- Hay una **biblioteca** de risk assessments que sirve de base para hacer otros.
- **Crean coordinadoras y educadoras**; empiece quien empiece, **firman las dos**.
- **Tipos**, y el servicio puede añadir más: Water hazards, Animal risk, Digital devices, Emergency, Sleep and rest, Transport, Residence environment, Overnight, Hot surfaces y excursiones (regulares y casual).
- **Mismo formato en todos**; cada tipo tiene sus secciones; todos, fechas y firmas. En las excursiones, una sección es **Supervision**.
- **El servicio decide** qué tipos hay, cuáles son **obligatorios**, qué plantillas publica en la biblioteca (Irene puede crear muchas que el admin ve; él decide cuáles publica y puede crear las suyas) y qué **filas son obligatorias** en cada plantilla.
- **Excursiones**: una plantilla base genérica, sin nada particular de un sitio; y en la biblioteca, las de sus ficheros (AQWA, Landsdale Farm, Perth Zoo) completas, mejoradas y con sus imágenes.
- **Claude mejora el plan de minimización** de cada plantilla antes de crearla.
- **IA con el crédito del usuario**: mejorar una línea; pedir una línea nueva escribiendo de qué va (por ejemplo, "barbacoas en el parque"), que se añade solo si confirma que la ha revisado; y crear todas las líneas de una vez.
- **Matriz**: Unlikely × Major = **Medium**.
- **Al abrir Risk Assessments, la educadora ve las suyas**, no la biblioteca.
- **Lo que reciben los padres** (el RA o una frase) lo pone **el servicio en Settings**, para todos: no lo elige quien escribe el RA ni se decide ahí.
- **Analytics**: los ratios de RA van en la sección que ya existe (ver `base-readiness.md`).
- **Inicio**: si hoy no puede ir a una excursión porque falta una firma, se lo dice, **sin un cuadro por excursión** (ver `base-menu-basico.md`).
- **Cuadrícula por niño**: ver `base-safe-care.md`.

**Opción** (Claude):
- Las suyas en **tarjetas** (Irene: "quizás debería tener el formato gráfico que tiene la librería, con cajas"). **Aviso**: contradice lo decidido el 22/12 (la lista de la educadora es la común, la misma para todos los roles). Claude recomienda la lista común y dejar las tarjetas en la biblioteca; el boceto enseña las dos. (Segunda ronda, abajo.)
- Lo que reciben los padres se pone en la **rueda** de Risk Assessments (service admin), junto a: bloquear una excursión si falta el plan médico o la medicación, pedir el motivo si una línea sigue High y el límite de 40 °C en superficies calientes.

**Pendiente**:
- **Fotos de las plantillas de excursión**: en varias salen niños y otras personas, y una de AQWA tiene la marca de agua de un banco de imágenes. No se han puesto en los bocetos del repositorio. Antes de publicar las plantillas hay que quitarlas o tener permiso.

## Segunda ronda sobre los bocetos (23/12/2026)

**Decidido** (Irene, 23/12/2026):
- Al crear un RA **no hay que pasar siempre por la biblioteca**: puede ser **el blanco de su tipo** (la plantilla creada con un mínimo, que el servicio libera), **en blanco desde el principio**, o uno de la biblioteca.
- **Antes de usar la IA se da una estimación**, como ya se hace en otra parte del sistema y con el precio ya decidido (`base-ai-credit.md`).

**Tarjetas o lista** (aclarado en la tercera ronda, abajo). Irene dijo en el mismo mensaje "ok deja la lista comun por ahora en RA" y "En este caso me gustan las tarjetas en la lista de RA para la educadora, es mas visual". Claude lo ha leído así: **tarjetas para la educadora** y la lista común para los demás (en el boceto se cambia con Cards / List). Las tarjetas serían una excepción a la regla del 22/12 (`base-listas.md`, que salió de Care > Support Plans). Claude la ve asumible: una educadora tiene pocos RA y la tarjeta se reutiliza de la biblioteca.

**Opción** (Claude):
- "New risk assessment" abre una ventana: **para qué es** (el tipo) y **desde dónde empieza** (el blanco del tipo, vacío o la biblioteca). Los de casa que ya tiene salen apagados.
- **Vacío desde cero**: solo las secciones del tipo. Las **filas obligatorias del servicio siguen haciendo falta para firmar** (botón "Add them"); si no, empezar de cero sería la forma de saltárselas.
- La ventana de la IA copia la de Policies (`components/ai/ai-start-window.tsx`): dos opciones con "up to A$…", el crédito y "You pay what is really used, never more than the amount shown". Los precios del boceto son de ejemplo. Los botones de IA llevan el morado de la app (decidido el 09/12/2026).

## Tercera ronda: colores y orden (23/12/2026)

**Decidido** (Irene, 23/12/2026):
- **Tarjetas** para la educadora. Lo del 22/12 lo dijo porque su versión "era un mess y no se entendia nada".
- En la lista de excursiones y en las tarjetas, **se ordena por color**: rojas, "renewal soon", "in progress" y verdes.
- Hace falta **una leyenda de colores** para saber qué es cada cosa.
- En el inicio, **Outings es la lista de excursiones** de la versión anterior (ver `base-menu-basico.md`).

**Opción** (Claude, en el boceto):
- Cuatro palabras iguales en todas las pantallas: **Action needed** (rojo), **Renewal soon** (naranja), **In progress** (azul) y **All good** (verde). Cada fila o tarjeta puede decir algo más concreto ("Can't go", "Expired", "Waiting for parents"), siempre con su color.
- En las tarjetas, los botones de color **son la leyenda y también filtran**; sustituyen a los siete filtros de antes.
- **Una tarjeta esperando firmas de padres es azul** (lo que Irene decidió para Readiness el 21/12: "esperando al padre" es In progress). En el inicio, la misma excursión sale **roja** si un niño que está hoy no tiene firma: ahí la pregunta es si puede ir.
- Los colores solo dicen el estado: los iconos de las tarjetas y la barra de "% personalised" van en gris.
- Un padre que dice que no es una respuesta: la tarjeta no queda pendiente; en el inicio sale "Can't go" si el niño está hoy.
- Las excursiones de las tarjetas son la misma lista que Outings (una sola fuente).

**Decidido** (Irene, 23/12/2026): Readiness, ya programado, pasa a las mismas cuatro palabras. Hecho en la app (`base-readiness.md`).

## Velocímetro de personalización (23/12/2026)

**Decidido** (Irene, 23/12/2026): los RA llevan un indicador tipo velocímetro del **nivel de personalización desde la plantilla** (poner su mapa, sus datos, cambiar líneas). Pidió a Claude pensar cómo ponerlo y calcularlo. Es la idea de "El medidor de personalización" de arriba (boceto `koolanga-educator-ra.html`).

**Decidido** (Irene, 23/12/2026, "si"): se calcula **mitad datos y mitad líneas**.

**Opción** (Claude, en el boceto `nqsphere-ra-editor.html`; sustituye la fórmula y los colores de aquella sección):
- Datos: lo que pide cada tipo (mapa o plano, fotos, datos del sitio o de la casa y, en excursiones, la supervisión), todos con el mismo peso. Líneas: las suyas entre las que puede cambiar (las required no cuentan).
- Una línea es suya si la **cambia** (al menos 5 palabras), la **añade** o la marca **no aplica** con motivo. La coordinadora ve al lado el texto de la plantilla.
- 0 % = la plantilla tal cual. **No es un aprobado**: para firmar solo mandan las líneas obligatorias.
- Al pulsarlo sale **qué falta para hacerlo suyo**, con un botón en cada punto.
- **Si se empieza vacío no hay velocímetro**: no hay plantilla con la que comparar.
- **Un solo color (gris oscuro)**, sin rojo ni verde: con la leyenda nueva, rojo querría decir "hay que hacer algo".
- En el editor, arriba a la derecha, igual para educadora y coordinadora. En tarjetas y lista se queda la barrita.
- En la app: el velocímetro que ya tiene Growth Plan (`components/growth/plan-gauge.tsx`), sacado a un componente común.

## Dentro del RA: datos, ruta y transporte (23/12/2026)

**Decidido** (Irene, 23/12/2026):
- En **Details** salen solos el **nombre de la educadora** y su **dirección**, que es el origen del viaje.
- La ruta **puede tener más de una parada**.
- En **Transport and procedures** no van los niños: una excursión puede ser para todo el año y no se sabe quién irá cada vez. Lo que hay que **confirmar es que tienen sus sillas o cinturones** (hoy ponen un texto).
- Las **sillas salen del maestro de la educadora** (Transport) y **la educadora tiene que marcar la casilla**.
- **Details** estaba muy comprimido: los primeros datos van bien, pero **Proposed activities** tiene que ser un cuadro mayor.
- **Adults attending** viene relleno por defecto con **la educadora**.

**Opción** (Claude, en el boceto; sustituye "los niños que van" de la propuesta del 03/12):
- Sección propia **Route** en excursiones y transporte: casa → paradas → casa (como en riskcare), con horas; la duración se calcula sola y el mapa va ahí.
- Details ya no repite destino, horas, medio de transporte ni sillas. En vez de la lista de niños, **Number of children (at most)**: quién va se apunta en la asistencia antes de salir.
- Transport: medio de transporte y vehículo (con hasta cuándo valen su registro y su seguro); casilla **"Yes, seatbelt and restraint requirements are met"** con el texto de siempre, y debajo las sillas de ese vehículo **sacadas de Transport**, con "Renewal soon" si caducan pronto.
- **Sin la casilla la educadora no puede firmar**, así que el RA no llega a estar activo; la coordinadora sí puede firmar antes. Queda quién la marcó y cuándo. A pie o en transporte público no se pide.
- En la tabla de sillas, además: si cumple **AS/NZS 1754** y si la montó un instalador autorizado.
- Details en cuatro columnas para los datos cortos; los textos largos ocupan lo ancho.
- Adults attending es una lista (nombre, rol, formación): la de la educadora sale de sus formaciones y se añaden otros adultos.

## Checklist y los niños en el plan (23/12/2026)

**Decidido** (Irene, 23/12/2026):
- Habiendo checklist, **Details no lleva "Items to take"**.
- En la **checklist se pueden añadir cosas** y viene **toda marcada** por defecto.
- Si la educadora tiene niños con **condición médica, plan de apoyo, requisito de padres o court order**, sale en el plan de minimización **una línea por cada uno de los cuatro tipos**, **marcada en rojo**, para que explique sus estrategias.
- En las excursiones, cada línea indica **por qué está ahí, con los nombres de los niños y lo que les pasa**. El recuadro **se queda mientras escribe** y **desaparece en la versión que va a los padres** (Irene, 23/12/2026; sustituye a "que desaparezca al escribir").
- En la copia de padres, las cuatro líneas van como **una sola frase privada** (Irene, 23/12/2026: "me gusta asi").
- La copia de padres, tanto si la piden como si va con el authority form, **lleva todas las secciones** del RA (Irene, 23/12/2026).

**Opción** (Claude, en el boceto):
- Toda marcada **en excursiones y transporte** (es lo que se lleva). En las de casa son comprobaciones (alarmas, valla, agua en cubos) y siguen sin marcar hasta que Irene lo decida.
- Las cuatro líneas salen en **todos los tipos**, arriba del plan. Dejan de estar en rojo cuando se escribe qué hace (5 palabras o más). **Sin las cuatro no firma ninguna de las dos.**
- Lo escrito en un RA se puede **copiar** a otro.
- Los nombres salen solo en la pantalla de la educadora y la coordinadora: no se guardan en el texto del RA.
- Si escribe el **nombre de un niño**, la línea sigue en rojo y lo avisa.
- Fuera de la copia de padres: Authority forms (es la pantalla de envío, con las otras familias), recuadros y notas internas, quién duerme dónde, y en Details los datos de otras personas (carnet de conducir, contacto de emergencia, hijos y padres, alergias de niños). En la app la copia se genera sin esos datos; no basta con ocultarlos.

**Pendiente**:
- ¿Las checklists de casa también vienen marcadas? **Por ahora no** (Irene, 23/12/2026: "por ahora no, tengo que verlo"); en el boceto siguen sin marcar.

## Huecos de la plantilla y firma (23/12/2026)

**Decidido** (Irene, 23/12/2026: "Sí, impídelo"):
- **No se puede firmar** un RA mientras quede sin rellenar un hueco de la plantilla (como «[15]»).
- Una línea **required** es obligatoria y **la educadora no la puede editar** (Irene, 23/12/2026: "cuando dice required, es obligatorio y no se puede editar con la educadora"). Lo que el servicio quiera que no se cambie, va en una línea required.
- El aviso de calor **sale de «Do not go if»**: si el servicio lo quiere obligatorio, va en una **línea required**, y está puesta en **todas las plantillas de excursión** (Irene, 23/12/2026: "quita esa primera linea de alli. el servicio tendra que crear una linea obligatoria si la quiere. de hecho ponla tu en todas las excursioens templates").
- La regla del calor va **dentro de la línea required «Weather, sun and heat»** que ya tenían las cinco, no en una línea aparte (Irene, 23/12/2026: "No, así está"): "Do not go if the forecast maximum is 35°C or above, or there is a severe weather, smoke or fire warning" y "Return or shelter if a warning is issued during the outing", en lugar de "Cancel or return for extreme heat, storm or smoke warnings".

**Opción** (Claude, en el boceto):
- En una línea required **no hay hueco para la educadora**: el número lo pone el servicio en la biblioteca y ella lo ve fijo. Tampoco sale Improve with AI, no lleva «Yours» y no cuenta en el velocímetro.
- Lo mismo con ese número donde se repite: la frecuencia de las revisiones de sueño (Details y Sleep areas) y el límite de 40 °C (Details) salen fijos, "set by your service".
- En una línea que no es required, un hueco lo rellena la educadora en su sitio. Hoy los únicos huecos suyos son los **tres teléfonos** de Emergency.
- Bloquea **las dos firmas**. Junto a las firmas, un aviso dice cuántos faltan y dónde, con un botón que lleva al primero.
- Cambiar un valor después de una firma **la anula**; con las dos firmas el hueco ya no se puede tocar.

## Construido en la app (23/12/2026)

**Decidido** (Irene, 23/12/2026: "si ya esa todo empieza a construir y cuando lo vea funcionando te voy diciendo"): programar lo diseñado.

**Estado: programado, sin probar con sesión ni con la base de datos.** El SQL se entregó en el chat el 23/12 y lo ejecuta Irene (tablas `risk_assessments`, `risk_assessment_signatures` y `risk_assessment_events`, sus reglas, y el permiso de Risk Assessments para Educator, Coordinator y Service Admin).

Dentro (menú Safety > Risk Assessments):
- **Lista**: la educadora en tarjetas, con la leyenda de colores que filtra y ordenadas por color; quien coordina, en la lista común. Active / Archived.
- **New risk assessment**: tipo y desde dónde (el blanco del tipo, vacío o la biblioteca). Una de cada tipo de casa por educadora.
- **Library**: 14 plantillas (una en blanco por cada uno de los 11 tipos, más AQWA, Landsdale Farm y Perth Zoo). Solo texto, sin fotos.
- **El RA por dentro**: secciones de cada tipo, datos de la educadora traídos de sus maestros, ruta con paradas, casilla de sillas y cinturones, plan de minimización (líneas required fijas, líneas rojas de los niños, añadir, cambiar, no aplica), checklist, velocímetro, las dos firmas y el historial.
- **Después de firmar**: no se cambia; "Make a new copy" (la anterior sigue activa hasta que la copia tiene las dos firmas) y "Archive".

Por dónde está el código: `app/(app)/safety/risk-assessments/`, `components/risk/`, `lib/risk/`.

**Opción** (Claude, decidido al programar; pendiente de que Irene lo vea):
- Botón **Save**, como en el resto de la app (si sales por un enlace, guarda antes), en vez del "Saved automatically" del boceto.
- El RA usa **su matriz 5×5** (con Unlikely × Major = Medium) y los planes médicos siguen con la de ACECQA: hay **dos matrices** en la app.
- Un nombre de niño que también es una palabra corriente (Will, May, Hope…) solo cuenta si se escribe con mayúscula.

**Pendiente** (no programado):
- Los botones de IA.
- Authority form, copia para los padres y firma de los padres.
- La parte del admin: tipos nuevos, publicar plantillas, filas required del servicio (hoy vienen las de la biblioteca) y los ajustes de la rueda.
- La cuadrícula por niño (`base-safe-care.md`), el aviso del inicio y los ratios de Readiness.
- Las fotos de las plantillas.

## Elegir un sitio de la biblioteca al crear (23/12/2026)

**Decidido** (Irene, 23/12/2026, probando la app): los sitios de la biblioteca **no van como botones de opción** en "New risk assessment": puede haber muchas excursiones.

**Decidido** (Irene, 23/12/2026: "si, me gusta el boceta para sustiruir los radiobuttons"): el boceto `nqsphere-ra.html#new`. Tres opciones fijas: el blanco del tipo, **un sitio de la biblioteca** y vacío. Con la segunda sale una caja para **buscar por nombre** (`components/app-shell/search-select.tsx`, la de las listas de personas). El nombre de la excursión queda relleno con el sitio. **Estado: programado.**

**Opción** (Claude, programado; pendiente de que Irene lo vea):
- Los sitios salen en **Regular y en Casual** (hasta ahora solo en Regular). En Casual se añaden solas las líneas required del blanco de Casual que el sitio no tiene (hoy, "First visit and planning") y no se copia su horario regular.
- Desde la biblioteca, "Make it yours" abre la misma ventana con el sitio ya elegido; en las tarjetas los sitios ponen "Excursion place".

## Ratio y adultos (23/12/2026)

**Decidido** (Irene, 23/12/2026): "el ratio debe crearse cuando diga los niños y los adultos attending", y cada fila de **Adults attending** lleva una casilla de **cuenta para el ratio**. **Estado: programado.**

**Opción** (Claude, programado):
- El ratio no se escribe: sale de "Number of children (at most)" y de los adultos marcados (1:4, 2:7). Se ve debajo de la tabla y en Supervision.
- La educadora viene marcada; los adultos que se añaden, sin marcar.
- "Of them, preschool age or under" pasa de Supervision a Details, junto al número de niños.
- El texto del sitio de la biblioteca ("1:7 maximum…") se ve debajo como "Advised for this place".
- Aviso en rojo con más de 7 niños o más de 4 en edad preescolar (reg 124): otros adultos no suben ese límite. **Solo avisa; no impide firmar.**

**Pendiente**:
- ¿Impedir firmar cuando se pasa del límite? Una salida de dos educadoras juntas, apuntada en un solo RA, lo pasaría siendo correcta.
- En los RA creados antes de este cambio la casilla de la educadora sale sin marcar: se marca a mano.
