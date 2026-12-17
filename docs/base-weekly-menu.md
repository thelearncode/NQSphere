# Weekly Menu: el menú semanal de la educadora

## Qué pidió Irene (09/11/2026)

**Estado: Decidido** (Irene, 09/11/2026, con sus palabras):
- La opción de menú se llama **Weekly menu** y va **por educadora**.
- Los padres de esa educadora tienen un menú en su portal para verlo, **por ahora suelto en la raíz, sin bloque**.
- La educadora crea un menú semanal y **recibe alertas si no lo hizo**. **Los lunes son due.**
- Muestra los días de la semana (los **7** en el primer pedido; **sábado y domingo quedan fuera por defecto**, ver más abajo). En cada día se pueden **crear bloques desde una lista**: Breakfast, Morning Tea, Lunch, Afternoon Tea, Late Afternoon Tea, Dinner. Cada bloque añadido tiene un **cuadro de texto** para indicar qué va a ofrecer.
- Colores (Irene, 09/11/2026, "Natural & Warm, mi favorita"): Warm cream `#F5F1E8`, Sage `#DCE5D8`, Eucalyptus `#A9B9A0`, Terracotta `#D9A188`, Sand `#D8C7A8`. Aplicados a las pantallas de Weekly Menu (`components/weekly-menu/palette.ts`). Los menús laterales no se tocan (Irene retiró ese añadido).

**Estado: Decidido** (Irene, 09/11/2026, después de la primera versión):
- Los **días del menú** llevan una banda de **verde sage** (`#DCE5D8`) arriba de cada tarjeta.
- Menos color (Irene, 09/11/2026: "en lugar de ese sand que sea blanco; veo demasiado color"): las tarjetas son **blancas** con borde gris neutro. El color queda solo en la banda sage de cada día, el terracota del botón Save y de los enlaces, y el sage al pasar el ratón o enfocar. Etiquetas de comida y fechas en gris/verde oscuro.
- El **enlace al documento Australian Dietary Guidelines Summary** (PDF de eatforhealth.gov.au) es un **botón con la bandera de Australia** (dibujada en SVG, `components/weekly-menu/dietary-guidelines.tsx`; al pasar el ratón dice el nombre del documento). Va **arriba a la derecha**: en la educadora, junto a Save menu; en los padres, a la derecha de la barra de semana, porque no tienen Save. La **foto de la Australian Guide to Healthy Eating** sigue al final de la pantalla, en las dos (`public/weekly-menu/australian-guide-to-healthy-eating.jpg`).

**Estado: Opción de Claude** (09/11/2026; Irene preguntó: "el desayuno siempre es cereales con leche, ¿alguna forma fácil de copiar de un día a otros?"; no ha elegido todavía, se aplica de forma provisional):
- Un botón de copiar (dos cuadrados) **junto a cada comida** y otro **en la banda sage de cada día** (copia todas las comidas de ese día).
- Al pulsarlo sale una lista de los otros días: "Weekdays" y "All days" marcan varios de golpe, o se marcan días sueltos, y se pulsa **Copy**.
- Copiar **reemplaza la misma comida** en los días elegidos; las demás comidas de esos días no se tocan. Si un día ya tenía un texto distinto en esa comida, pregunta antes de reemplazarlo.
- La copia no se guarda hasta pulsar **Save menu**.
- Alternativa no hecha: "copiar la semana anterior" (ver Pendiente).

**Estado: Decidido** (Irene, 09/11/2026, sobre Save y Publish): "hay que diferenciar entre save menu y publish menu para los padres. Se hace semana a semana, y se puede adelantar y publicar cuando se quiera. Se puede modificar algo ya publicado. Si no estamos en la semana en curso no hace falta avisar a los padres. Sin embargo, si se modifica algo del día en el que estamos, los padres necesitan que en el menú se vea con una alerta, y entonces se ve lo que había previsto y el nuevo cambio. Por otro lado creo que sábado y domingo se quita por defecto, y solo si la educadora quiere añadirlos (porque trabaje esos días) se añaden." Implementado; falta SQL y probar.
- **Save menu** guarda un **borrador** (solo lo ve ella). **Publish menu** lo guarda y lo muestra a los padres. Tras publicar, el botón dice **Publish changes**. Estado junto a la semana: Not published yet, Published o Unpublished changes.
- Se trabaja **semana a semana**; se puede preparar una semana futura y publicarla cuando quiera.
- **Los padres leen solo lo publicado.** Si la educadora cambia algo del borrador y no publica, no cambia nada para ellos.
- **Cambio en el día de hoy** (solo si la semana es la en curso y la semana ya estaba publicada): la comida cambiada, añadida o quitada sale en el menú de los padres **marcada con una alerta** (Changed / Added / Removed), con lo nuevo y, tachado, lo que estaba previsto ("Planned"). Los cambios de otros días y de otras semanas llegan **sin marca**. Al publicar un cambio de hoy, la app pregunta antes ("Your parents will see it marked as changed").
- **Vista previa en la ventana de publicar un cambio de hoy** (Irene, 09/11/2026: "me interesa que la educadora vea lo que el padre va a ver antes de publicarlo, y que entienda que sus cambios afectan; es en la misma ventana, sus clics no cambian"): la ventana "Change the menu of today?" lleva debajo la tarjeta de hoy tal como la verán los padres (con la marca Changed / Added / Removed y "Planned"). Mismos botones (Cancel y Publish). Se hizo ampliando `ConfirmDialog` con contenido opcional (`children`) y con scroll si es alta; el resto de usos no cambia. Todas las preguntas del menú semanal van en ventanas de la app, nunca `window.confirm`.
- **Los días del menú, en una sola fila** (Irene, 20/11/2026: "el menú es mejor si está uno detrás de otro en línea, solo una fila"): en la vista de lectura (padres y ventana de la lista de coordinadora y admin) los días van uno detrás de otro, como una tira de la semana, con las tarjetas a la misma altura. Si la pantalla es estrecha, la fila se desplaza de lado. La ventana de la lista del personal es más ancha (`extraWide` en `Modal`, `components/growth/ui.tsx`) para que quepan. La vista previa de "Change the menu of today?" sigue con un solo día. **No cambiado**: la pantalla de la educadora (donde escribe) sigue en rejilla, porque con cuadros de texto y el sábado y domingo añadidos quedarían muy estrechos; Irene no lo pidió, se cambia si lo quiere.
- **Sábado y domingo** no están por defecto; los botones **Add Saturday / Add Sunday** los añaden (y una X los quita). A los padres solo les salen si tienen comidas.
- La alerta AL-E30 pasó a ser "not published for this week" (un borrador guardado no cuenta); **desde el 28/11/2026 es la del día de hoy** (ver más abajo).
- SQL: `migration_weekly_menu.sql` ahora crea también `weekly_menu_published_items` (lo publicado, con `planned_text` y `changed_at`); `weekly_menu_items` es el borrador.

