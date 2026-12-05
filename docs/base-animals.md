# base-animals — Animals (Master Data > Animals de la educadora) como formulario de Forms

Creado: 30/11/2026. Última actualización: 05/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 30/11/2026, en el chat)
- El alta de un animal pasa a ser **un formulario** que se asigna al servicio, para que cada servicio tenga los campos que quiera. Se crea uno **base** "tal y como está ahora"; el servicio usa **el suyo si lo tiene y, si no, el base**. **El base lo tiene el Master**; todos los servicios siempre tienen uno.
- Las preguntas al usuario, en lenguaje sencillo, sin tecnicismos.
- Los Risk Assessments también serán dinámicos más adelante y se podrán **unir campos de un formulario a otro**. Por eso el código guarda lo mínimo.
- El alta debe ser **fácil, como una hoja de papel con Print / Download PDF**, como el alta de la medicación.
- **Registros del veterinario: un campo normal de tipo fichero** ("añade file para registro veterinario").
- **Animals NO es un complex form**: es un formulario para rellenar, sin workflow. Irene eligió **"Pasar a Forms"** y, entre las dos formas de hacerlo, **"Diseño en Forms, pantalla actual"**: el Master diseña las preguntas en Master Data > Forms y las copia a los servicios como cualquier formulario; los animales se siguen viendo como ahora (tarjetas con foto, hoja de papel con PDF, copia en el Risk Assessment).

- **Obligatorios** (Irene, 30/11/2026: "pensaba que solo era obligatorio nombre y fotos, a menos que lo cambie yo en el form"): solo el **nombre** y las **fotos** son obligatorios por código. En la base del Master es obligatorio el **tipo de animal** (Dog, Cat...) además del nombre y las fotos (Irene, 30/11/2026: "en el template del master ponme obligatorio nombre, foto y tipo"); el resto de preguntas nacen **opcionales**. El Master marca como obligatoria la que quiera en Master Data > Forms > Animals. (Antes la base copiaba las obligatorias del formulario viejo: tipo, raza, vacunas, temperamento y "ha mordido".)
- **Animals en formato lista** (Irene, 30/11/2026: "que todo sea parecido... que tenga la foto y el formato pdf, pero la lista como en las otras listas"): las tarjetas se sustituyen por la **lista de siempre** (como Parents y Children): una fila por animal con su **foto** y su nombre, las columnas de su formulario y el número de ficheros, tres puntos (Edit, Archive, Delete; Restore en archivados) y el interruptor Active | Archived (n). Pulsar el nombre o Edit abre la **hoja con formato PDF**. **Opción de Claude**: las columnas son las preguntas marcadas "show in list" en el diseño (Master Data > Forms > Animals); si no hay ninguna marcada, las tres primeras. Se pierde la tarjeta con foto grande.
- **La hoja sigue siendo una ventana flotante** (Irene, 30/11/2026): probó la hoja debajo de las tarjetas y dijo "prefiero como estaba en pantalla flotante". Tarjetas como estaban.
- **Animales archivados** (Irene, 30/11/2026: "como siempre que tenga los archivados, con el mismo sistema de otros sitios, como Medical Conditions"): el interruptor Active | Archived (n) junto al título. SQL `migration_animals_archive.sql` (columna `is_archived`).

