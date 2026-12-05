# base-cursos — cursos obligatorios, documentos obligatorios, My Training, fecha Due y validación

Última actualización: 07/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude y se aplica de forma provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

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

## Pendiente
- Un curso del servicio que cambia de Optional a Required: los trainings ya guardados sin fecha no se tocan y quedan con "—" en Due hasta que la persona los edite.
- Decidir si un curso obligatorio pendiente debería tener una fecha Due propia (hoy no existe en ninguna tabla).
- Los coordinadores ven los cursos comprados pero no sus settings (solo los ve y cambia el FDC admin).
- Cuando el Master cambia el renewal de uno de sus cursos, se recalculan los certificados de todos los servicios que lo tienen, salvo los que han puesto su propio renewal. Falta decidir si debería avisarse a los servicios.
- Un certificado de un curso sin renewal, hecho antes de que se pusiera, solo se actualiza cuando se guardan los settings del curso.
- La lista People > Training muestra el valid until del certificado de un In-house completado en su columna, pero no la fecha de renovación de las asignaciones sin completar.
- Quién valida a los coordinadores y asistentes que suben algo: hoy, quien los vea en su Team (el admin siempre). Las coordinadoras no ven a otras coordinadoras en People > Documents, así que un documento de una coordinadora solo lo valida el admin.
- Avisar también a la persona cuando su training o documento queda validado (hoy solo cambia el estado).
- El número de pendientes en el globo del menú People (hoy solo está en los avisos del dashboard).
