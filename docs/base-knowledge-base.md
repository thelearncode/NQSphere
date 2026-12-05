# base-knowledge-base — bloque Knowledge Base (Documents, Guidelines, FAQs, Community)

Última actualización: 01/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude y se aplica de forma provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Estado actual del código (verificado 01/12/2026)
- El bloque Knowledge Base está en el menú (`lib/menus/definition.ts`) con cuatro entradas: la de Documents (`kb-documents`), Guidelines, FAQs y Community. Guidelines y Community siguen abriendo la página vacía del registro de pantallas nuevas (`lib/modules/registry.ts`). FAQs está construida desde el 01/12/2026 (ver Opción "FAQs").
- La primera entrada ya está construida: pantalla `components/knowledge-base/` (carpetas, ficheros, fotos, vídeos y enlaces), acciones en `app/dashboard/knowledge-base/actions.ts`, datos en `lib/knowledge-base/`. SQL: el SQL que Claude entregó en el chat (no hay fichero) (hay que ejecutarlo en Supabase antes de usarla; sin él la pantalla muestra el aviso y guardar una persona en The Team falla por la columna nueva).
- **My Documents** (los documentos personales de cada persona: WWC, carnet, etc.) es otra cosa. En el admin vive en `/dashboard/admin/knowledge-base/documents`. No se toca.

## Decidido (Irene, 01/12/2026)
- Knowledge Base tiene cuatro partes: Documents, Guidelines, FAQs y Community. Se empieza por Documents.
- Documents es una estructura de carpetas pensada para el usuario final: fácil y usable. La persona elige verla en forma de árbol o con las carpetas en la pantalla.
- Cada FDC master (fdc_admin) crea la estructura de carpetas que quiera y da de alta los documentos que quiera.
- El FDC master decide qué roles ven cada carpeta. Por defecto, todos los roles, salvo que los desmarque.
- También se puede elegir a nivel de usuario concreto, incluida una carpeta que sea solo para un usuario.
- Los padres son un perfil más en los permisos de las carpetas (Irene: "padres es un perfil más").
- Dentro de las carpetas puede haber enlaces externos, fotos y vídeos, además de documentos.
- Los coordinadores también pueden gestionar las carpetas. En el formulario de la coordinadora, en Authorisations > General, hay una autorización nueva para Knowledge Base.

- Espacio y tráfico extra (Irene, 01/12/2026, respuestas a las preguntas de Claude):
  - Al pulsar un indicador se puede comprar más, tanto de espacio como de tráfico. El GB extra se cobra cada mes (los dos, espacio y tráfico: "si lo necesitan, es porque necesitan el espacio").
  - Solo compra el fdc_admin; la coordinadora ve el indicador y un aviso de que lo pida al admin.
  - Los precios por GB (espacio y tráfico, iguales para todos los servicios) los pone la master en Fees, en una pestaña Extras.
  - ~~Es otra factura, como la de los cursos~~ (Irene cambió de opinión el 01/12/2026: "no tiene sentido una factura tan pequeña"). Todo lo que compre un servicio de espacio (y tráfico) se factura en SU PRÓXIMA FACTURA PERIÓDICA (la de la semana o el mes del servicio), como una línea más. No hay factura aparte.
  - Los precios de Fees > Extras son por semana Y por mes; cada servicio ve el de su frecuencia de factura (la de su ficha de la master): si paga por semana, el precio por semana.
  - Irene pide: la primera factura que incluya el extra será proporcional a los días desde la compra, y como las facturas son "in advance", en esa primera factura habrá dos líneas: una del periodo futuro y otra de los pocos días usados en el pasado desde la compra. **Pendiente de pensar con Claude (01/12/2026): hoy el motor emite la factura al terminar el periodo, no por adelantado; ver Pendiente.**
  - Knowledge Base pasa a ser un bloque facturable propio en Fees (con su precio base, como el resto), y "FDC One" se llama "Basic" en Fees.
  - Los indicadores se ven también en la ficha del servicio de la master, más pequeños.

- Cuándo se cobra el extra (Irene, 01/12/2026: "opción una, como el resto"): al acabar el periodo, como los módulos. El extra entra en la primera factura periódica que sale después de comprarlo, con una línea proporcional a los días usados de ese periodo; desde la siguiente, una línea con el periodo completo.
- Los CURSOS se cobran aparte, al comprarlos, con su propia factura (ya funciona así: una factura por solicitud, creada y enviada al momento). No cambia nada en ellos.