## Opción de Claude (provisional; construido el 30/11/2026, solo tipos y lint; sin probar en pantalla)
- **Tipo de Forms `animals`** (`question_form_types`, `system = false`, bloque Master Data, **sin entrada propia en el menú**: `menu_entry = false`). Su diseño es una fila de `question_forms` (`kind = 'animals'`): la base del Master (`fdc_service_id` null) y, si el Master la hace, la copia de un servicio (Assigned, y Publish la pone en uso). Todo el ciclo (Edit, Duplicate, edición de los campos por el FDC admin) es el de cualquier formulario de Forms: nada nuevo que aprender. El servicio usa su copia publicada y, si no la tiene, la base; **sin tipo ni base (antes del SQL) usa las preguntas del código**.
- **Fijos en el código**: el **nombre** y las **fotos** (obligatorias, al menos una; la tarjeta las necesita). Todo lo demás es un campo del diseño.
- **Base** (`defaultAnimalFields`, `lib/record-forms/animals.ts`, y el SQL): tipo de animal (desplegable Dog, Cat, Bird, Reptile, Fish, Small mammal, Other), raza o especie, edad, fecha de la última revisión veterinaria, vacunas (Yes, No, Not applicable), temperamento, "¿ha mordido, arañado o mostrado agresividad?" (Sí/No), "si es sí: qué pasó" y **registros del veterinario** (ficheros). Claves fijas: `animal_type`, `breed`, `age`, `last_vet_check`, `vaccinations`, `temperament`, `has_bitten`, `bite_details`, `vet_records`.
- **Tipo de campo nuevo "Files (PDF or image)"** en el motor de Forms (`lib/record-forms/fields.ts`: `FILE_FIELD_TYPE`, `RECORD_FILE_FORMS`). **Solo lo ofrece el diseñador de Animals**; guardar el diseño de cualquier otro formulario con un campo de ficheros se rechaza (un fichero necesita un sitio donde guardarse y una comprobación de su ruta en el servidor, y solo Animals la tiene). Hasta 10 ficheros por campo, PDF o imagen. Los ficheros se suben al guardar el animal, al bucket privado de documentos de la educadora (tipo `animal_vet`); el servidor comprueba que son de ella y que existen.
- **Se pierde respecto a antes** (limitaciones del motor de Forms): "¿Ha mordido?" ya no pide la explicación **solo cuando la respuesta es Sí** (la explicación es una pregunta aparte, opcional); el aviso rojo "Has bitten" y los colores de vacunas y revisión de la **tarjeta** se van (la tarjeta enseña la foto, el nombre, las tres primeras respuestas y cuántos ficheros tiene). Si quieres un aviso rojo para una pregunta concreta hay que decidir cómo marcarla.
- **Hoja de papel** (`components/animals/animal-form-modal.tsx`, con `Paper`, `Band` y `SheetRow` de la hoja de Medication): "Animal Registration Form", sección 1 "The animal" (nombre y fotos), sección 2 "Details" (las preguntas del diseño) y sección 3 "Files" (los campos de ficheros). Sirve para crear, editar y ver (coordinadora y admin la ven de solo lectura). **Print / Download PDF** en un animal ya guardado.
- **Datos**: columna `educator_animals.extra` (jsonb) con las respuestas por clave de pregunta y, en un campo de ficheros, la lista de ficheros. Las columnas antiguas (tipo, raza, vacunas, `vet_records`...) quedan en la tabla sin usar. SQL **`migration_animals_as_form.sql`**: crea el tipo y la base y pasa las respuestas de los animales que ya existen a las claves nuevas. **Pendiente de que Irene lo ejecute, antes de abrir la app con este código** (después de `migration_animals_form.sql`, que Irene ya ejecutó el 30/11/2026 sin error). **No ejecutar** el SQL de `vet_records` que se dio antes: está incluido.
- **Risk Assessment**: la copia congelada de cada animal guarda sus respuestas como **líneas de texto con el nombre que tenía cada pregunta** (`rows`) y sus ficheros; un cambio posterior del diseño no altera un RA ya hecho. Las copias de antes se siguen leyendo igual. El RA sigue sin poder elegir campos sueltos del animal: eso llega con los RA dinámicos.
- Una respuesta a una pregunta que el servicio quitó (oculta) **se conserva** y no se muestra.
- **Pantalla propia, no del motor**: la dirección `/dashboard/<portal>/m/animals` no existe (`animals` está en `BUILT_SCREEN_SLUGS`) y el tipo no crea entrada de menú; el motor de registros (`form_records`) no se usa para animales.
- Se **deshizo** el intento anterior dentro de Complex forms (tipo `animal`, campo File en los campos extra): ya no existe en el código. Si el Master llegó a abrir Complex forms con ese código, quedó una fila base en `ra_structure` con `kind = 'animal'` (borrador): se puede borrar (SQL aparte en el chat).

