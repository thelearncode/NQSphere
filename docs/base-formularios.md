# base-formularios — formularios diseñados por el Master

Última actualización: 04/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude y se aplica de forma provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 07/11/2026)
- El Master diseña un tipo de formulario nuevo (por ejemplo Daily Routine): elige en qué menú aparece, qué campos salen en la lista y quién ve, crea y edita qué. Si cambia el diseño, las pantallas se adaptan solas.
- Todos los registros se adaptan al diseño nuevo, también los ya enviados. Sin excepción para All About Me.
- Visibilidad por rol: el admin ve todo; el coordinador ve por chain (el formulario elige qué chains cuentan); la educadora solo lo suyo; los casos especiales se deciden por rol en el diseño.
- El Master no ve nada de lo que rellenan los servicios, absolutamente nada.
- Camino B: primero el motor con un formulario simple nuevo (Daily Routine); después se pasan los tres existentes (All About Me, Self-Assessment, Growth Review).
- La entrada del menú se elige de una lista de las entradas vacías del bloque, o "New entry" (aceptado: "me parece bien").
- El diseño es variable por servicio.
- Master Data > Forms (Irene, 09/11/2026): al lado de "New Form", un desplegable de tipo para filtrar la lista rápido, igual que en Service Data > Forms. Las opciones son los tipos que hay en la lista. Si hay un tipo elegido, "New Form" lo trae preseleccionado (sigue pidiendo para qué servicio es).
- Service Data > Forms del FDC admin (Irene, 09/11/2026): sin pestañas; una sola lista de formularios con un desplegable de tipo. Assignments deja de ser un botón: está en los tres puntos del formulario y abre la ventana que ya existe, con todos los roles y lo que tiene asignado cada uno.

## Opción (provisional, hasta que Irene lo confirme)
- Los registros solo se pueden borrar cuando están archivados.
- Un tipo solo se borra si ningún servicio tiene copia propia ni registros. El mensaje de rechazo dice solo que hay algo, nunca cuánto ni de qué servicio. Aun así, saber que existe algo es una pista mínima; confirmar si vale.
- Copia por servicio: una sola por servicio y tipo; nace Assigned; el servicio sigue usando el diseño del Master hasta que se publica; después no recibe los cambios del original. Mientras está Assigned la edita el Master (campos); publicada, solo el FDC admin del servicio.
- El menú de los tres puntos de un tipo diseñado es **exactamente** el de cualquier otro formulario: Open, Edit, Duplicate, Archive, Delete (Irene, 30/11/2026: "nunca hemos puesto copy for a service, siempre ha sido duplicate"). **Duplicate** pregunta para qué servicio y hace la copia Assigned (lo que antes se llamaba "Copy for a service"). Ya no hay "duplicar como tipo nuevo": para un tipo nuevo se usa New Form > "A new type of form".
- Un tipo que sustituye una entrada vacía conserva su bloque y su entrada; uno con entrada nueva puede cambiar de bloque.
- Un formulario que reemplaza una entrada toma su dirección (el slug del tipo sale de la entrada elegida). "New entry" nunca toma la dirección de una entrada vacía.
- Formularios que se abren desde un botón (07/11/2026): en el diseño se elige "No menu entry (opened from a button)". No tiene entrada de menú, pero sí la misma pantalla (lista, botón de crear, tres puntos y permisos) en la misma dirección `/dashboard/<portal>/m/<slug>`. El botón o enlace es un link normal (`RecordFormLink`, `recordFormHref`) que se pone en la pantalla que toque; `?new=1` abre la ventana de crear y `?open=<id>` abre un registro (solo si la persona puede verlo). El bloque sigue siendo obligatorio porque decide el módulo contratado. La lista de los registros se ve en esa misma pantalla.
- Cada botón se coloca en código junto con Irene, formulario a formulario ("cada nuevo formulario lo crearemos juntos").
- Lista del FDC admin (09/11/2026, propuesta de Claude): columnas Name, Type, Questions, Status y Used by; el desplegable de tipo lista los tres tipos de siempre y los diseñados de los que el servicio tiene copia; "New Form" abre directamente el editor del tipo elegido, o pregunta el tipo si se ven todos. El FDC admin solo crea formularios de los tres tipos de siempre; de un tipo diseñado solo edita los campos de la copia que el Master le publicó (nombre, entrada de menú y reglas son del Master). Assignments solo en Self-Assessment y Growth Review; All About Me mantiene "Set as default" en los tres puntos.
- La pantalla antigua con pestañas queda sin uso para el servicio; los paneles `GrowthFormsPanel` y `AboutMeTemplatesPanel` siguen en el código.