## Opción (propuesta de Claude, aplicada de forma provisional)
- Línea del extra en la factura periódica (SQL entregado en el chat para permitir `extra` en `invoice_lines.line_kind`): importe = suma, día a día, de (GB de ese día) x precio por GB de Fees del periodo (semana o mes, el último día del periodo, como los bloques) / días del periodo. Un periodo completo con los mismos GB es GB x precio; la primera factura es proporcional a los días desde la compra; si reduce a mitad de periodo se cobra lo usado. Una línea para espacio y otra para tráfico, sin educadoras (una sola cifra en el PDF). Sin precio en Fees: línea de $0 con aviso.
- ~~Factura de los extras aparte (serie S-)~~: retirada el 01/12/2026 por decisión de Irene. Quitados del código la pestaña Invoices > Shared Files, la acción y la pantalla. En la base de datos quedan, sin uso, la columna `concept` de `course_invoices`, la tabla `kb_extras_invoiced`, la función `billing_create_extras_invoice` y las dos filas `shared_files` de `course_invoice_counters` (se pueden borrar con SQL que Claude dará en el chat si ella lo quiere).
- Un servicio con contrato que no incluya el bloque Knowledge Base deja de ver el bloque en el menú hasta que la master se lo añada al contrato (antes colgaba de FDC One).
- **Nombre de la entrada: "Shared Files"** (Irene preguntó cómo llamarla para no confundirla con My Documents). Descartados: "Documents" (también hay fotos, vídeos y enlaces, y se confunde con My Documents) y "Library" (Child Learning ya tiene "Libraries"). Cambiarlo es una línea en `lib/menus/definition.ts` y otra en `lib/modules/registry.ts`.
- Nombre de la autorización: "Manage Knowledge Base" (`staff_settings.can_manage_knowledge_base`). Solo en el formulario de la coordinadora, como "Edit Courses". El fdc_admin la tiene siempre.
- Clasificación: Documents = ficheros del servicio en carpetas. Guidelines = manuales. FAQs = preguntas y respuestas. Community = ayudas externas (ayuda financiera, etc.). Guidelines y FAQs pueden reutilizar el motor de carpetas y permisos.
- Permisos: perfiles (admin, coordinator, relief educator, assistant, educator, parent) más personas concretas. Una carpeta solo para una persona = sin perfiles + esa persona. Una carpeta sin ningún perfil necesita al menos una persona.
- Una subcarpeta hereda el permiso de su carpeta y solo puede restringirlo más, nunca ampliarlo: se ve si se puede abrir la carpeta y todas las de arriba.
- El fdc_admin y las coordinadoras con la autorización ven y gestionan siempre todas las carpetas, aunque no estén marcados en ellas (se ve un candado con quién las ve).
- Aspecto y manejo como el Explorador de Windows (Irene, 01/12/2026: "el aspecto debe ser más como Windows"): Atrás / Adelante / Subir, barra de dirección, lista en Detalles (Nombre, Fecha de modificación, Tipo, Tamaño; se ordena pulsando la cabecera) o en Iconos, y panel de carpetas (árbol) opcional a la izquierda. Un clic selecciona, doble clic abre, clic derecho abre menú, F2 renombra, Supr borra. La elección de vista y de panel se recuerda en el navegador de cada persona. Hay buscador por nombre.
- Dos vistas a elegir, más visibles y fáciles de usar (Irene, 01/12/2026: "que elija si quiere tree o la opción A"). Aplicado de forma provisional (Opción): botón "View" con **Cards** (carpetas y ficheros como tarjetas con icono de color, sin árbol; es la antigua vista Iconos) y **List** (tabla con el árbol de carpetas a la izquierda, que se puede ocultar con "Folders tree"; es la antigua vista Detalles). Se recuerda la elección. Upload pasa a ser el botón principal y, en la raíz, Upload y Add link ya no salen apagados: avisan de que hay que abrir una carpeta. Se mantienen los dos velocímetros. Pendiente de que Irene lo vea y confirme (o pida otra cosa, por ejemplo filtros rápidos por tipo o vista previa del fichero).
- Icono y color por carpeta (Irene, 01/12/2026: "ok por 60 por ahora. Icono y color"). **Decidido**: selección cerrada de 60 iconos (en 8 grupos, con buscador) y 8 colores. Aplicado: el fdc_admin y las coordinadoras con la autorización lo eligen en clic derecho > Properties de la carpeta; se ve en tarjetas, lista y árbol. Sin icono ni color, la carpeta amarilla de siempre. Si falta un icono, se añade en `KB_FOLDER_ICON_KEYS` (`lib/knowledge-base/rules.ts`) y en `components/knowledge-base/folder-icons.tsx`. Necesita el SQL de las dos columnas nuevas `icon` y `color` de `kb_folders` (entregado en el chat); sin él, las carpetas se ven como antes y guardar un icono falla. "Who sees it…" del menú se llama ahora "Properties…" para las carpetas.
- Quien gestiona: "New folder" aparece en la lista con el nombre listo para escribir (Enter). Los ficheros se suben arrastrándolos desde el ordenador a la lista o a una carpeta, o con el botón Upload, sin ventana. Arrastrar una fila sobre una carpeta (o sobre el árbol o la barra de dirección) la mueve. Las únicas ventanas que quedan son "Who sees it" (permisos de la carpeta), Properties y Add link.
- Ficheros: privados, hasta 50 MB cada uno. Documentos (PDF, Word, Excel, PowerPoint, CSV, texto), fotos (JPG, PNG, WebP, GIF) y vídeos (MP4, MOV, WebM). Un vídeo mayor se añade como enlace. Se pueden subir varios a la vez. Se abren en una pestaña nueva con un enlace que dura cinco minutos.
- Un fichero no se reemplaza: se borra y se sube el nuevo. Borrar una carpeta borra sus subcarpetas, sus ficheros y todo lo de dentro (pide confirmación).
- Solo pueden crear carpetas y añadir contenido el fdc_admin y las coordinadoras con la autorización. Educadoras, asistentes y padres solo abren lo que se comparte con ellos.
- El padre tiene una sola entrada "Knowledge Base" (así estaba su menú) y abre esta misma pantalla.