## Pendiente
- Ejecutar `migration_animals_as_form.sql` y **probar en pantalla**: Master Data > Forms muestra "Animals"; editar sus campos; Duplicate (elegir servicio) y publicar; la educadora da de alta un animal con foto y fichero, lo edita e imprime; coordinadora y admin lo ven; se crea un Risk Assessment con animales.
- Master Data > Forms > Animals deja cambiar el bloque, la entrada de menú y quién ve qué; para Animals no sirven (la pantalla es del código). Decidir si se ocultan en esa ventana.
- Pasar las **fotos** a campo normal (hoy fijas porque la tarjeta las necesita), con una forma de elegir cuál es la foto de la tarjeta.
- Preguntas que aparecen solo con cierta respuesta (la explicación de "ha mordido").
- Cuando los Risk Assessments sean dinámicos: unir campos del animal con campos del RA.
- Los ficheros que se quitan o se sustituyen quedan en el almacenamiento (el RA guarda copias congeladas que apuntan a ellos).

## Pantalla de la educadora: rediseño de usabilidad (03/12/2026, menú básico de Koolanga)

**Estado: Opción** (boceto de Claude, pendiente de que Irene lo apruebe). Boceto: `docs/mockups/koolanga-educator-animals.html` (http://localhost:4317/koolanga-educator-animals.html, arrancando "mockups"; `#edit` abre la hoja).
- Se mantiene **la lista con foto** (decidido el 30/11/2026) y la hoja "Animal Registration Form" en ventana flotante con Print / Download PDF.
- Bajo el nombre, una etiqueta: el temperamento en verde o **"Has scratched" / "Has bitten" en rojo**. Recupera el aviso rojo que se perdió al pasar a Forms (ver Opción de Claude); hay que decidir cómo se marca qué pregunta da el aviso.
- **Needs you**: "vet check due" (última revisión hace más de 10 meses). **Este aviso no existe**: es Opción.
- En la hoja, el tipo de animal como botones y **"If yes: what happened?" solo sale si la respuesta es Yes** (está en Pendiente: el motor de Forms no lo hace hoy).

## NQSphere: Animals con el motor de formularios (05/12/2026, hilo "Master Data – Animals")

Lo de arriba (30/11 y 03/12/2026) se hizo en `riskcare`. Lo **Decidido** sigue valiendo como guía: el nombre y las fotos obligatorios por código y el tipo obligatorio en la base; lista con foto, como las demás; la hoja en ventana flotante con Print / Download PDF; Active | Archived; los registros del veterinario como campo de ficheros. Lo de `riskcare` (tabla `educator_animals`, `extra`, `question_forms`, `RECORD_FILE_FORMS`) **no se copia**: en NQSphere Animals es un tipo más del motor (`base-formularios.md`, "NQSphere: un solo motor de campos por servicio").

**Estado: Decidido** (Irene, 05/12/2026, tras ver el boceto: "sí, me gusta. construye. e incluye el form para que ya desde el principio se pueda personalizar por servicio"; y sobre el tipo Photos: "con fotos"). Lo que sigue es la propuesta aprobada; lo construido está en "Construido (05/12/2026)". Boceto: `docs/mockups/nqsphere-animals.html` (http://localhost:4317/nqsphere-animals.html). Vistas: `#list`, `#dots`, `#archived`, `#sheet`, `#edit`, `#paper`, `#file`, `#her`, `#assistant`, `#print`, `#relief`.

### 1. El motor aprende "registros en lista"
Hoy el motor guarda **un registro por persona** (`team_profiles`, `homes`: el id del registro es el de la persona). Animals es **una lista por educadora**.
- Tabla **`animals`**: `id` propio, `service_id`, **`educator_id`** (de quién es), `answers`, `archived_at`, quién y cuándo creó y cambió.
- En `lib/forms/records.ts` el tipo dice que es una lista y cuál es la columna del dueño (`educator_id`). Quién ve y edita sale **del dueño**, con la misma regla de siempre (`teamAccess`, `can_see_team_member`, `can_edit_team_member`). Nada nuevo que aprender.
- Lo que se añade al motor, una vez, para todos los maestros con lista (Transport, Other Adults, Digital Devices, después Children y Parents): crear un registro, leer la lista de una persona, archivar, recuperar y borrar.
- Descartado: una tabla común para todos los registros (como `form_records` en `riskcare`). Ya se descartó en `base-formularios.md`: mezcla datos de distinta sensibilidad.

### 2. Preguntas
- **Del sistema** (con candado; se pueden renombrar y mover, no quitar): **Name** y **Photos**, siempre obligatorias (Decidido el 30/11/2026). La lista las necesita.
- **Diseño de partida** (aprobado con el boceto; cada servicio lo cambia en Forms):
  1. The animal: Name, Type of animal (obligatoria, como pidió Irene el 30/11), Photos, Breed or species, Age.
  2. Health: Last vet check, Vaccinations up to date? (Yes, No, Not applicable), Vet records (ficheros).
  3. Behaviour and care hours: Temperament; Has it bitten, scratched or been aggressive?; **What happened? solo si la respuesta es Yes** (el motor ya tiene "Show only if": se recupera lo que se perdió en `riskcare`); y **pregunta nueva** "Where is the animal during care hours?".
- Columnas de la lista ("Show in the list"): Type of animal, Breed or species, Last vet check y Vaccinations.

### 3. Tipo de pregunta nuevo: "Photos" (Decidido, Irene, 05/12/2026: "con fotos")
Hoy "Files" admite imágenes, pero la hoja solo enseña el nombre del fichero. Propuesta: un tipo **Photos** (solo imágenes; se ven en miniatura en la hoja, en la lista y en el papel).
- A favor: la foto se ve donde hace falta (la ficha impresa del animal la lleva); sirve después para Children, Other Adults y Transport.
- En contra: un tipo más en el diseñador; la impresión tiene que esperar a que carguen las fotos.
- Sin él: la lista enseña la primera imagen de "Files" y la hoja solo su nombre.

### 4. Pantallas (una sola, reutilizada)
- **Master Data → Animals** (`/master-data/animals`): los animales de la propia educadora. "Add animal", la lista común (`DataList`) con foto y nombre, las columnas "Show in the list" y el número de ficheros, los tres puntos (Edit, Archive; en archivados, Restore y Delete) y Active | Archived (n).
- Pulsar una fila abre **la hoja en una ventana flotante** (`FormSheet`, la misma de The Team y My Home), con Edit y Print / Download PDF.
- **Desde la ficha de la educadora** (`/master-data/the-team/<id>/animals`): la misma pantalla, con "← nombre". "Her records → Animals" deja de decir "Not built yet" y enseña cuántos tiene ("3 animals · 1 archived").
- Quién edita (Decidido el 04/12/2026, respuesta 8): ella, sus coordinadoras y el Service Admin. Las assistants y las reliefs que trabajan con ella solo ven (sin "Add animal" ni tres puntos).
- **Relief** (`relief_only` = Yes): no tiene Animals ni en la ficha ni en su menú; si abre Animals, un aviso como el de My Home.
- **Borrar**: solo un animal archivado (la regla de los registros de `base-formularios.md`). Borra también sus ficheros.

### 5. Imprimir
- Desde la hoja de un animal: Print / Download PDF de ese animal.
- Desde la ficha de la educadora: nueva casilla **"Animals"** en "What do you want to print?". Una hoja por animal activo, cada una en su página. Los archivados no salen.

### 6. Base de datos (SQL en el chat, lo ejecuta Irene)
- Tabla `animals` con RLS: ver = `can_see_team_member(educator_id)`; crear, cambiar y borrar = `can_edit_team_member(educator_id)`. Un trigger comprueba que la educadora es del mismo servicio y tiene el rol Educator.
- `form_definitions` admite el tipo `animals` (si su columna `kind` tiene una lista cerrada).

### Fuera de esta versión (Pendiente)
- Aviso rojo "Has bitten" en la lista (hay que decidir cómo marca el diseño qué pregunta avisa).
- Aviso "Vet check due" en To do (no existe; sería nuevo).
- Copia del animal en los Risk Assessments: cuando se hagan los RA.

## Construido (05/12/2026), sin probar con datos
Falta que Irene ejecute el SQL (dado en el chat el 05/12/2026): la tabla `animals`, su RLS y su trigger, y que `form_definitions` acepte cualquier tipo del código.
- **El formulario se personaliza por servicio desde el principio** (petición de Irene): el tipo `animals` está en `lib/forms/kinds.ts`, así que sale en Platform → Forms (Create the base, Duplicate for a service) y en Master Data → Forms, con el mismo ciclo que The Team y My Home. Hasta que Irene publique una base, todos usan el diseño de partida del código.
- **Motor** (sirve a todos los maestros con lista):
  - `lib/forms/records.ts`: un tipo con `list` (`ListShape`: columna del dueño, pregunta del nombre, pregunta de las fotos, `homeOnly`, cómo se cuentan). `readList` (la lista de una educadora con sus enlaces), `countList`, `listOwner` (quién puede tener registros: una educadora del servicio, y sin relief si `homeOnly`) e `isRelief`.
  - `lib/forms/answer-actions.ts`: `createRecord`, `setRecordArchived` y `deleteRecord` (solo archivados; borra también sus ficheros). `saveAnswers` actualiza (no crea) un registro de una lista.
  - Tipo de pregunta **Photos** (`lib/forms/types.ts`): JPEG, PNG o WebP, hasta 10 por pregunta. La hoja las enseña en miniatura (al editar, las recién subidas se ven desde el ordenador). En el papel salen como fotos, y la impresión espera a que carguen (máximo 8 segundos). La comprobación del servidor rechaza lo que no sea foto.
  - `components/forms/record-list-view.tsx` + `record-list.tsx`: **la pantalla de lista de cualquier maestro con lista**. Foto y nombre, columnas "Show in the list" (si no hay ninguna marcada, las tres primeras), Files, tres puntos, Active | Archived (n), "Add …", la hoja en ventana grande y la ventana de confirmar Delete.
  - `FormSheet` sabe crear (`createFor`) y avisar al guardar o cancelar (`onSaved`, `onCancel`).
  - `PrintChoice`: cada casilla puede llevar varias hojas (`sheets`).
- **Pantallas**: Master Data → Animals (`/master-data/animals`) y The Team → educadora → Animals (`/master-data/the-team/<id>/animals`), la misma pantalla. En la ficha, "Her records → Animals" enlaza y dice cuántos ("3 animals · 1 archived" o "No animals yet"). "Print / Download PDF" de la ficha tiene "Animals (n)": una hoja por animal activo.
- **Relief**: en su ficha no sale Animals. Si abre su menú Animals, ve el aviso y la lista sin "Add animal" (el servidor también lo rechaza).
- Un animal archivado se ve, pero no se edita: primero Restore.
- **Opción de Claude** (sin preguntar, fácil de cambiar): el aviso "You work with … : you can see her animals, not change them" para quien solo ve; el texto de la ventana de borrar.
- Irene ejecutó el SQL el 05/12/2026, sin error.
- **Probado en pantalla** (Claude, 05/12/2026, como Service Admin de Koolanga, con la educadora Adriana):
  - The Team → Adriana → Animals: la lista vacía con las columnas de "Show in the list".
  - "Add animal": la hoja en ventana. "What happened?" solo sale al contestar Yes. Sin foto, el servidor contesta "Answer "Photos"".
  - Subir una foto: va al almacén sin error (sus reglas aceptan la carpeta `animals`). Se ve en la hoja, en la lista y en el papel.
  - Guardar, Edit (cambiar la edad), Archive, Restore y Delete con su ventana de confirmar.
  - En su ficha, "Her records → Animals" dice "No animals yet · 1 archived" y "1 animal".
  - Print / Download PDF de la ficha: "Animals (1)". Salen tres hojas (ficha profesional, casa y el animal, con su foto). Se leyó la hoja impresa sin abrir el diálogo de imprimir.
  - Master Data → Forms muestra "Animals" ("Uses the Standard design"). Sin errores en la consola.
  - El animal de prueba ("Test Rex") se borró al terminar.
- **No probado**: entrar como educadora (Master Data → Animals), como coordinadora o como assistant (solo ver). Tampoco Platform → Forms (Create the base, Duplicate) para Animals, ni subir un PDF a "Vet records". `npm run typecheck` y `npm run lint`, sin errores.
- **Pendiente**: los ficheros y fotos subidos y no guardados (Cancel) quedan en el almacén sin dueño (como en el resto del motor). Los enlaces de las fotos caducan en una hora: si la página lleva abierta más tiempo, hay que recargarla para imprimir con fotos.