## Animals, un tipo de Forms con pantalla propia (30/11/2026)
**Decidido** (Irene, 30/11/2026: "Pasar a Forms"; "Diseño en Forms, pantalla actual"). El tipo `animals` tiene su diseño en Master Data > Forms (base del Master y copia por servicio, como cualquier formulario) pero **su pantalla es del código** (tarjetas, hoja de papel, copia en el Risk Assessment): no usa `form_records` ni la dirección `/m/animals` (`animals` está en `BUILT_SCREEN_SLUGS`, y el menú no le da entrada). **Opción de Claude**: el motor gana un tipo de campo **ficheros** que solo ofrece el diseñador de Animals (`RECORD_FILE_FORMS`). Todo en `base-animals.md`. SQL `migration_animals_as_form.sql` pendiente de ejecutar. **Sigue sin hacerse** lo del sujeto del registro (un registro aún es de quien lo crea): Animals lo resuelve con su propia tabla `educator_animals`, que es de la educadora.

## NQSphere: un solo motor de campos por servicio (04/12/2026)

**Pedido de Irene** (04/12/2026, hilo "Master Data – The Team"): "no quiero nada fijo, prefiero que montes ya un motor que me vaya a permitir cambiar los campos según el servicio. Me da igual que sea lo que tenemos, muchos forms que indican los datos a pedir, u otra cosa. Piensa qué es lo mejor y dame una propuesta antes de que sigamos con The Team." Es la regla del 21/11/2026 ("nada de contenido en el código"), ahora desde el principio.

**Estado: Decidido el planteamiento** (Irene, 04/12/2026: "haz el motor, seguimos con The Team, My Home y cada maestro, dejando padres y niños para el final"). Los detalles de abajo son **Opción** de Claude mientras Irene no diga otra cosa. Boceto: `docs/mockups/nqsphere-forms-engine.html` (`#list`, `#design`, `#preview`).

**Qué falló en `riskcare`**: cinco motores de formularios distintos (`forms`, `question-forms`, `record-forms`, `complex-forms`, `visit-forms`), y Animals acabó con pantalla y tabla propias porque el motor genérico de registros no le servía.

**Propuesta: un solo motor que diseña, dibuja y comprueba. Los datos se guardan en la tabla de cada maestro.**
1. **Un diseño por tipo de registro** (tabla `form_definitions`): The Team (team member), My Home, Animals, vehicle, car seat, Other Adults, Digital Devices; después Children y Parents. Cada diseño tiene secciones (las bandas numeradas de la hoja) y preguntas.
2. **Cada pregunta**: texto, ayuda, tipo, obligatoria o no, "sale en la lista" y "solo si" (otra pregunta tiene cierta respuesta; por ejemplo, el certificado de la valla solo si hay piscina). Tiene una clave fija que no cambia nunca, aunque se cambie el texto.
3. **Tipos de pregunta**: texto corto, texto largo, número, fecha, Yes/No, elegir una, elegir varias, teléfono, email, dirección (Geoscape), ficheros (PDF o imagen), foto, y "texto para leer" (instrucciones, sin respuesta).
4. **Preguntas del sistema** (con candado): solo las que la app necesita para funcionar (por ejemplo, la dirección en My Home; la fecha de nacimiento en The Team). Se pueden renombrar y mover, pero no quitar ni cambiar de tipo. Todo lo demás lo decide el diseño.
5. **Dónde se guardan las respuestas**: en la tabla de cada maestro (`team_profiles`, `homes`, `animals`…), en una columna `answers` con las respuestas por clave. Cada maestro conserva su propia seguridad (RLS) y su módulo de facturación. **Cambio al construir (Opción, 04/12/2026)**: las preguntas del sistema **no** se copian a columnas propias; quien las necesite las lee de `answers` por su clave fija (`answers->>'date_of_birth'`). Dos sitios para el mismo dato acaban diciendo cosas distintas. Si un día hace falta un índice, se añade sobre `answers`.
6. **Una sola hoja en el código**: la hoja de papel con bandas y Print / Download PDF se dibuja sola desde el diseño, para crear, editar y ver. Una sola comprobación en el servidor (obligatorias, tipos, "solo si"). Las columnas de cada lista salen de "sale en la lista". Una sola subida de ficheros.
7. **Ciclo** (el de Forms y Complex forms, ya decidido en `riskcare`): Irene diseña la **base** → **Duplicate for a service** → la copia nace **Assigned** (Irene la adapta; el servicio sigue con la base) → **Publish** → la copia es del servicio y su admin la edita. Un servicio sin copia usa la base. Irene nunca ve lo que rellena un servicio.
8. **Cambios en un diseño publicado**: se trabajan en un borrador y se publican. Al publicar valen para todos los registros. Quitar una pregunta no borra respuestas: dejan de verse. Una pregunta con respuestas no cambia de tipo (se crea otra).

