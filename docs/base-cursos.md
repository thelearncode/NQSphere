# base-cursos — cursos obligatorios, documentos obligatorios, My Training, fecha Due y validación

Última actualización: 08/12/2026 (motor de cursos nuevo, lo construido en los pasos 1 a 3 y el enlace con las policies; el resto es del 07/11/2026). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude y se aplica de forma provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 07/11/2026)
- En la lista de My Training debe salir la fecha en la que cada curso vence (Due).
- La fecha Due de los cursos que no son In-house es el valor "Valid until (optional)" del certificado.
- Al crear un curso (Service Data > Values > Courses), se decide si el valor Valid until es opcional o no.
- En My Training, al añadir el certificado, la persona tiene que informar Valid until si el curso lo marca como obligatorio.
- Validación: cuando alguien sube un curso obligatorio o un documento obligatorio y guarda, llega un aviso a quien lo supervisa y el curso o documento queda en estado corto "To validate" (en morado, porque es una respuesta de alguien). Cuando el responsable lo comprueba, modifica si hace falta y graba, queda validado.
- Admin y coordinador validan desde el aviso del dashboard People o entrando en el menú Documents o Training del bloque People y viendo ese estado.
- El menú Training vuelve al bloque People de admin y coordinador (se había quitado hoy por CE-31, a favor de Courses > Reporting). Esa lista incluye también los cursos In-house.
- Quién valida (respuesta de Irene): cualquiera que vea a la persona en su Team.
- Lo ya subido queda validado. Si la persona edita lo subido, vuelve a "To validate".
- Mientras está en "To validate", el curso o documento cuenta como entregado (deja de estar en rojo "Pending") y se ve en morado.

- Cursos de la plataforma: en su definición, en Settings, se indica si tienen due date, es decir el periodo en el que hay que repetirlos (renewal). El periodo se da en meses o años.
- Los cursos que el servicio compra no se pueden cambiar, salvo los settings: el servicio puede cambiar los settings actuales más este campo de renewal.

- Imagen de un curso (del servicio o del Master): tiene un tamaño fijo, el del curso actual de la librería (proporción 16:9). Si suben una foto más grande, hay una herramienta de zoom y de mover para elegir qué trozo de la foto subida queda en el curso.
- Los botones de la columna de acciones de las listas tienen que estar alineados, a la misma distancia del borde derecho.

- La ventana de validar (training o documento) muestra una vista previa del fichero que subió la persona (imagen o PDF), para que el responsable pueda leer la fecha.

- Si un admin o un coordinador ve la línea (un curso o documento obligatorio pendiente de subir), puede hacer el upload por la educadora, la asistente o quien sea: tiene la opción de upload y rellena los datos que rellenaría la persona.

