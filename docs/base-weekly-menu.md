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