**Por qué así y no de otra forma:**
- Contra "una tabla de registros para todo" (como `form_records` en `riskcare`): mezcla datos de distinta sensibilidad en una tabla, complica la seguridad por tipo y los avisos de caducidad. En `riskcare`, Animals ya tuvo que salirse.
- Contra "campos fijos en el código": Irene no lo quiere y no escala a muchos servicios.
- El coste: cada maestro sigue teniendo su tabla y su pantalla de lista (pequeñas). El motor (diseñador, hoja, comprobación, ficheros) se hace una vez.
- Más adelante, el mismo motor da la cabecera de los Complex forms (RA, Medication…) y los pasos con formulario de los procesos, como ya pasaba en `riskcare` con el editor de cabecera de los RA.

**Fuera de la primera versión**: grupos que se repiten (una tabla de filas), campos calculados, preguntas que leen otros datos (los niños de la educadora) y condiciones de varios niveles.

**Orden propuesto**: primero el motor con dos diseños, The Team (ficha profesional) y My Home, que son los siguientes de este hilo. Después, cada maestro (Animals, Transport, Other Adults, Digital Devices) solo añade su diseño base y su lista.

**Preguntas para Irene**:
1. Contestada: sí ("haz el motor").
2. ¿Dónde edita el admin del servicio sus formularios? Propuesta: una entrada "Forms" en Master Data con una cadena propia (`MASTER_DATA.FORMS`), que Irene da al Service Admin.
3. ¿Los cambios de un servicio van en borrador y se publican (propuesta) o valen al guardar?
4. Ficheros: falta decidir dónde se guardan. Propuesta: un almacenamiento privado, separado por servicio; cada fichero solo lo ve quien puede ver el registro.

### Construido (04/12/2026), sin probar con datos
Falta que Irene ejecute el SQL (dado en el chat): códigos, `form_definitions`, `team_profiles`, `homes`, el almacén `form-files` y sus reglas.
- **Código**: `lib/forms/` (`types`, `kinds` con los dos tipos y su diseño de partida, `content` = reglas del diseño, `answers` = reglas de las respuestas, `read`, `records` = qué tabla guarda cada tipo, `answer-actions`, `design-actions`, `status`) y `components/forms/` (`form-sheet` = la hoja, `form-designer`, `design-page`, `record-sheet`, `form-list-actions`).
- **Pantallas**: Platform → Forms (`/platform/forms`, cadena `PLATFORM.FORMS.MANAGE`): un tipo por fila con su base y, debajo, las copias de los servicios; Create the base, Edit, Duplicate for a service y borrar lo que nunca se publicó. Master Data → Forms (`/master-data/forms`, cadena `MASTER_DATA.FORMS`, módulo Basic, para el Service Admin): con copia propia, el diseñador; sin ella, el formulario que usa, para verlo.
- **Qué diseño usa un servicio**: su copia publicada; si no, la base publicada; si no, el "Standard design" del código (el de partida), para que las pantallas funcionen antes de que Irene publique nada.
- **Diseñador**: secciones (renombrar, subir, bajar, quitar), preguntas (añadir, mover, cambiar de sección, quitar), texto, ayuda, tipo, obligatoria, "Show in the list", respuestas para elegir, "Show only if" y, en The Team, "Only for" (roles). Preview con la hoja de verdad. Save draft, Publish y Discard draft.
- **Hoja**: ver, Edit, Save, Print (solo la hoja va al papel). Subir ficheros desde el navegador al almacén privado; se ven con enlaces que caducan en una hora.
- **Respuestas**: nunca se pierden por cambiar el diseño. Lo que la hoja no enseña (pregunta quitada, sección de otro rol, pregunta escondida por "Show only if") conserva su respuesta. Un fichero quitado de una pregunta visible se borra del almacén.
- **No hecho** (Opción): ~~el tipo "Photo" del boceto no existe aparte~~ y ~~las columnas de las listas aún no se usan~~: hechos los dos el 05/12/2026 con Animals (ver abajo). Los ficheros subidos y no guardados (Cancel) quedan en el almacén sin dueño; se pueden limpiar más adelante.