**Opciones mías sobre las marcas de cambio** (no decididas):
- Se marca solo el día de hoy (hora del calendario de la educadora). La marca se queda en el menú de ese día mientras no se vuelva a lo previsto (si la educadora vuelve al texto previsto, desaparece). Si se cambia dos veces el mismo día, "Planned" es siempre lo primero publicado.
- La primera publicación de una semana nunca marca nada, aunque sea a mitad de semana.
- Sin aviso aparte (ni bola en el menú ni alerta en el Dashboard de los padres): solo se ve dentro del menú. Pendiente por si lo quieres.

**Estado: Decidido** (Irene, 09/11/2026: "el admin y el coordinador no están viendo la lista de weekly menus de todo el mundo, debes añadirla"). Implementado; falta probar en pantalla.
- **Coordinadora y FDC admin** abren Care > Weekly Menu y ven **la lista de los menús de las educadoras que ven**, solo lectura (`components/weekly-menu/staff-weekly-menu-screen.tsx`, `staff-menu-list.tsx`; rama en `components/module-route.tsx`). Es el mismo patrón que la lista de Daily Routine del personal: la lista de la app (`FloatingList`), con la misma regla de quién ve a quién (`visibleEducatorIds`): la coordinadora, las educadoras de sus chains (o todas si ve los datos de todas); el admin, todas las del servicio. Una pantalla para los dos roles, sin duplicar.
- **Columnas**: Week, Educator, Status (Published / Not published) y Meals (número de comidas publicadas). Cada nombre ordena y filtra; buscador; 25 filas por página. Una fila abre el menú de esa semana **como lo leen los padres** (con las marcas de cambio de hoy), con los nombres de comidas del servicio.
- **Qué filas salen** (opción mía): las semanas que cada educadora **publicó** en las últimas 12 semanas y las de adelante, y, para la **semana en curso**, una fila **Not published** por cada educadora que aún no la publicó (es lo que el coordinador y el admin buscan). Un **borrador** no se ve: es de la educadora. Las educadoras archivadas no salen.
- La asistente y el Master siguen sin esta pantalla (la asistente, página vacía; el Master no ve datos de los servicios).

**Estado: Decidido** (Irene, 28/11/2026: "si no hay menú para el día actual, ¿salta alguna alerta? Si no hay y la educadora entra, debería salir un popup indicándolo, y dejarle navegar al Weekly Menu. Hasta que no esté en el dashboard saldrá el aviso también"). Implementado; falta probar en pantalla.
- **Qué había** (leído en el código): la alerta AL-E30 solo saltaba si **toda la semana** en curso no estaba publicada. Si la semana estaba publicada pero **hoy** no tenía comidas, **no saltaba nada**, y no había popup.
- **Ahora la alerta es del día de hoy**: "Weekly menu not published for today" (AL-E30), roja, en el área Care del Dashboard de la educadora; el Name es el día ("Monday 09/11/2026"). Sale de lunes a viernes mientras **hoy no tenga ninguna comida publicada** (un borrador guardado no cuenta) y la educadora cuide a algún padre. **Se queda en el Dashboard hasta que publique el menú del día.** `menuMissingToday` en `lib/weekly-menu/server.ts` (lo usan la alerta y el popup).
- **Popup al entrar** (`components/weekly-menu/weekly-menu-gate.tsx`, texto AL-X04 "The menu for today is not published"): cuando la educadora entra al portal y hoy no hay menú publicado, sale una ventana con **Close** y **Open Weekly Menu**. **No bloquea**: puede cerrarla y navegar donde quiera. Cerrarla o abrir el Weekly Menu la oculta el resto de **ese día en esa sesión**; vuelve en el siguiente login (o al día siguiente) mientras hoy no tenga menú. No sale si ya está dentro del Weekly Menu. Se monta en el layout de la educadora, un nivel por debajo de los popups de documentos y cursos.
- **Opción mía**: **sábado y domingo no piden nada** (solo están en un menú si la educadora trabaja esos días). Si trabaja fines de semana y se olvida, no hay aviso esos días.
- **Opción mía**: un día sin comidas pero que la educadora no sirve (festivo, cerrado) también dispara el aviso; no hay forma de marcar "sin menú hoy". Pendiente por si lo quieres.