- Dos cuotas por servicio (Irene, 01/12/2026: "dos quotas, el espacio y el tráfico"; 2 GB de cada una de partida): ESPACIO (lo que ocupan los ficheros de Shared Files) y TRÁFICO (lo que se descarga cada mes). Aplicado de forma provisional, el SQL que Claude entregó en el chat (no hay fichero):
  - Se ven como dos indicadores tipo velocímetro de coche (verde, ámbar desde el 70 %, rojo desde el 90 %) que se actualizan solos cada minuto: arriba a la derecha de Shared Files para el fdc_admin y las coordinadoras con la autorización (los demás perfiles no los ven), y en la ficha del servicio de la master, donde además fija las dos cuotas (Services > Edit).
  - Espacio lleno: no se puede subir más (lo comprueba el servidor). Tráfico agotado: los ficheros no se abren hasta el día 1 del mes siguiente (UTC). Los enlaces no ocupan espacio ni gastan tráfico.
  - El tráfico es la cuenta propia de la app: suma el tamaño del fichero cada vez que alguien lo abre (cuenta el fichero entero aunque se vea a medias) y solo de Shared Files. No es la factura del hosting.
  - Antes de ejecutar el SQL no hay indicadores ni límites.

## FAQs (Irene, 01/12/2026)
**Decidido (Irene, 01/12/2026):** la master (fdc_super_admin) puede crear FAQs propias, las de la herramienta. Diseño elegido: B (buscador grande y tarjetas de categorías; al abrir una categoría sale el acordeón de A). Irene dijo "implementalo y vamos a ver".