### Registros en lista y tipo Photos (05/12/2026, hilo "Master Data – Animals")
**Decidido** (Irene, 05/12/2026: "sí, me gusta. construye"; "con fotos"). Detalle en `base-animals.md`, "Construido (05/12/2026)".
- El motor guarda también **listas por educadora**: cada registro tiene su id y una columna con su dueña (`educator_id`); quién ve y cambia sale de la dueña (la misma regla de siempre). Un maestro con lista se une con: su tipo en `kinds.ts`, una línea en `records.ts` con `list`, su tabla (SQL) y dos páginas que usan `RecordList` (`components/forms/record-list.tsx`).
- Tipo de pregunta **Photos**: solo imágenes, que se ven en la hoja, en la lista (la primera) y en el papel.
- "Show in the list" ya decide las columnas de las listas; si no hay ninguna marcada, las tres primeras preguntas.
- `form_definitions` ya no limita los tipos en la base de datos (si lo hacía): solo comprueba el formato de la clave. La lista de tipos es la del código (`kinds.ts`).

### Tipo "Tick to agree" y listas con aprobación (05/12/2026, hilo "Master Data – Digital Devices")
**Opción** de Claude, construida para Digital Devices (ver `base-digital-devices.md`, "Construido"):
- Tipo de pregunta **Tick to agree** (`agree`): una frase con una casilla, para declaraciones. Si es obligatoria, hay que marcarla para guardar. En papel sale con su casilla y "Agreed". No sale como columna de las listas.
- **Listas con aprobación**: un maestro con lista puede decir en `records.ts` que cada registro se aprueba (`approval`), quién puede tenerlo (`owners`, roles) y los motivos de archivar (`archiveReasons`). Con eso la lista común añade la columna Approval, la franja encima de la hoja, la ventana para decidir y el motivo al archivar (`components/forms/record-approval.tsx`). Lo de quién aprueba y cuándo cambia el estado lo hace la base de datos (una función por maestro y un trigger), no la pantalla.
- "Show in the list" decide también las columnas de "datos básicos" del informe del maestro (Reports), con la misma función (`listFields`).

### Pregunta enlazada y columna contada (05/12/2026, hilo "Master Data – Transport")
- **Pregunta enlazada** (`SystemField.linked`): una pregunta del sistema de varias opciones cuyas respuestas son los registros activos de otra lista de la misma persona. Primer uso: Car seat → "Used in", que elige entre sus vehículos activos.
  - La app rellena las opciones al leer la lista y al guardar (`fillLinked` y `keepLinkedPicks`, en `lib/forms/records.ts`). Un registro archivado deja de ofrecerse.
  - En el diseñador no se escriben sus respuestas.
  - Se nombran con `ListShape.detailKey`, por ejemplo "Toyota Kluger (ABC-123)".
- **Columna contada** (`counts` en `RecordList`/`RecordListView`): un número por registro que calcula la app, no una pregunta. Ejemplo: Car seats en la lista de vehículos.
- Detalle en `base-transport.md`, apartado "Construido (05/12/2026)".

### Publish solo si hay cambios (06/12/2026, hilo GENERAL)
- **Decidido y hecho** (Irene, 06/12/2026: "sí, hazlo"), después de publicar dos veces por error la base de Other Adults (salía v2). Se puso otra vez en v1 con SQL en el chat: el número es solo un contador, no se guardan las versiones anteriores, y los registros no apuntan a ninguna versión.
- Publish se apaga si el diseño es igual a lo publicado (al pasar por encima dice "Nothing to publish: it is the same as what is published."). El servidor lo comprueba también (`publishDraft`) y no sube la versión. Un formulario que nunca se publicó se puede publicar siempre.
- Probado: tipos y lint. **No probado en pantalla**: la sesión del navegador no tenía acceso a Forms.

## Pendiente
- Daily Routine ya no será el primer formulario del motor (Irene, 09/11/2026: "es más completo, no usaremos la funcionalidad que ya tenemos"). Tiene pantalla propia, ver `base-daily-routine.md`. Decidir qué formulario simple hace de primero con el motor (o si el motor se queda como está).
- Edición de los campos de la copia por el FDC admin: construida el 09/11/2026 en la lista nueva de Service Data > Forms; falta probarla.
- El (i) de Service Data > Forms: los textos por pestaña ya no se muestran en la lista nueva.
- Formularios que se abren desde un botón: confirmar que la lista en la misma pantalla es donde se ven los registros, y quién es el sujeto (niño, persona). El sujeto no está construido: hace falta saber qué educadoras responden de cada niño para que el coordinador y la educadora vean lo suyo.
- SQL de `menu_entry` (columna en `question_form_types`) pendiente de ejecutar por Irene. Hasta entonces los formularios por botón no se pueden crear (la app lo avisa) y todos los tipos cuentan como "en el menú".
- Extras: adjuntos, imprimir o exportar, estados, alertas, padres como usuarios.
- Pasar los tres formularios existentes al motor (primero el diseño, luego los ya rellenados).
- Chains: el filtro por chain solo cuenta las de educadoras; las de coordinadores y asistentes no tienen tipo en la base de datos.
- Un registro aún no tiene sujeto: la propiedad es solo de quien lo crea.