## Cómo está hecho

- **Educadora**: Care > Weekly Menu (`/dashboard/educator/m/weekly-menu`, rama en `components/module-route.tsx`). Tarjetas de lunes a viernes (sábado y domingo si se añaden); en cada una, un selector "Add a meal..." con las comidas que aún no están añadidas, un cuadro de texto por comida y una X para quitarla. Dos botones para toda la semana: **Save menu** (borrador) y **Publish menu / Publish changes**. Flechas para cambiar de semana y "This week".
- **Padres**: botón suelto bajo el Dashboard, "Weekly Menu" (`/dashboard/parent/weekly-menu`), solo lectura. Si tienen varias educadoras, una sección por educadora con su nombre. Las educadoras son las mismas que en sus Chats (`loadParentEducators`).
- **Datos**: tablas `weekly_menu_items` (borrador) y `weekly_menu_published_items` (lo que leen los padres) en `migration_weekly_menu.sql`: una fila por educadora, semana (su lunes), día y comida. Sin políticas RLS: solo el servidor lee y escribe, comprobando quién es la persona (la lógica de qué se marca al publicar está en `planPublish`, `lib/weekly-menu/model.ts`). La lista de comidas está en el código (`lib/weekly-menu/model.ts`), no en SQL.
- **Alerta** AL-E30 "Weekly menu not published for today" (`lib/alerts/catalog.ts`, `lib/weekly-menu/alerts.ts`), roja, en el área **Care** del Dashboard de la educadora. Se calcula al cargar; no se guarda nada.
- **Menú de padres**: "Weekly Menu" salió de My Workspace y es un botón suelto (`PARENT_ROOT_ENTRIES` en `lib/menus/parent-menu.ts`, `lib/menus/catalog.ts`). Dirección nueva a propósito (la clave de una entrada es su dirección): el menú base de la tabla se pone al día solo, sin SQL.

## Opciones mías (no decididas; Irene las confirma o cambia)

- **Qué significa "lunes due"** (09/11/2026; sustituido el 28/11/2026 por la alerta del día de hoy): el menú de una semana vence el lunes de esa semana; la alerta es ahora diaria, de lunes a viernes.
- **Quién recibe la alerta**: solo la educadora, y solo si cuida a algún padre (uno que registró ella o padre de un niño suyo). Una educadora sin familias no recibe la alerta.
- **Semana publicada** = al menos una comida publicada (una semana a medias cuenta). (Antes: "creada" y sin borrador; sustituido por Save / Publish.)
- **Texto** de cada comida: hasta 500 caracteres. Una comida añadida y vacía no deja guardar (hay que escribirla o quitarla).
- **Semanas**: se puede ver y editar cualquier semana (pasadas y futuras) con las flechas; los padres también pueden navegar.
- **Otros roles**: la coordinadora y el admin leen la lista de todas las educadoras (ver arriba); la asistente sigue con la página vacía. Solo la educadora escribe.
- **Color del botón de padres** en el menú: `orange`, el más cercano de los tonos que existen (no hay tono terracota).

## Definición por servicio (09/11/2026, hilo de formularios; ver `base-complex-forms.md`)

Qué comidas se ofrecen en "Add a meal..." y cómo se llaman salen ahora de una **definición** (Master Data / Service Data > Complex forms > Weekly Menu), con copia por servicio. La educadora (`components/weekly-menu/meal-defs.tsx`), los padres y los mensajes del servidor usan los nombres de la definición; `mealLabel` y `checkItems` (`lib/weekly-menu/model.ts`) aceptan las comidas como parámetro opcional. Una comida apagada no se ofrece, pero un menú que ya la tiene la sigue mostrando. Sin la tabla `complex_form_definitions`, todo sigue como antes.

## Pendiente

- Irene ejecuta `migration_weekly_menu.sql` en Supabase. Hasta entonces la pantalla avisa de que falta el SQL y la alerta no aparece. (Si ya ejecutaste la primera versión, vuelve a ejecutarlo entero: es idempotente y solo añade la tabla de lo publicado.)
- Probar en pantalla con educadora y con padre (no probado todavía).
- Pendiente (no pedido): copiar la semana anterior; ver los menús de sus educadoras desde coordinadora/admin; bola numérica en el menú Care.

## Campos extra por semana (10/11/2026, hilo de formularios; ver `base-complex-forms.md`)
La definición de Weekly Menu puede llevar **campos extra** (la cabecera común de los complex forms): **un conjunto de respuestas por educadora y semana** (tabla `weekly_menu_weeks`: `extra` = borrador, `published_extra` = lo que leen los padres). Salen arriba, antes de los días ("This week"). **Save menu** guarda el borrador, **Publish** lo publica (un campo obligatorio vacío no deja publicar; el borrador puede estar incompleto) y un cambio solo de estos campos cuenta como "Unpublished changes". Los padres y el personal lo ven encima del menú. **Opción de Claude (provisional)**: por semana y no por comida; falta SQL y probar.