**Opción (propuesta de Claude, aplicada de forma provisional):**
- Un solo listado con dos orígenes: las FAQs de la herramienta (las escribe la master para todos los servicios) y las del servicio (las escribe su fdc_admin o la coordinadora con "Manage Knowledge Base"). Se distinguen con una etiqueta ("NQSphere" / "Your service"; Irene 01/12/2026: "el producto se llama NQSphere por ahora", una sola constante: `FAQ_PLATFORM_NAME` en `faq-rules.ts`) y un filtro de origen, que solo sale si hay de los dos.
- Cada origen solo edita lo suyo: el servicio no toca las de la herramienta, y un servicio no toca las de otro.
- Las de la herramienta no se copian a cada servicio: se leen en vivo (si la master corrige una, todos la ven corregida). Por eso viven en una sola tabla `kb_faqs` con `fdc_service_id` vacío para las de la herramienta.
- Quién la ve: perfiles (los seis de siempre). Sin personas concretas (más simple que Shared Files).
- Categorías (topics) propias (Irene, 01/12/2026: "tengo que poder crear categorías, al igual que el fdc admin o coordinator si tiene auth"; **Decidido**): tabla `kb_faq_categories`, con nombre, icono y color (el mismo selector que las carpetas de Shared Files, `icon-color-picker.tsx`). La master crea las de la herramienta; el fdc_admin y la coordinadora con "Manage Knowledge Base" crean las de su servicio. Un servicio puede poner sus preguntas en una categoría de la herramienta o en una propia. Nombre repetido entre las que ve un servicio: se rechaza. Una categoría con preguntas no se borra (la base de datos lo impide: una categoría de la herramienta puede tener preguntas de servicios). Las siete iniciales (Getting started, Children, Documents, Billing, Safety, Account, Other) se crean con el SQL como categorías de la herramienta y se pueden editar o borrar.
- La master las escribe en Master Data > Values > FAQs (la misma pantalla que ven los servicios, con los botones de escribir).
- Respuesta con editor de texto enriquecido (ver "Editor de las respuestas" abajo). Sin orden manual (salen por fecha de alta) y sin "¿Te ha servido?" ni "más preguntadas" (no hay datos de uso): la portada enseña "Recently updated".
- Necesita el SQL de `kb_faq_categories` y `kb_faqs` (entregado en el chat; la segunda entrega convierte la columna `category` de texto en `category_id`). Sin él, la pantalla avisa de que no está disponible.
- Archivos: `lib/knowledge-base/faq-rules.ts`, `faq-server.ts`, `app/dashboard/knowledge-base/faq-actions.ts`, `components/knowledge-base/faq-board.tsx`, `faq-modal.tsx`, `faq-category-modal.tsx`, `faq-screen.tsx`, `icon-color-picker.tsx` (sacado de `folder-modal.tsx`, que ahora lo usa). Cableado en `components/module-route.tsx` (slug `faqs`), `lib/master-data/groups.ts` y `master-data-screen.tsx`.
- Probado: tipos (`tsc`, sin errores fuera de `_to_delete/`). Irene creó una pregunta en pantalla con la versión de categorías fijas. Las categorías propias: NO probadas en pantalla.
- Editar y borrar categorías (Irene, 01/12/2026: "los grupos se pueden borrar también si se desea, claro, y editar"; **Decidido**): quien las crea las edita y las borra (botones Edit topic y Delete topic dentro de la categoría). Si la categoría tiene preguntas del mismo origen, pregunta si se borran con ella. Si tiene preguntas del otro origen (una categoría de la herramienta con preguntas de servicios), no borra nada y lo dice.

### Ajustes del servicio y permisos (Irene, 01/12/2026)
**Decidido (Irene, 01/12/2026):**
- Opción A para que el servicio ajuste lo de la herramienta ("a"): el servicio puede OCULTAR preguntas y categorías de la herramienta. No puede editarlas ni duplicarlas (la opción B, duplicar y editar, queda descartada por ahora).
- "Hay FAQs que solo son para algunos roles. Se tiene que hacer igual que con los Shared Files": quién ve una FAQ funciona como en las carpetas.