## Opción (provisional, hasta que Irene lo confirme)
- Upload por otra persona: en People > Documents, la fila "Pending upload" tiene el botón Upload, que abre el mismo formulario de la persona con el tipo fijo. En People > Training, la fila "Missing" tiene el botón Add certificate, con el mismo formulario de training (sin imagen ni etiquetas personales, que son de ella). Los ficheros van a la carpeta de ella y el registro se guarda como suyo, con las mismas reglas (Valid until obligatorio si el curso lo pide, caducidad del documento, etc.).
- Lo que sube un responsable por otra persona no pasa por "To validate": ya lo ha visto quien lo sube. Queda en el registro de auditoría quién lo subió y por quién.
- Quién puede: el admin, para cualquier persona; el coordinador, para los trainings de las personas que ve en People > Training y para los documentos de educadoras (misma regla que archivar y validar). Nadie sube por sí mismo desde esa pantalla. Un curso hecho en la plataforma no se sube.
- Solo se sube desde las filas pendientes; no hay editar ni sustituir un documento ya subido por otra persona.
- Ventana de validar: ancha, con la vista previa a la izquierda (alto 55 % de la pantalla; con varios ficheros, una pestaña por fichero; "Open in a new tab" para verlo a pantalla completa) y las fechas a la derecha. Un fichero que no es imagen ni PDF (Word, Excel) no se puede ver ahí y solo se abre en otra pestaña.
- La imagen del curso se guarda siempre a 1280 x 720 px, JPEG, con la parte que elige la persona (arrastrar para mover, deslizador para zoom hasta 4 veces; nunca más pequeña que el marco). Las imágenes de cursos ya creados no se tocan hasta que alguien cambie la imagen.
- Alineación: en una lista donde alguna fila tiene el menú de tres puntos, las filas que solo tienen el botón con borde reservan el hueco de los tres puntos. Es una regla de la lista común, así que afecta a todas las pantallas que usan la lista.
- Renewal: ya existía el ajuste "Certificate valid for (months)" (`courses.validity_months`, 1 a 120 meses, vacío = no caduca). Pasa a llamarse "Renewal period" y se pide con número y unidad (Months / Years); se sigue guardando en meses, y se muestra en años si son años enteros. No hace falta SQL para el campo en sí. La fecha Due de la persona es el día que completa el curso más ese periodo, y es el "valid until" de su certificado.
- Cursos comprados: los settings que cambia el servicio se guardan por servicio y curso en la tabla nueva `course_service_settings` (SQL `migration_course_service_settings.sql`); el curso del Master no se toca. Sustituyen a los del Master solo para la gente de ese servicio, desde ese momento.
- Valid until de un certificado = fecha en que se consiguió + renewal period (Irene 07/11/2026). Se calcula al completar el curso y se recalcula en todos los certificados ya emitidos cada vez que cambia el renewal del curso (en el editor, o en los settings de un curso comprado). Así las listas, las alertas, el reporting y el propio certificado, que imprime el Valid until, coinciden. Sin renewal, el certificado queda sin valid until.
- Dónde se cambian: en Courses > Manage, donde los cursos comprados salen en la misma lista que los propios (marcados "Platform course" / "Bought") con una única acción, Settings; y también en el detalle del curso (Training > Courses), sección "Settings for your service". Solo para el FDC admin y solo en un curso que el Master ha publicado para su servicio. El formulario es el mismo que el del editor de cursos propios. No tienen editor, ni editar datos, ni archivar ni borrar.
- En My Training, un curso In-house completado muestra en Due la fecha de renovación (valid until de su certificado).
- Columna "Due" en My Training, después de Date. En un curso In-house sale la fecha límite con la que se asignó (solo mientras no esté completado); en el resto sale Valid until. En rojo si ya pasó.
- Un curso obligatorio pendiente (sin certificado) no tiene fecha Due: sale "—" hasta que se sube el certificado.
- El ajuste Optional / Required vive en el curso (columna `valid_until_required`, SQL `migration_compulsory_valid_until.sql`). Por defecto Optional, también para los cursos que ya existen.
- El mismo formulario sirve a la lista del Master (que se copia a los servicios nuevos) y a la del servicio. No aparece en un curso ligado a un curso de la plataforma, porque ahí no se sube certificado.
- Si el curso lo exige, también se comprueba al editar el training: no se puede vaciar Valid until después.
- Validación (SQL `migration_validation_pending.sql`): columnas `validation_pending`, `validated_at`, `validated_by` en `trainings` y en `educator_documents`.
- Qué se valida: un training que responde a un curso obligatorio para esa persona (no los de plataforma) y un documento de un tipo obligatorio. No se valida lo que sube un admin ni lo que el admin sube en nombre de otra persona. Nadie valida lo suyo.
- El responsable solo corrige fechas: en un training, Start, End y Valid until; en un documento, la fecha de emisión (la de caducidad sale de ella). El certificado o los ficheros no se tocan.
- Un coordinador solo valida documentos de educadoras (misma regla que archivar en People > Documents, `COORDINATOR_CAN_EDIT_EDUCATOR_DATA`). Los trainings los valida cualquiera que la vea en People > Training.
- Aviso: dos alertas moradas nuevas en el dashboard People de admin y coordinador (AL-S13 training, AL-S14 documento), una por cada pendiente, con la persona. Se calculan al cargar el dashboard.
- La lista People > Training tiene una columna Progress nueva para los cursos In-house.