## Weekly Menu en la ficha de la educadora (10/11/2026)
**Decidido** (Irene, 10/11/2026: "tampoco está en el detalle de la educadora, en Master > Team"). El detalle de una educadora en The Team (coordinadora y FDC admin) tiene un botón **Weekly Menu** (grupo azul, el de Safety, junto a Changes at the Residence). Abre la lista de menús **solo de esa educadora**, bajo su tira (`?from=educator:<id>`), con la misma regla de quién ve a quién. Sin el botón, Care > Weekly Menu sigue listando a todas las educadoras que la persona ve. Falta probarlo.

## Pantalla de la educadora: rediseño de usabilidad (03/12/2026, menú básico de Koolanga)

**Estado: Opción** (boceto de Claude, pendiente de que Irene lo apruebe). Boceto: `docs/mockups/koolanga-educator-weekly-menu.html` (http://localhost:4317/koolanga-educator-weekly-menu.html, arrancando "mockups"; `#publish` abre la ventana de publicar y `#parents` lo que ven los padres).
- **Una tabla: comidas en filas y días en columnas** (lunes a viernes en una sola fila, hoy marcado en verde oscuro). Se escribe directamente en cada casilla. **Cambia** la rejilla de tarjetas con "Add a meal..." en cada día (no decidida para la educadora, ver 20/11/2026). Motivo: se ve toda la semana de un vistazo y se compara un día con otro.
- **Las filas son las comidas que ella sirve**; "Add a meal you serve" añade otra fila (de las de la definición del servicio). Casilla vacía = nada ese día.
- **"Same every day"** en cada comida (copia el lunes a toda la semana), en vez de los botones de copiar por comida y por día (eran Opción, 09/11/2026).
- **Save draft / Publish changes** y estado (Published, "1 change not published"). La casilla cambiada sin publicar sale en amarillo con lo publicado antes.
- **Publicar un cambio de hoy**: la ventana con el día tal como lo verán los padres, con Changed y Planned (decidido).
- **What parents see**: los días en una sola fila (decidido el 20/11/2026).
- **Nuevo (Opción)**: franja **"Food needs of your children"** con las alergias y dietas de sus niños (sale de Medical Conditions), para planear el menú.
- **Nuevo (Opción)**: **Copy last week** (estaba en Pendiente, no pedido).
- Se mantienen el botón de la bandera (Dietary guidelines), Add Saturday / Add Sunday y la Australian Guide to Healthy Eating al final (decidido). La columna de hoy es la que Daily Routine enseña como "On the menu today".

## NQSphere (10/12/2026)

Hilo "Care – Weekly Menu". Lo común del bloque está en `base-care.md` (Weekly Menu es un **registro con pantalla propia**, punto 2). Todo lo de esta sección es **Opción** de Claude salvo lo que se dice "Decidido", que son decisiones de Irene en `riskcare` y se mantienen. Irene pidió programarlo el 10/12/2026 ("codifica") sin contestar aún las preguntas: se programó con lo del boceto (ver "Construido", al final).

Boceto: `docs/mockups/nqsphere-care-weekly-menu.html` (http://localhost:4317/nqsphere-care-weekly-menu.html, servidor "mockups"). Partes:
- Educadora: `#educator` (la semana), `#copy` (copiar otra semana), `#publish` (publicar un cambio de hoy), `#print` (imprimir para colgar), `#todo` (To do y la ventana al entrar).
- Coordinadora (y Service Admin, la misma pantalla): `#coordinator` (lista), `#coordinator-week` (un menú abierto).
- Padre: `#parent`.
- Servicio: `#design` (Master Data > Forms > Weekly Menu, copia de Koolanga).
"Hoy" es el jueves 03/12/2026, como en el resto de bocetos.

### Lo que se mantiene (Decidido en `riskcare`)
- Un menú **por educadora** y por semana. Los padres lo ven en un botón suelto de su menú, sin bloque.
- **Save draft** (solo lo ve ella) y **Publish** / **Publish changes** (lo ven los padres). Se puede preparar y publicar una semana futura, y cambiar lo ya publicado.
- **Un cambio de hoy en una semana ya publicada** sale marcado a los padres (Changed / Added / Removed, con "Planned" tachado). Antes de publicarlo, la ventana enseña el día tal como lo verán. Los cambios de otros días y de otras semanas llegan sin marca.
- **Sábado y domingo fuera por defecto**; se añaden si trabaja esos días.
- **Aviso del día**: si hoy (lunes a viernes) no tiene nada publicado, fila roja en To do hasta que lo publique y una ventana al entrar, que no bloquea.
- **Coordinadora y Service Admin**: la lista de los menús de las educadoras que ven, solo lectura; una fila abre el menú como lo leen los padres. También desde la ficha de la educadora en The Team.
- Padres: los días en **una sola fila**; botón con la bandera (Dietary guidelines) y la Australian Guide to Healthy Eating al final. Banda sage en cada día.

### Propuesta (Opción)

**1. Pantalla de la educadora: una tabla, comidas en filas y días en columnas.** Es la del boceto de usabilidad del 03/12/2026, que pasa a ser la de NQSphere. Se escribe directamente en cada casilla; hoy en verde oscuro; la casilla cambiada sin publicar, en amarillo con lo que los padres siguen viendo (ver "Casilla cambiada sin publicar", Decidido). Arriba, el estado (Published, "N changes not published").
- Pros: se ve la semana entera y se compara un día con otro; copiar y comprobar es más fácil.
- Contras: con sábado y domingo añadidos, las columnas se estrechan (7 columnas caben a 1536 px; en un móvil, la tabla se desplaza de lado).

**2. Lo que cambia cada servicio sale del motor de formularios** (`lib/forms`), con su base de Irene y la copia de cada servicio (Duplicate for a service → Publish), igual que cualquier formulario. Un tipo nuevo `weekly_menu` con **dos secciones de significado fijo** (con candado: se renombran, no se quitan):
- **This week**: preguntas que se contestan una vez por semana y salen arriba (por ejemplo "Theme or celebration this week", "Notes for families"). Cualquier tipo de pregunta del motor.
- **Each day**: **cada pregunta es una fila (una comida)** de la tabla. Solo texto corto o largo. La clave fija es la comida; el servicio renombra, ordena, quita o añade comidas. "Required" significa "hay que escribirla en cada día de cuidado para publicar" (en el boceto, Koolanga pide Lunch). La ayuda sale dentro de la casilla vacía.
- La **base de Irene**: Breakfast, Morning Tea, Lunch, Afternoon Tea, Late Afternoon Tea y Dinner, ninguna obligatoria, sin preguntas de semana.
- **Qué le falta al motor** (pequeño): una sección con significado fijo y los tipos de pregunta limitados **por sección** (hoy se limitan por tipo de registro, `FormKind.fieldTypes`). **No** hace falta "grupos que se repiten": los días ya son la repetición, y la pantalla es propia.
- Una comida quitada del diseño no sale en las semanas nuevas; lo **ya publicado guarda el nombre que tenía**, así que el historial no cambia.
- **Daily Routine** usa las preguntas de "Each day" como sus comidas (como en `riskcare`, 28/11/2026) y lee el menú publicado de hoy. Lo decide el hilo Care – Daily Routine; aquí solo se deja la pieza común (leer el menú de hoy y publicar solo hoy).
- Pros: un solo motor (en `riskcare` eran "Complex forms" aparte); el servicio cambia comidas y preguntas sin código. Contras: el diseñador tiene que entender dos secciones especiales.

**3. Datos: una fila por educadora y semana**, en vez de las tres tablas de `riskcare` (`weekly_menu_items`, `weekly_menu_published_items`, `weekly_menu_weeks`). Tabla `weekly_menus`: servicio, educadora, lunes de la semana, `draft` (respuestas de "This week" y de cada día), `published` (lo que leen los padres, con los nombres de las comidas y las marcas de hoy), `published_at`. El SQL se da en el chat cuando se apruebe.
- Pros: guardar y publicar es una sola escritura; el motor comprueba las respuestas como en cualquier formulario; la marca "Planned" va dentro de lo publicado. Contras: contar comidas o buscar "¿hoy está publicado?" se hace leyendo el JSON (para el volumen de un servicio, sin problema).

**4. Los días salen de su ficha.** Por defecto, los "Days of care" de sus Professional details (The Team); hoy, lunes a viernes. "Add Saturday" sigue para una semana suelta.
- Pros: la educadora que trabaja los sábados no los añade cada semana, y el aviso sigue sus días (hoy no avisa los sábados aunque trabaje). Contras: "Days of care" es hoy una pregunta del diseño de partida, no del sistema: un servicio podría quitarla. Habría que ponerle candado; si no está contestada, lunes a viernes.

**5. "No care this day"** en el ⋯ de cada día (festivo, vacaciones): el día sale rayado, los padres ven "No care" y no hay aviso. Era un Pendiente de `riskcare` (un festivo disparaba el aviso).

**6. Copiar.**
- **Same every day** en cada comida (copia el lunes a toda la semana) y **Copy this day to…** en el ⋯ de cada día (copia todas las comidas de ese día a los días que marque).
- **Copy another week** (estaba Pendiente): la semana pasada u otra publicada, y "solo las casillas vacías" o "toda la semana". No se guarda hasta Save draft o Publish.
- Alternativa no propuesta ahora: **menús rotativos** (plantillas de 4 semanas que se repiten). Pros: se planea una vez. Contras: otra pieza que mantener. Elegir "Another week…" ya cubre un menú que se repite cada 4 semanas.

**7. Print to display.** La semana publicada en una hoja A4 apaisada (la hoja de papel de NQSphere, Print / Download PDF) para colgarla en casa. La Regulation 80 pide que el menú semanal esté expuesto en el servicio. **Sin nombres de niños ni necesidades**: la ven todas las familias.

**8. To do y Calendar.**
- Rojo (Decidido): "Weekly menu not published for today", en sus días de cuidado, mientras hoy no tenga nada publicado. La ventana al entrar sale una vez al día.
- **Naranja (nuevo)**: "Menu for next week not published" desde el **viernes**, con vencimiento el lunes. Es el "los lunes son due" del primer pedido: avisa antes, no el mismo lunes.
- **Calendar: nada.** Un vencimiento cada lunes sería ruido; To do basta.
- Coordinadora: sin fila en To do; lo ve en su lista ("Not published" de esta semana). Ver preguntas.

**9. "Food needs of your children"** encima de la tabla: alergias y dietas de sus niños, para planear. Sale de Medical Conditions y de Parent Requirements cuando esos hilos lo decidan; no se escribe aquí. No se propone comprobar el texto del menú contra las alergias (por ejemplo, avisar si pone "peanut"): da falsa seguridad y avisos falsos.

**10. Lista de la coordinadora** con la lista común (`components/list/data-list.tsx`): Week, Educator, Status, Meals, Published y **Changes on the day** (nueva: cuántas comidas se cambiaron en su propio día, lo que los padres vieron marcado). Mismas filas que en `riskcare`: las semanas publicadas de las últimas 12 y las de adelante, y una fila "Not published" por educadora para la semana en curso. Un borrador nunca se ve.

**11. Padres**: lo publicado, con "This week" arriba y "No care" en los días sin cuidado. Con dos educadoras, una sección por educadora (Decidido). El portal del padre aún no existe en NQSphere: esta pantalla es la primera que lo necesita.

**12. Lo que no se trae de `riskcare`**: las tres tablas; la lista de comidas en el código (`lib/weekly-menu/model.ts`); la definición en Complex forms; `FloatingList` (ahora `DataList`); la paleta propia de colores (queda solo la banda sage). Sí se trae, limpia, la regla de las marcas de hoy (`planPublish`), que está bien pensada y probada en el diseño.

### Pendiente
- Irene: revisar el boceto y contestar las preguntas.
- Claude, cuando se apruebe: la sección de significado fijo en el motor de formularios, el tipo `weekly_menu`, la tabla (SQL en el chat), las pantallas y To do.
- Depende de otros hilos: "Food needs" (Care – Medical Conditions y Care – Parent Requirements); qué comidas y qué "Change menu" usa Daily Routine (Care – Daily Routine); el portal del padre.
- La **asistente** (Decidido en `riskcare`: tiene las mismas pantallas si tiene autorización para esas familias). Falta decidir si lee o escribe el menú de su educadora.

### Preguntas para Irene
1. ¿La tabla (comidas en filas, días en columnas) para la educadora, en vez de las tarjetas por día de `riskcare`?
2. ¿Los días por defecto salen de "Days of care" de su ficha? Supone poner candado a esa pregunta en The Team.
3. ¿"No care this day" para festivos?
4. ¿"Copy another week" basta, o quieres menús rotativos de varias semanas?
5. ¿"Print to display" para colgar el menú en casa?
6. ¿Aviso naranja desde el viernes para la semana siguiente? ¿La coordinadora recibe algo en To do o le basta la lista?
7. ¿"Required" en una comida (Koolanga pide Lunch todos los días) te parece útil o sobra?
8. La asistente: ¿solo lee el menú de su educadora o también lo escribe?

### Casilla cambiada sin publicar (13/12/2026)

**Estado: Decidido** (Irene, 13/12/2026: "Sí, hazlo"). Irene no entendía la casilla vacía con "was …" abajo.
- Debajo de la casilla en amarillo: **"Parents still see: …"** con lo publicado, o **"Parents don't see it yet"** si es nuevo. Sustituye a "Not published · was …" y "Not published · new".
- **Put back**: enlace que vuelve a escribir en la casilla lo que los padres siguen viendo. Solo sale si había algo publicado. Como cualquier cambio, se guarda con Save draft o Publish.

### Cambios durante la semana (13/12/2026)

**Estado: Decidido** (Irene, 13/12/2026: "se tiene que mantener el cambio, o sea si se cambia algo se debe poder ver qué había antes y que algo cambió. El padre necesita ver el menú original, y los cambios que se hayan producido durante la semana"). **Sustituye** a la marca solo del día de hoy (Decidido en `riskcare`, 09/11/2026).
- Con la semana ya empezada, **todo cambio publicado** se marca con lo que había antes, sea de un día pasado, de hoy o de uno que aún no ha llegado. Un día que pasa a "No care" enseña las comidas que se quitan.
- Las marcas se quedan en el menú de esa semana.
- **Opción** (de Claude): antes de que empiece la semana los cambios no se marcan (el original es lo que estaba publicado al empezar); si la primera publicación es a mitad de semana, esa es la original; "This week" (tema, notas) no se marca.
- **Volver al original quita la marca** (Irene, 13/12/2026: "Sí, quítala"): si la casilla vuelve a lo que había al empezar la semana, desaparece la marca.
- **Una sola línea** (Irene, 13/12/2026: "qué significa planned, qué significa then? porque tan complicado todo. Está el menú actual y el que tendrán los niños y el menú original, cambiado de o algo así"): debajo de la comida, **"Changed from: …"**, **"Removed: …"** o **"Added"**. Sin etiquetas, sin "Planned" ni cambios intermedios. Igual para el padre y la educadora.
- **Lo último publicado** (Irene, 13/12/2026: "debería poner lo último publicado que había"): "Changed from" y "Removed" enseñan lo que los padres leían justo antes del cambio, no el texto de principio de semana. El de principio de semana se guarda solo para quitar la marca si se vuelve a él.
- La ventana antes de publicar se llama "Change this week's menu?" y enseña cada día cambiado. La lista de la coordinadora dice "Changes in the week".

### Pantalla del padre (13/12/2026)

**Estado: Opción** (construida porque Irene entró como padre y no veía el menú, 13/12/2026). SQL ejecutado por Irene y **probada en pantalla como padre** (13/12/2026): el menú publicado de una educadora con la comida cambiada el jueves y "Planned", y la otra educadora como no publicada. En una pantalla de móvil, las flechas de semana ya caben en una línea y los días van apilados (ver "Los días en el móvil"). Las marcas en una sola línea ("Changed from", "Added") vistas como padre tras publicar Irene como Adriana (13/12/2026).
- La misma entrada Care > Weekly Menu (como Daily Routine; en `riskcare` era un botón suelto sin bloque). Flechas de semana, "This week", los días en una fila y las marcas. Con dos educadoras, una sección por educadora.
- El padre **no lee la tabla** (tiene dentro el borrador): solo la función `parent_menus(semana)`, que da lo publicado de las educadoras de sus niños (parent or guardian). Necesita además `CARE.WEEKLY_MENU` para el rol PARENT.

### Los días en el móvil (13/12/2026)

**Estado: Decidido** (Irene, 13/12/2026: "Sí, apílalos"). En una pantalla de móvil (menos de 768 px) los días del menú que se lee van **uno debajo de otro, con hoy arriba** y los demás en su orden. En ordenador y tableta siguen en una fila (Decidido, 20/11/2026). Vale para el padre y para quien abre un menú publicado. Probado como padre (13/12/2026): apilados en estrecho y en fila en ancho; "hoy arriba" sin probar (era domingo).

### La educadora también ve los cambios (13/12/2026)

**Estado: Decidido** (Irene, 13/12/2026: "pero la educadora cómo ve los cambios? ella también lo debe ver").
- **Opción** (de Claude, el cómo): en su tabla, cada casilla con un cambio ya publicado lleva la misma etiqueta que ven los padres (Changed, Added, Removed) y "Planned" tachado. El amarillo sigue siendo solo "sin publicar".
- **Opción** (de Claude): botón **What parents see** (el mismo nombre que en Daily Routine) con el menú publicado tal como lo leen los padres; ahí salen también las filas de comidas que se quitaron.

### Same every day (13/12/2026)

**Estado: Decidido** (Irene, 13/12/2026: "Sí, ponla"). Irene preguntó de dónde copiaba. Antes copiaba el lunes sin preguntar y, con el lunes vacío, borraba los demás días.
- Abre una ventana "Lunch, every day" con el texto para todos los días (viene el del primer día que tenga algo; se puede cambiar o escribir otro).
- Avisa de los días en los que sustituye un texto distinto. Sin texto, no hace nada.
- **Copy this day to…** se queda como está: una comida vacía del día de origen vacía la de los días marcados (Irene, 13/12/2026: "Déjalo así").

### Construido (10/12/2026)

**Estado: Opción** (programado con lo del boceto porque Irene dijo "codifica", 10/12/2026; las 8 preguntas siguen abiertas y cada respuesta puede cambiar una pieza). Falta el SQL y probarlo en pantalla.

- **Motor de formularios: secciones fijas.** `FormKind.fixedSections` (`lib/forms/kinds.ts`): un tipo puede tener secciones con significado fijo, que se renombran pero no se quitan ni se añaden otras, cada una con sus tipos de pregunta. `plain` quita "Show only if" y "Show in the list". Lo comprueba `normalise` (`lib/forms/content.ts`) al guardar el diseño y al leerlo; el diseñador (`components/forms/form-designer.tsx`) pone candado, la ayuda de cada sección y solo los tipos permitidos. Sirve para otros tipos que lo necesiten.
- **Tipo `weekly_menu`** ("Weekly Menu" en Master Data > Forms): "This week" (cualquier tipo) y "Each day" (texto corto o largo; cada pregunta es una comida). Base: las seis comidas, ninguna obligatoria.
- **Datos**: tabla `weekly_menus` (una fila por educadora y semana; `draft` y `published` en JSON). RLS: lee quien ve los registros de la educadora (`can_see_team_member`); solo ella escribe; no se borra.
- **Lógica** (`lib/weekly-menu/model.ts`, sin base de datos): días por defecto desde "Days of care" (lunes a viernes si no está contestado); comidas de la semana anterior más las obligatorias; comprobación de lo que manda el navegador (hasta 500 caracteres por casilla); para publicar, al menos una comida y las obligatorias en cada día con cuidado; las marcas de hoy con la regla de `planPublish` de `riskcare`. Se probó con un script (ver abajo).
- **Lectura y acciones**: `lib/weekly-menu/read.ts` y `lib/weekly-menu/actions.ts` (`saveMenu`, `publishMenu`, `weekToCopy`). Solo escribe quien tiene el rol `EDUCATOR` y la autorización `CARE.WEEKLY_MENU`. Sin la tabla, la página dice "The weekly menu is not set up yet: the database update is missing."
- **Pantallas** (`/care/weekly-menu`):
  - Educadora (`components/weekly-menu/menu-editor.tsx`): la tabla del boceto, flechas de semana (`?week=`), estado, casillas amarillas con "Parents still see" y "Put back", "This week" con los campos del motor, ⋯ de cada día (No care this day, Copy this day to…, quitar un día que no es de cuidado), Same every day, Add a meal, Add Saturday / Sunday, Copy another week, Save draft, Publish y la ventana "Change today's menu?" con el día como lo verán los padres. Print to display (`print-menu.ts`, A4 apaisado, sin datos de niños).
  - Coordinadora y quien gestiona el equipo: la lista con `DataList` (Week, Educator, Status, Meals, Published, Changes on the day) y `/care/weekly-menu/[id]`, el menú como lo leen los padres (`menu-read.tsx`), con Print / Download PDF. `?educator=<id>` lista solo una educadora (para el botón de su ficha, todavía sin poner).
  - Quién ve qué pantalla: tener el rol `EDUCATOR` da el editor; el resto, la lista. Una persona con los dos roles ve solo el editor.
- **To do** (`lib/todo/providers/weekly-menu.ts`): rojo "Weekly menu not published for today" en un día de cuidado sin nada publicado hoy (un borrador no cuenta; "No care" no avisa); naranja "Menu for next week not published" desde el viernes, con vencimiento el lunes. Solo para la educadora.
- `FieldInput` de `components/forms/form-sheet.tsx` se exporta (sin cambios) para dibujar "This week".

**Sin hacer todavía** (Pendiente; puesto al día el 16/12/2026 en "Sección terminada", al final):
- La **ventana al entrar** ("The menu for today is not published"): va en el marco de la app y depende de que exista un sitio para avisos al entrar.
- El **botón Weekly Menu en la ficha de la educadora** (The Team). La página ya acepta `?educator=<id>`.
- **Padres**: ver "Pantalla del padre (13/12/2026)"; no hay portal completo todavía.
- **Food needs of your children**: depende de Medical Conditions y Parent Requirements.
- **Daily Routine** leyendo el menú de hoy: lo decide ese hilo (`lib/weekly-menu/read.ts` tiene lo necesario).
- La **bandera de Dietary guidelines** y la imagen de la **Australian Guide to Healthy Eating** (Decidido en `riskcare`): no se trajeron; falta copiar la imagen y el botón.
- **Candado de "Days of care"** en The Team (pregunta 2).
- Probar lo que falta (ver "Qué se probó").

**Qué se probó**: `npm run typecheck` y ESLint de los ficheros tocados, sin errores. La lógica de `model.ts` y las secciones fijas del motor, con un script: días por defecto, comprobación del borrador (casillas de más, comida desconocida, más de 500 caracteres), publicar (vacío, obligatoria que falta), las marcas de hoy (primera publicación sin marca; cambio de hoy con "Planned"; segundo cambio conserva el primer "Planned"; volver a lo previsto quita la marca; el 13/12/2026, con la regla de la semana: día pasado y futuro, No care, fila de comida quitada y antes de empezar la semana), y el diseño (sección añadida, sección quitada, tipo no permitido, "Show only if" quitado). **En pantalla** (11/12/2026, tras el SQL de Irene): educadora: guardar borrador y recargar, Same every day, publicar, cambio de hoy (casilla amarilla, "1 change not published", ventana "Change today's menu?" con Changed y Planned), No care this day, Copy another week; To do sin aviso con hoy publicado. Coordinadora: la lista (Published con 1 cambio en el día, Not published de otra educadora) y el menú abierto con su marca; un clic en la fila lo abre, como en las demás listas (`components/weekly-menu/staff-menu-list.tsx`). **No probado**: imprimir, Copy this day to…, los avisos rojo y naranja de To do, una comida obligatoria, pantallas estrechas.

### Sección terminada (16/12/2026)

Irene (16/12/2026, en el hilo principal de Care): "déjame todo programado y luego probaré. Quiero la sección Care terminada totalmente". Se programó lo que faltaba, con las preguntas abiertas resueltas con la recomendación de Claude. **Todo lo de esta subsección es Opción** hasta que Irene lo pruebe.

**Las 8 preguntas, como han quedado programadas:**
1. Tabla (comidas en filas, días en columnas). Sí.
2. Los días salen de "Days of care" y esa pregunta queda con **candado** en The Team (se renombra; no se quita ni cambian los días).
3. "No care this day". Sí.
4. Basta "Copy another week": sin menús rotativos.
5. "Print to display". Sí.
6. Aviso naranja desde el viernes. La coordinadora no recibe nada en To do: le basta la lista.
7. "Required" en una comida se queda.
8. La **assistant** y la **relief** solo **leen** lo publicado de las educadoras con las que trabajan (función `shared_menus`, como `parent_menus`); solo escribe la educadora. La relief tiene además su propio menú y debajo "Menus of the educators you work with".

**Añadido:**
- **Ventana al entrar** "The menu for today is not published" (Decidido en `riskcare`, 28/11/2026): `components/weekly-menu/today-gate*.tsx`, montada en `app/(app)/layout.tsx`. No bloquea; cerrarla o abrir Weekly Menu la oculta ese día en esa sesión.
- **Botón Dietary guidelines** (bandera) e **imagen de la Australian Guide to Healthy Eating** al final, para quien escribe o lee el menú de sus niños o de su educadora (Decidido en `riskcare`, 09/11/2026). La imagen está en `public/weekly-menu/`.
- **Food needs of your children** encima de la tabla: planes de Medical Conditions (todos menos asma y epilepsia) y Parent Requirements de tipo Food, de los niños que cuida. Cada uno abre su plan. Si no hay ninguno, la franja no sale. No se compara con el texto del menú.
- **Sin avisos para la relief sin casa** ("Relief educator" = Yes): no tiene menú propio que publicar.
- Abrir el menú de **otra educadora desde su ficha** (`?educator=<id>`) enseña la lista de ella, también a quien es educadora.
- El botón Weekly Menu en la ficha de la educadora ya existe (lo puso otro hilo) y la ventana "Change menu" y la lectura del menú de hoy son de Daily Routine.

**Qué se probó**: `missingToday` (6 casos), el candado de "Days of care" con la comprobación real del diseño, y la hoja de imprimir (días, "No care", "This week", texto escapado), con un script; ESLint de lo tocado, sin errores. **No probado en pantalla**: la ventana al entrar, Food needs, la guía, la vista de assistant y relief, el candado en el diseñador, imprimir desde el navegador, Copy this day to…, una comida obligatoria y los avisos de To do.
- **SQL**: falta que Irene ejecute `shared_menus` y la autorización `CARE.WEEKLY_MENU` del rol ASSISTANT (dado en el chat el 16/12/2026). Sin él, la relief no ve los menús de las educadoras que cubre y la assistant no ve el menú.