**Opción (propuesta de Claude, aplicada de forma provisional):**
- Ocultar: tabla `kb_faq_hidden` (servicio + pregunta o categoría). Lo ocultan el fdc_admin y la coordinadora con "Manage Knowledge Base"; vale para todo el servicio. Quien gestiona las FAQs lo sigue viendo atenuado, con la etiqueta "Hidden" y el botón "Show again"; los demás no lo reciben. No se puede ocultar una categoría de la herramienta si el servicio tiene preguntas propias dentro (se perderían): primero hay que moverlas o borrarlas.
- Quién ve (igual que Shared Files): categoría Y pregunta tienen "Who sees it" (los seis perfiles, todos marcados por defecto) y "Specific people" (selector de personas del servicio, el mismo que Shared Files). Una pregunta se ve si se ve su categoría Y la persona está marcada (o nombrada) en la pregunta: puede restringir más, nunca abrir más. Quien gestiona el origen ve siempre todo lo suyo.
- Categorías de la herramienta (Irene, 01/12/2026: "crea una categoría para cada grupo de menú... borra el resto. Deja Getting started y Other. Para fdc admin añade Billing"; **Decidido**): una por bloque del menú (My Workspace, Child Learning, Care, Safety, Knowledge Base, Master Data, Governance, Quality, Reconciliation, People, Service Setup) más Getting started y Other. Billing y Service Setup solo para el perfil admin. Se crean con SQL (datos, no código). Children, Documents y Account se borran; sus preguntas, si las hay, pasan a Other.
- Orden de las categorías (Irene, 01/12/2026: "orden lógico: Getting started el primero, luego los módulos en el orden en que la educadora los ve, al final los sueltos como Billing y Other"; **Decidido**): columna `sort_order` en `kb_faq_categories` (Getting started 0, módulos 10 a 110 en el orden del menú, Service Setup 120, Billing 900, Other 999). Una categoría nueva creada en pantalla empieza en 500 (entre los módulos y los sueltos). **Pendiente:** no hay flechas en pantalla para reordenar; se cambia con SQL.
- Personas concretas solo en lo de un servicio: las FAQs de la herramienta (la master no tiene personas) son solo por perfiles.
- Una pregunta o categoría puede ser solo para personas (sin ningún perfil marcado), como una carpeta. Hace falta al menos un perfil o una persona.
- Tablas: `kb_faq_category_people`, `kb_faq_people` (como `kb_folder_people`) y la columna `audiences` en `kb_faq_categories`. SQL entregado en el chat.
- Probado: tipos (`tsc`). NO probado en pantalla.
- Pendiente: `folder-modal.tsx` (Shared Files) sigue con su propia copia de los campos "Who sees it" / "Specific people"; `who-sees-fields.tsx` hace lo mismo para FAQs. Se podría unificar.

### Editor de las respuestas (Irene, 01/12/2026)
**Decidido (Irene, 01/12/2026):** "Lista corta" de tipos de letra: Title, Subtitle, Normal, Small, y letra Sans o Serif. Más colores, imágenes y enlaces.
**Opción (propuesta de Claude, aplicada de forma provisional):**
- Se reutiliza el editor de la app (`components/rich-text/rich-text-editor.tsx`) con la opción nueva `extended`, que solo activa FAQs: añade los botones de estilo y de letra. Ya tenía negrita, cursiva, subrayado, 7 colores, listas, enlaces e imágenes.
- El filtro de seguridad compartido (`lib/rich-text.ts`) acepta ahora `h2`, `h3`, `small`, un `span` con `font-family:serif` y las imágenes `/faq-images/...`. Lo demás sigue igual (se comprobó con un script de 26 casos: lo antiguo no cambia, no hay inyección de estilos, es idempotente). El servidor vuelve a filtrar la respuesta al guardar.
- La respuesta guarda HTML: 4000 caracteres visibles, hasta 20000 con las etiquetas, 10 imágenes. Las respuestas escritas antes en texto plano se ven bien (el filtro convierte los saltos de línea).
- Imágenes: PNG, JPG o WebP de hasta 5 MB, en el bucket privado `knowledge-base` bajo `faq/<platform o servicio>/`. Las sirve `app/faq-images/[scope]/[file]/route.ts` solo a quien ha iniciado sesión (las de la herramienta, a todos; las de un servicio, a su servicio). Solo las puede subir quien puede escribir FAQs.
- **No hecho, Pendiente:** las imágenes de un servicio NO cuentan todavía en su cuota de espacio (la función SQL `kb_storage_used` no está en el repositorio y no la he tocado). Tampoco se borran del almacenamiento las imágenes que se quitan del texto.

## Pendiente
- FAQs: confirmar las Opciones de arriba (un listado con etiqueta, categorías cerradas, sin personas concretas); si quiere orden manual, "¿Te ha servido?" o que el servicio pueda ocultar una FAQ de la herramienta.
- Extras: confirmar las reglas de la Opción de arriba (precio del último día del periodo, cobro día a día, reducir a mitad de periodo, una línea por tipo).
- Cuotas: qué hosting y plan se plantean (no consta en estos documentos), cuánto espacio y tráfico dar por defecto de verdad (2 GB es el de partida), si la cuota de partida se enlaza con el contrato. Falta decidir si la factura de extras se crea sola cada mes en vez de a mano, y si hay alertas de factura vencida para ella (las de cursos ya salen en las alertas del servicio).
- Confirmar el nombre "Shared Files" y las Opciones de arriba.
- Si una persona recibe aviso cuando se añade algo nuevo en una carpeta suya.
- Quién escribe Guidelines y Community: cada FDC master o la plataforma para todos los servicios. (Las FAQs: las dos cosas, ver arriba.)
- Si las educadoras o las asistentes pueden subir contenido en alguna carpeta (hoy no).