## Motor de cursos nuevo (hilo "People – Courses", 06/12/2026)
Boceto: `docs/mockups/nqsphere-courses.html` (http://localhost:4317/nqsphere-courses.html; abajo a la derecha, selector de vistas: Learner (la lección como página larga), Author (el editor), Courses (la pantalla del servicio, con la tienda y Manage) y Master (vender); también `#learn`, `#author`, `#catalogue` y `#master`).

### Decidido (Irene, 06/12/2026, en el chat)
- Preparar el **motor para crear cursos y para verlos**, pensando en integrarlo con Growth Plan.
- **Venta**: la master ofrece cursos y el servicio los puede **comprar** para tenerlos en su plataforma.
- El motor de creación de `riskcare` **no gusta**: hay que mejorarlo muchísimo, con la mejor ingeniería posible y **usando el interfaz gráfico ya definido** (el de los bocetos).
- Lo ideal: **cursos modernos, donde una lección progresa en una página larga**. Si no se pudiera, como mínimo **vídeos y fotos**.
- **Vídeo (Irene, 06/12/2026)**: los vídeos **estarán en YouTube o Vimeo**; el bloque Video es solo un enlace. No se suben ficheros de vídeo (ni almacén de vídeo, ni servicio de vídeo de pago).
- **Cobro (Irene, 06/12/2026)**: "estamos en fase de desarrollo, no tengo que cobrar nada"; se acabará con todo (facturación incluida) **antes de entrar en producción**. Hasta entonces no se factura nada. **Cambiado el 08/12/2026**: comprar un curso sí genera factura (ver "Comprar un curso"); cobrar de verdad sigue para producción.
- **Tema (Irene, 06/12/2026: "ok, 3 o 4 estilos")**: el curso tiene un **tema de 3 o 4 estilos** en vez de fuente y colores por bloque.

### Lo que había en `riskcare` (leído por Claude, 06/12/2026)
- Unas 3.000 líneas de lógica y 3.700 de pantallas, 9 ficheros de migración SQL propios de cursos. Lo bueno que se queda: **versiones** (un borrador por curso; lo publicado queda congelado y cada persona termina la versión que empezó), la **corrección del quiz en el servidor** (las respuestas correctas no viajan al navegador), el certificado con "valid until", los ajustes por servicio y la compra con solicitud.
- Lo que limita: la lección era un **formulario de cajas apiladas** (se escribe en un sitio y se ve en otro, con una vista previa aparte); **siete bloques** y todos de lectura (sin nada que hacer dentro de la lección); el **quiz era una lección aparte**; la lección se cerraba a mano con "Mark complete & continue"; el vídeo solo era un **enlace** de YouTube o Vimeo; **fuente y colores por bloque**, que dan cursos desiguales.

### Propuesta de Claude (06/12/2026) — Estado: Opción
**Sí se puede hacer la página larga que avanza, y no es más difícil que la lección por pasos de antes: es más simple** (un solo tipo de lección en vez de dos). Vídeos y fotos entran en la primera versión.

1. **Estructura**: Curso → Capítulos → Lecciones. **Una lección es una página larga hecha de bloques**, uno detrás de otro. El quiz deja de ser una lección: es un bloque más, dentro de la página.
2. **Registro de bloques** (ajustado al construir, 08/12/2026): cada tipo de bloque tiene su definición (`lib/courses/content.ts`), sus reglas (`rules.ts`) y su pieza de pantalla (`components/courses/blocks/`); un único sitio dice qué pieza dibuja cada tipo (`block-view.tsx`). No es "un solo fichero" como se propuso al principio (Next.js separa lo del servidor y lo de pantalla), pero si a un bloque nuevo le falta algo, **la comprobación de tipos falla**. Primera lista (18; antes se dijo 14 por error):
   - Texto: **Heading**, **Text** (el editor de texto que ya tenemos), **Notice** (info / importante / aviso).
   - Medios: **Image**, **Gallery**, **Video**, **Audio**, **File to download**, **Link card**.
   - Diseño: **Two columns**, **Accordion**, **Tabs**, **Divider**.
   - Interactivos: **Question** (una respuesta, varias o verdadero/falso), **Reflection** (la persona escribe; queda en su registro y solo la ven ella y su coordinadora), **"I understand"** (casilla de lectura, para políticas), **Continue gate** y **Graded quiz** (el examen final con nota de aprobado).
3. **La página del alumno** (boceto `#learn`): cabecera fina con el progreso y una **línea de lectura** que sigue el scroll; esquema del curso a la izquierda (en el móvil, un cajón); el contenido aparece con un fundido suave al llegar (se apaga si la persona tiene "reducir movimiento"). Lo que hace que **la página avance**: un bloque puede ser **obligatorio** (ver el vídeo hasta el 90 %, contestar bien una pregunta, marcar "I understand") y puede ser una **puerta**: lo de debajo queda desenfocado hasta cumplirlo. La lección se da por completada **sola** cuando los obligatorios están hechos; no hay botón de "marcar como hecho". El sitio donde se quedó se guarda y vuelve a él.
4. **El editor** (boceto `#author`): **el lienzo es la propia página**, lo que ves es lo que verá el alumno. Un "+" entre bloques abre el catálogo (con buscador; también "/" dentro de un texto), se arrastran los bloques (ratón, dedo y teclado), el panel de la derecha tiene los ajustes del bloque seleccionado, deshacer y rehacer, **autoguardado del borrador**, interruptor **Edit / Preview** y **escritorio / móvil** con el mismo visor que usa el alumno (no hay una vista previa distinta que pueda salir diferente). Fuente y colores **por bloque desaparecen**: el curso tiene **un tema** (3 o 4 estilos hechos con la paleta de NQSphere) y siempre combina.
5. **Vídeo y fotos** (**Decidido** por Irene el 06/12/2026: los vídeos van en YouTube o Vimeo): el bloque Video es un **enlace de YouTube o Vimeo** (se comprueba que lo sea y se incrusta; portada y subtítulos son los del propio vídeo). Con "debe verlo": se usa el reproductor de YouTube o Vimeo para avisar del 90 %; se anota en el servidor, pero lo manda el navegador, así que sirve para formación, no es a prueba de trampas. Como el bloque guarda "una fuente y un enlace", si algún día hiciera falta otra fuente se añade sin tocar los cursos hechos. Aviso: un vídeo de YouTube privado no se ve; hay que usar "no listado" (o Vimeo con permiso de incrustar). Fotos: se reducen en el navegador (ya existe), con **mover y zoom** como la imagen del curso (16:9, ya decidido arriba) y **descripción para lectores de pantalla**. **Las fotos de un curso que se vende se guardan una sola vez** en una carpeta de la plataforma: los servicios que lo compran las ven con enlace firmado y **no gastan su espacio ni su cuota**.
6. **Datos** (sin SQL todavía; irá en el chat al construir; unas nueve tablas): `courses` (de la plataforma o de un servicio), `course_versions` (contenido en JSON con número de esquema, un borrador y las publicadas congeladas), **`course_version_keys`** (las respuestas correctas **aparte**, que ningún alumno puede leer: aunque haya un fallo en una pantalla, no se escapan), `course_access` (qué servicio tiene qué curso: propio, comprado o gratis, con el precio del momento), `course_service_settings` (ya decidido arriba), `course_enrolments` (con la **versión fijada**), `course_block_progress` (por bloque, no por scroll), `course_answers` (intentos) y los certificados. Los datos de una persona son del servicio (nada se comparte entre servicios); el contenido de un curso de la plataforma lo leen los servicios que lo tienen. Se guarda y se valida con una función pura (la misma al guardar y al publicar), con un máximo de bloques y de tamaño.
7. **Venta** (boceto `#catalogue` pestaña "NQSphere store" y `#master`): la master pone **precio por servicio** (cobro único, ya decidido antes), a quién se ofrece (servicios con el módulo People, todos, o nadie) y el renewal. El servicio ve la **tienda** dentro de Courses: previsualiza el curso, y **Request** (o **Add** si es gratis). La master **aprueba** y el servicio lo tiene al momento; el precio se guarda con la solicitud. **Cobro** (**Decidido** el 06/12/2026: no se cobra nada en desarrollo; se termina antes de producción): la primera versión **no factura**. El precio y la solicitud quedan guardados y preparados, y la factura (una por solicitud, como en `riskcare`) se enlaza cuando se construya la facturación, antes de producción. **Opción**: la solicitud y la aprobación de la master se mantienen, para poder probar el recorrido. Un curso comprado **no se edita**, solo sus settings (ya decidido arriba). Cuando la master publica una versión nueva: quien ya empezó termina la que empezó, los nuevos reciben la nueva, y "pedir que repitan el curso" es un interruptor.
8. **Enlaces con el resto** (pocas funciones pequeñas, sin que Growth entre en las tablas de cursos): lista de cursos para elegir (título, duración, etiqueta QA1–QA7), progreso de una persona en un curso y el hecho "curso completado", que marca hecha la acción de Growth Plan y trae el certificado como evidencia (paso 4 de `base-growth-plan.md`). También: To do (curso por hacer o por vencer), Calendar (fechas Due, `base-calendario.md`) y My Training (renewal y valid until, ya decididos arriba).
9. **Dónde va**: `People > Courses` para el alumno, `Manage` para quien gestiona (con la lista común `data-list`, y una autorización nueva "Edit Courses" que sustituye a la de `riskcare`) y `Platform > Courses` para la master. **Una sola pantalla y un solo editor para todos los roles**, incluido el de la master.
10. **Qué se añade en el código** (para que lo sepas antes): el editor de texto, la subida de ficheros y las listas ya están. Haría falta **una librería nueva para arrastrar** (`@dnd-kit`, con versión fija) y una carpeta de la plataforma en el almacén actual para las fotos de los cursos de la master (el límite de 10 MB por fichero basta para fotos; sin vídeo no hace falta otro almacén).
11. **Alternativa descartada**: hacer el curso como **un único documento de texto enriquecido** (estilo Notion, con Tiptap). Es más cómodo de escribir, pero cuesta mucho más validarlo, separar las respuestas correctas, controlar puertas y versiones y sacarlo a PDF. Con bloques sí se puede, y de ahí sale casi lo mismo para quien escribe.
12. **Dónde propongo llevarte la contraria a `riskcare`** (regla: decirlo antes de aplicarlo): (a) quitar fuente y colores por bloque a favor de un tema; (b) quitar el quiz como lección aparte; (c) cerrar la lección sola, sin botón. Si los quieres como estaban, se mantienen.

### Orden de construcción propuesto (Opción)
1. **Bloques y página del alumno** con un curso de ejemplo (sin tablas): para ver y tocar el aspecto antes de seguir.
2. **El editor**, con borradores, versiones y subida de fotos (los vídeos son enlaces).
3. **El alumno de verdad**: matrícula, progreso, preguntas corregidas en el servidor, certificado y renewal.
4. **Tienda y venta**, y los settings por servicio.
5. **Enlaces**: Growth Plan, My Training, To do y Calendar.

### Probado (boceto, 06/12/2026)
- El **boceto** en el navegador (vista alumno: reproducir el vídeo, respuesta mala y buena, puerta que se abre, contador de pasos; vistas del editor, del servicio y de la master se ven bien). No probado: el interruptor de móvil del editor.

## Construido (08/12/2026, Irene: "empieza a construir"; paso 1: bloques y página del alumno con un curso de ejemplo)
**Estado: construido en el código; sin tablas ni SQL.**
- **People > Courses** (`/people/courses`): una tarjeta del curso de ejemplo "Partnering with Families" con su avance y Start / Continue / Review. Pide la autorización `PEOPLE.COURSES`.
- **El curso a pantalla completa** (`/people/courses/<curso>`, grupo `app/(player)`, sin menú lateral): esquema a la izquierda (cajón en el móvil), cabecera con "n of m done", línea de lectura, lecciones en orden, puertas, lección que se completa sola, vuelta a donde se quedó y "Take me there" al paso que falta.
- **Los 18 bloques** se ven en el curso de ejemplo. Las **preguntas y el quiz se corrigen en el servidor** (`lib/courses/actions.ts`); las respuestas correctas no van al navegador.
- **Vídeo**: enlace de YouTube o Vimeo; cuenta como visto cuando se ha reproducido el 90 % (saltar al final no cuenta). La app habla con el reproductor por mensajes, sin cargar código de YouTube o Vimeo en la página. Si el reproductor no contesta en 12 segundos, sale "I have watched it".
- **Opción de Claude, para que Irene confirme**:
  - Lo que queda detrás de una puerta se ve como unas líneas borrosas de relleno, no como el contenido real desenfocado del boceto (así no se carga antes de tiempo).
  - Tres estilos (Classic, Warm, Bold), con un selector **solo en el curso de ejemplo** para compararlos.
  - Una pregunta de una sola respuesta se corrige al pulsarla; la de varias, con "Check answer". La explicación solo sale al acertar (en el quiz, al aprobar).
  - El quiz se puede repetir sin límite; guarda la mejor nota.
- **Provisional**: el curso de ejemplo está en el código (`lib/courses/sample.ts` y `public/courses-sample/`) y **el avance y las reflexiones se guardan solo en el navegador**. Desaparece al llegar las tablas.
- **Sin hacer en este paso**: editor, tablas, matrícula, certificado, tienda, enlaces con Growth Plan, imprimir.
- **Probado**: `npm run typecheck` y `npm run lint` limpios; las reglas (puertas, pasos, orden, corrección, enlaces de vídeo, tiempo visto) con un guion aparte; el recorrido entero del curso en el navegador (puertas, respuesta mala y buena, reflexión, "I understand", pestañas, quiz suspendido y aprobado, "Course completed"), la tarjeta y el tamaño móvil. La prueba en pantalla se hizo con una página temporal sin login, ya borrada.
- **No probado**: las dos páginas reales con un usuario que haya entrado; que un vídeo llegue al 90 % reproduciéndolo (el panel de pruebas pausa YouTube; ese paso se dio por hecho a mano); un vídeo de Vimeo; el sonido; la descarga del fichero; el estilo Bold a la vista; el aviso "I have watched it"; un móvil de verdad (solo el tamaño en el navegador).

## Construido (08/12/2026, Irene: "Sí, el editor"; paso 2: el editor, borradores, versiones y fotos)
**Estado: construido en el código. SQL ejecutado por Irene (08/12/2026)**: ya está dentro del editor con un curso nuevo.
- **Dónde**: People > Courses > **Manage courses** (`/people/courses/manage`) para el servicio y **Platform > Courses** (`/platform/courses`) para la master. La misma lista y el mismo editor para los dos. Autorizaciones nuevas: `PEOPLE.COURSES.MANAGE` y `PLATFORM.COURSES.MANAGE`.
- **Lista** (componente común): título, estado (Draft / Published / Changes not published), versión, lecciones y fecha; New course, Edit, Archive / Restore y Delete (solo si nunca se publicó).
- **Editor** (como el boceto `#author`): capítulos y lecciones a la izquierda, la página de la lección en el centro (se escribe sobre ella) y los ajustes a la derecha. "+" entre bloques (y "Add a block" al final) que abre el catálogo en una **ventana centrada** con buscador (cambio del 08/12/2026: el desplegable del final se cortaba por arriba, lo vio Irene); mover (arrastrando o con flechas), duplicar, borrar; deshacer y rehacer; **se guarda solo**; Preview con el mismo visor del alumno (ordenador o móvil); Publish dice antes qué falta y lleva hasta ello; Discard changes vuelve a lo publicado.
- **Datos**: tres tablas (`courses`, `course_versions`, `course_version_keys`). Todo lo que se escribe pasa por funciones de la base de datos, así que **lo publicado no se puede modificar**. Si dos personas editan el mismo curso, la segunda recibe un aviso en vez de pisar a la primera. Las respuestas correctas van en su tabla, que un alumno no puede leer.
- **Fotos**: se elige la parte que se ve (16:9, mover y zoom), también la portada del curso. Van a la carpeta del curso en el almacén actual.
- **Alumno**: un curso publicado sale ya en People > Courses de su servicio, junto al de ejemplo. El avance sigue guardándose solo en el navegador (paso 3).
- **Opción de Claude, para que Irene confirme**:
  - Solo el **Service Admin** edita cursos de entrada; a la coordinadora se le puede dar en Roles and Authorizations (confirmado por Irene, ver "Cursos obligatorios").
  - Arrastrar bloques está hecho sin librería nueva (`@dnd-kit`, propuesto en el punto 10, **no hace falta**). En el esquema de la izquierda se mueve con flechas, no arrastrando.
  - Borrar un bloque, lección o capítulo no pide confirmación: Undo lo recupera.
  - Ficheros para descargar: solo PDF y fotos (lo que admite hoy el almacén). Sonido: MP3 y M4A.
- **Sin hacer** (del boceto): abrir el catálogo con "/" dentro de un texto y las fotos dentro de un bloque de texto (se usa el bloque Image). Los ficheros que se quitan de un curso se quedan en el almacén.
- **Probado**: `npm run typecheck` y `npm run lint` limpios; con un guion aparte, la limpieza del contenido (ficheros de otro curso o servicio fuera, enlaces peligrosos fuera, respuestas correctas separadas), lo que impide publicar y los cambios del editor; en el navegador, con una página temporal sin login y un guardado de mentira (ya borrada): añadir y escribir bloques, marcar la respuesta correcta, guardado solo, deshacer y rehacer, duplicar, arrastrar, capítulos y lecciones, ajustes del curso, avisos antes de publicar, publicar, recorte y subida de una foto, vista previa sin lecciones bloqueadas y tamaño móvil. Las páginas reales compilan.
- **No probado**: **casi nada contra Supabase** (guardar, publicar, archivar, borrar, subir ficheros y los permisos); las pantallas con un usuario que haya entrado (Irene ya ha creado un curso y abierto el editor); la vista previa dentro del editor; la lista de cursos; arrastrar con el dedo.

## Cursos y policies (para quien haga las policies)

### Decidido (Irene, 08/12/2026)
- Cuando un curso hable de una **policy**, **enlaza directamente con la policy activa**: si la policy cambia, **no hay que cambiar el curso**. Otro hilo hace las policies.

### Opción de Claude (08/12/2026)
- Será un **bloque nuevo "Policy"** que guarda **qué policy es**, nunca su texto ni una versión; al abrir la lección se enseña la versión activa en ese momento.
- Por eso cada policy necesita un **identificador que no cambie entre versiones** y una forma de leer "la versión activa de esta policy".
- En un curso de la **master** (el que se vende), el enlace tiene que ser **por tema** (la misma clave en todos los servicios): cada servicio ve **su** policy. Si un servicio no la tiene, hay que decidir qué se enseña.

### Construido (08/12/2026, hilo "Governance – Policies")
- El bloque **Policy** está en el código para los cursos **del servicio** (no en los de la master): se elige la policy en una lista. Ver `base-policies.md`. Irene ya lo ha usado con una policy de Koolanga (08/12/2026).
- **Decidido** (Irene, 08/12/2026): la policy **no se abre en otra pestaña con los menús**, sino en una **ventana encima del curso, solo con la policy**. Construido: versión en vigor, con sus fechas y Amendments. **Probado**: tipos, lint y la ventana en el navegador con texto inventado. **No probado**: con una policy real y un usuario que haya entrado.

### Cursos de la master: enlace por tema (08/12/2026), construido
Irene pide poder insertar en un curso una de las policies. Boceto: `docs/mockups/nqsphere-course-policy.html` (http://localhost:4317/nqsphere-course-policy.html). El bloque de los cursos del servicio se ha visto en pantalla con datos inventados (elegir la policy y la tarjeta).
- **Opción de Claude, construida así**: en un curso de la master el bloque Policy pide un **tema** (texto libre que propone los ya usados, no una lista aparte que mantener). Cada servicio ve la policy en vigor **cuyo título contiene el tema**; si la suya se llama de otra manera, la master la elige en **Platform > Services > el servicio > Policies in courses** (una fila por tema usado). Sin policy: "Policy about “...”: ask your service for it.". Es más simple que el boceto.

### Pendiente
- Si la policy cambia, ¿quien ya marcó "I understand" o completó el curso tiene que **volver a leerla**? (Claude propone que eso lo pida la propia policy, no el curso.)

## Construido (08/12/2026, Irene: "Sí, paso 3"; el alumno de verdad, certificado y seguimiento)
**Estado: construido en el código. SQL del progreso ejecutado por Irene (08/12/2026).** Falta probarlo con usuarios de verdad.
- **El avance se guarda en la base de datos** (ya no en el navegador): bloques hechos, lecciones, reflexiones y mejor nota del quiz. Cada persona **termina la versión que empezó**. El alumno no puede escribir nada directamente en la base: lo escribe el servidor tras comprobarlo, así que un certificado no se puede fabricar desde el navegador.
- **Certificado** al completar (`/people/courses/certificate/<id>`), para imprimir o guardar en PDF. En People > Courses: estado en cada tarjeta y la lista **My certificates** (también de cursos ya archivados).
- **Renovación**: "Renewal period" en los ajustes del curso (meses o años); se aplica al momento a todos los certificados, sin publicar. "Valid until" no se guarda: se calcula (fecha de completado + periodo, ya decidido arriba).
- **Team progress** (`/people/courses/team`): asignar un curso a personas con fecha límite y ver quién lo ha hecho (lista común). Autorización nueva `PEOPLE.COURSES.ASSIGN`.
- **El curso de ejemplo se ha quitado.**
- **Opción de Claude, para que Irene confirme**:
  - Asigna y ve el seguimiento el **Service Admin** (todo el equipo) y la **coordinadora** (solo las suyas).
  - Todo el equipo con Courses **ve todos los cursos publicados** y puede empezarlos por su cuenta (ver abajo Compulsory / Optional).
  - "Take it again" aparece **60 días antes** de caducar. Volver a asignar un curso ya completado pide repetirlo.
  - Un curso completado se puede releer sin que cambie nada.
  - Las **reflexiones solo las lee quien las escribe**. La idea anterior era que también las viera su coordinadora: no hay todavía pantalla para eso.
- **Sin hacer**: Calendar y My Training (paso 5; los avisos en To do ya están, ver abajo); historial de cada intento del quiz (solo la mejor nota); imprimir un curso.
- **Probado**: `npm run typecheck` y `npm run lint` limpios; con un guion aparte, lo que el servidor se cree y lo que no, cuándo se completa una lección y el curso, la renovación y los estados; en el navegador, con una página temporal sin login y un guardado de mentira (ya borrada): guardado al avanzar, aviso si no guarda, botón del certificado, tarjetas, certificado (también a tamaño móvil), ventana de asignar y campo de renovación. De paso se arregló que las "Quality areas" de los ajustes se salían del panel.
- **No probado**: **nada contra Supabase** (el SQL, guardar el avance, corregir, asignar, permisos de cada rol); imprimir de verdad el certificado; las pantallas con un usuario que haya entrado.

### Fallo al corregir (08/12/2026)
- Irene: al pulsar "Submit answers" salía "You can't open this course.".
- **Causa**: la clave de servicio no tenía permiso sobre las tablas del alumno (en este proyecto las tablas nuevas no lo dan solas y el SQL de cursos no lo concedía). **Arreglado**: Irene ejecutó el SQL de permisos y confirmó que ya funciona (08/12/2026). Para el SQL de tablas nuevas que escriba el servidor: incluir el permiso a `service_role`.
- En el código, si no se pueden leer las respuestas ahora se dice así y el motivo queda en el registro del servidor.

## Cursos obligatorios y renovación automática (08/12/2026)

> Training y My Training (certificados de fuera y qué es obligatorio): ver `base-training.md`. **Decidido** (Irene, 08/12/2026): lo obligatorio se dice en Training y la rueda de Courses desaparece. **Construido el mismo día**: la rueda y Team progress ya no existen. Donde abajo diga "la rueda", ahora es **Training > What we ask for**; donde diga "Team progress", **Training > All training**. El SQL de Training sustituye al de la rueda.

### Decidido (Irene, 08/12/2026, en el chat)
- Un curso **obligatorio** con caducidad se **vuelve a asignar solo** cuando el certificado va a caducar. **El sistema lo hace solo.**
- El admin lo configura **por curso, en la rueda**: si es obligatorio, cada cuándo se hace y cuánto tiempo antes se asigna.
- Obligatorio **por rol** (como los documentos).
- El sistema **solo renueva**: la primera vez no se asigna sola.
- La persona tiene que saber **qué tiene que hacer sí o sí**; **el resto son opcionales**.
- **Crear y publicar cursos**: solo quien tiene la autorización; será el **admin** y, si acaso, las **coordinadoras**. (La educadora no crea cursos: solo los hace.)
- Al **asignar** un curso a una persona, le llega un **email** (además del aviso en To do). La educadora puede apuntarse por su cuenta a los demás.
- En People > Courses los cursos **no se separan** en dos secciones: el obligatorio se **marca en la esquina** de la tarjeta (Irene, 08/12/2026).
- **Team progress** dice **por qué** es obligatorio: **Compulsory (role)**, **Compulsory (assigned)** o las dos, y el botón se llama **Remove assignment**, porque solo se quita la asignación, no la obligación del rol (Irene, 08/12/2026).

### Opción de Claude (construido, a confirmar)
- Dos tipos para la persona, con el mismo nombre en todas las pantallas: **Compulsory** (obligatorio para su rol, o asignado a ella) y **Optional**. Asignar un curso lo hace obligatorio para esa persona.
- La marca de la tarjeta es **icono + la palabra Compulsory** (un icono solo no se entiende, y en el móvil no hay texto al pasar por encima). Los obligatorios pendientes salen los primeros.
- Un curso obligatorio por rol y no hecho sale como **Compulsory** y en **To do** (con número en el menú Courses) aunque nadie lo haya asignado; no tiene fecha límite salvo que se le asigne una.
- La renovación se asigna con **fecha límite = día en que caduca**; por defecto **60 días antes**. La base de datos lo revisa **cada hora** y también al guardar la rueda.
- Solo se puede quitar ("Remove") lo asignado a mano; una renovación automática volvería sola.
- "Done again every" de los cursos del servicio está **solo en la rueda** (se quita de los ajustes del editor; los cursos de la master lo siguen teniendo en el editor).
- **Team progress** tiene la columna **Type** y muestra también a quien no ha hecho un curso obligatorio.
- El email lleva quién lo asigna, el título, la fecha límite y el enlace. Volver a asignar (para cambiar la fecha) envía otro. El aviso corto por email es ahora una pieza común (`lib/email/notify.ts`), la misma del Helpdesk. **Sin probar el envío**.

### Construido
**Estado: en el código. El SQL se dio en el chat en dos bloques. El segundo (la tarea de cada hora, pg_cron) no se ha ejecutado todavía (Irene, 08/12/2026); el primero, sin confirmar.**
- **Probado**: `npm run typecheck` y `npm run lint` limpios; las reglas de obligatorio / opcional y de estados con un guion; la ventana de la rueda y la columna Type en el navegador con datos de mentira (página temporal, ya borrada).
- **No probado**: **nada contra Supabase** (el SQL, la tarea de cada hora, guardar la rueda, los avisos en To do, la marca de obligatorio en People > Courses con datos de verdad).

### Pendiente
- **Las renovaciones automáticas no envían email todavía**: hace falta algo que se ejecute solo dentro de la app, y eso necesita la app publicada (la misma pieza que piden Updates y Chat). Antes de producción.

### Preguntas para Irene (06/12/2026)
Ninguna abierta: Irene contestó vídeo, cobro y tema el mismo día (ver Decidido). Los nombres de los estilos (Classic, Warm, Bold en el boceto) y su aspecto son Opción de Claude.

## Tienda y lo que faltaba de cursos (08/12/2026)
**Estado: construido en el código. SQL ejecutado por Irene (08/12/2026).** Falta probarlo con usuarios de verdad.

### Decidido (Irene, 08/12/2026, en el chat)
- "Móntalo ya todo": **terminar todo lo pendiente de cursos**. La facturación y el email de las renovaciones automáticas siguen quedando para antes de producción.

### Comprar un curso (08/12/2026, sustituye a Give / Request)
**Estado: construido en el código. Falta que Irene ejecute su SQL y probarlo.**

**Cambiado el 23/12/2026 (Irene):** la app ya no hace facturas; la compra va a lo que NQSphere tiene que facturar en su contabilidad. Ver `base-facturacion.md`, que manda sobre lo de "Invoice details", "Mark paid" y "Our invoices" de aquí abajo.

#### Decidido (Irene, 08/12/2026, en el chat)
- Al probar "Give": parecía ya comprado, salía en Courses y no avisaba del precio.
- Cuando la master lo pone a un servicio, **solo se lo añade a su tienda**.
- **Solo el admin del servicio ve la oferta** de cursos. Tienen precio. Si quiere comprarlo lo dice y **el sistema le recuerda el precio**.
- **En cuanto lo compra se genera factura y su equipo ya lo ve** (sin que la master tenga que aceptar).
- En People > Courses salen **todos juntos, con una etiqueta** los de NQSphere.
- **El ABN del servicio va en su ficha** (Platform > Services), con el resto de sus datos.
- El botón **Course store** lleva **una bola con el número de cursos**, para animar a pulsar.

#### Opción de Claude (construido, a confirmar)
- Master, ventana **Services**: **Offer / Withdraw** por servicio, o "Offer it to every service". Un curso comprado muestra fecha, precio y su factura; **Remove** solo en los gratis.
- Autorización nueva `PEOPLE.COURSES.BUY` (solo SERVICE_ADMIN) para la tienda. Gratis = **Add**, sin factura.
- **El precio se escribe sin GST**; la factura le suma el 10% (como en `riskcare`). Antes de comprar se ven precio, GST y total.
- **Platform > Invoices** (nueva, `PLATFORM.BILLING.MANAGE`): "Invoice details" (nombre, ABN, dirección, cómo pagar, días de plazo), la lista, **Mark paid / Not paid / Cancel**. Cancelar quita el curso al servicio. Sin nombre y ABN no se puede comprar nada con precio.
- La factura se ve e imprime (PDF) en la app; el admin las tiene en la tienda ("Our invoices"). Lo no pagado le sale a la master en To do.
- La tabla de facturas sirve también para los módulos cuando se facturen.
- La bola cuenta los cursos de la tienda **que el servicio todavía no tiene** (azul, no rojo; sin bola si no queda ninguno).
- Junto al ABN, en la ficha del servicio, **Legal business name** (vacío = el nombre del servicio). La factura copia los dos al crearse. Solo los edita la master.
- **No construido** (antes de producción): enviar la factura por email, cobro con tarjeta, nota de abono (hoy "Cancel" la marca cancelada). Al servicio no le llega aviso cuando se le ofrece un curso.
- **Probado**: `npm run typecheck` y `npm run lint` limpios; en el navegador, con una página temporal sin login (ya borrada): tienda, ventana de compra con precio, GST y total, ventana Services, lista de facturas y la factura.
- **No probado**: **nada contra Supabase** (el SQL, ofrecer, comprar, la factura de verdad, marcar pagada, cancelar), la ventana Invoice details, imprimir, ni la etiqueta "From NQSphere" a la vista.

### Opción de Claude (construido, a confirmar)
- Al **quitar** un curso: se borran las asignaciones sin empezar; lo completado y los certificados quedan.
- Un curso dado se hace, se asigna, se pide en Training y se renueva **igual que uno propio**. El servicio no lo puede editar.
- **Página propia del servicio** (idea de Irene): en Manage courses, "From NQSphere" > **Add our page**. Sale como último capítulo "From <servicio>" y **cuenta para terminar** el curso. Admite título, texto, aviso, enlace, policy, "I understand" y separador; sin fotos, vídeos ni preguntas.
- **No construido**: los settings propios del servicio sobre un curso comprado (renewal): se dice en Training > What we ask for, que ya manda sobre el del curso.
- **Calendar**: salen las fechas límite de los cursos y las caducidades de lo hecho (también certificados de fuera).
- **Growth Plan**: al añadir una acción se puede elegir un curso; muestra el avance y el certificado, y la base de datos la marca hecha al completarlo.

### Probado (08/12/2026)
- `npm run typecheck` y `npm run lint` limpios; con un guion, el enlace por tema, la página del servicio (qué admite y que cuenta para terminar) y Training cuando un servicio deja de tener un curso; en el navegador, con una página temporal sin login (ya borrada): lista de la master y ventana Services, tienda, editor de la página propia y la acción con curso del Growth Plan.
- **No probado**: **nada contra Supabase** (el SQL, dar, pedir, aceptar, quitar, hacer un curso dado, la página propia, la policy por tema, Calendar, Growth Plan) ni ninguna pantalla con un usuario que haya entrado.

## Pendiente
- Motor de cursos: email de la factura, cobro y notas de abono, antes de producción. Importar cursos hechos fuera (SCORM, H5P) no se plantea ahora; si algún servicio lo pide, se estudia.
- Un curso del servicio que cambia de Optional a Required: los trainings ya guardados sin fecha no se tocan y quedan con "—" en Due hasta que la persona los edite.
- Decidir si un curso obligatorio pendiente debería tener una fecha Due propia (hoy no existe en ninguna tabla).
- Los coordinadores ven los cursos comprados pero no sus settings (solo los ve y cambia el FDC admin).
- Cuando el Master cambia el renewal de uno de sus cursos, se recalculan los certificados de todos los servicios que lo tienen, salvo los que han puesto su propio renewal. Falta decidir si debería avisarse a los servicios.
- Un certificado de un curso sin renewal, hecho antes de que se pusiera, solo se actualiza cuando se guardan los settings del curso.
- La lista People > Training muestra el valid until del certificado de un In-house completado en su columna, pero no la fecha de renovación de las asignaciones sin completar.
- Quién valida a los coordinadores y asistentes que suben algo: hoy, quien los vea en su Team (el admin siempre). Las coordinadoras no ven a otras coordinadoras en People > Documents, así que un documento de una coordinadora solo lo valida el admin.
- Avisar también a la persona cuando su training o documento queda validado (hoy solo cambia el estado).
- El número de pendientes en el globo del menú People (hoy solo está en los avisos del dashboard).
