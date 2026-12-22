# base-daily-routine — formulario Daily Routine (el día a día de los niños)

Creado: 09/11/2026. Última actualización: 22/12/2026 (sección "Sin Day details (22/12/2026)")

## Decidido (Irene, 09/11/2026, en el chat)
- Daily Routine **no usa el motor de formularios** (`lib/record-forms`): es más completo que un formulario simple, tiene pantalla propia.
- **Cada hora/evento es una fila con datos separados** (hora, tipo, cantidad, comentario), no un texto suelto.
- Escribir una hora a mano no debe hacer falta: un **botón de reloj** añade la **hora actual**. Solo se escribe un comentario si hace falta.
- **El reloj va igual en todas las secciones**, también en Nappy Changes: sigue el mismo diseño que el resto.
- **Nappy Changes**: el último icono (nappy cream) se **quita**. Orden: **Dry primero**, Wet, Soiled, Diarrhoea (icono nuevo), Toilet. Iconos confirmados: gota = Wet, tachado = Dry, triángulo = Soiled, váter = Toilet.
- **Meals & Food**: **iconos de cantidad**: nada, poco, normal, mucho.
- **Los niños de cada día los marca la educadora al principio del día** (los que vienen). Desde entonces salen bajo cada sección.
- **Los padres ven la rutina de su hijo al momento** (sin publicar).
- **Cada educadora anota lo suyo.** Un niño no estará con dos educadoras diferentes el mismo día (es muy raro).
- **Menú de padres**: Daily Routine sale de My Workspace y es un **botón suelto** en la raíz (como Weekly Menu), "porque workspace va a ser como cosas que los padres pueden actualizar".
- **El servicio elige qué secciones usa.** Se marcan en **Service Setup > Organisation Settings**, en **otra pestaña** (Daily Routine).
- **Sin alertas** si un niño no tiene nada anotado.
- **Pantalla de la educadora (Irene, 09/11/2026, después de verla): no quiere dos pestañas** (Today / History). Hay que replantearla. La parte de los padres le gusta y no cambia.
- **Desde el historial (la ventana del día de un niño) la educadora debe poder cambiar lo que se equivocó** (Irene, 09/11/2026: "se ha podido equivocar"). Cambia o borra sus filas de cualquier día (antes solo las de hoy). Los padres ven el cambio al momento.
- **La educadora puede plegar y desplegar las secciones** de su tablero de hoy para facilitar lo que introduce (Irene, 09/11/2026). Se pliega pulsando el nombre de la sección; además "Collapse all" y "Expand all". Lo que había escrito en una sección plegada no se pierde, y junto al nombre sale cuántas filas lleva hoy. Qué secciones están plegadas se recuerda en el navegador (una comodidad del dispositivo, no un dato).
- **Un "Setup" arriba, junto al icono (i), para que la educadora desmarque las secciones que no va a usar nunca** (Irene, 09/11/2026). Solo cambia SU tablero: el listado de días, la coordinadora y los padres siguen viendo todo lo anotado. Se guarda por educadora (tabla `daily_routine_preferences`, `migration_daily_routine_preferences.sql`) y siempre se queda al menos una sección. Va dentro de lo que el servicio ya activó en Organisation Settings.
- **Calendario en la fecha** (Irene, 09/11/2026): las flechas para moverse entre días se quedan, y al pulsar la fecha del centro sale un calendario para elegir el día. Es la barra de días de los padres (`components/daily-routine/day-nav.tsx`), la única pantalla de Daily Routine con navegación por días; el listado de educadora, coordinadora y admin ya filtra por fechas (Desde / Hasta) en la cabecera Day. El calendario no deja elegir días futuros.
- **El calendario de los padres marca los días con registros** (Irene, 09/11/2026: "que el calendario marque de color cuando se abre aquellos días con registros para el niño"). El calendario del navegador no puede marcar días, así que es uno propio (`components/daily-routine/day-calendar.tsx`): meses con flechas, día elegido en verde oscuro, días con filas en terracota claro, hoy con un aro. Marca los días con filas del hijo de `?child=`, o de todos sus hijos si no hay. Cada mes se pide al servidor al abrirlo o cambiar de mes. No se usa en otros roles: no tienen navegación por días.
- **El padre también ve el listado de días abajo** (Irene, 09/11/2026), debajo del día abierto: misma lista que las demás (Day, Child, Educator, Entries, filtros, páginas, Load older days), de todos sus hijos, solo lectura; una fila abre ese día.
- **El listado puede estar paginado y lleva cabecera con filtros como el resto de listas** (Irene, 09/11/2026), también para la coordinadora, **por día, por niño y por educadora**. Se usa el componente de listas de la app (`FloatingList`), al que se le añadió paginación opcional (`pageSize`, 25 filas por página).
- **El listado debe mostrar ya los datos**: el coordinador (y la educadora) deben ver los días y niños en el listado. Hoy el coordinador abre la página vacía (solo se construyó la de la educadora) y la lista de History de la educadora solo se carga al abrir la página.

- **Rediseño hacia un "Daily Report"** (Irene, 09/11/2026, enseñando dos pantallas de otra app de guardería y una propuesta de pantalla de entrada): "I love the daily report, con el orden de las horas y de lo que ha pasado". **Para los padres, la línea de tiempo del día (por horas, con lo que pasó) es lo principal**, y además pueden ver **por tipo** todo (por ejemplo todos los nappies). **La educadora tendrá un botón donde ve lo que ven los padres.** La entrada de datos de la educadora debe parecerse más a la pantalla de ejemplo (tarjetas por categoría, botones grandes, historial debajo de cada una). Detalles sin decidir: ver Pendiente.

- **Respuestas de Irene al rediseño del Daily Report (09/11/2026), aplicadas:** (1) **"Por tipo" es dentro de cada día**: fichas de filtro sobre la línea de tiempo (All, Nappies, Meals...). (2) **La entrada es una tarjeta por categoría con niños marcables**: en cada tarjeta se marcan uno o varios niños y una pulsación de "Add now" crea una fila por niño (con un solo niño presente no hay que marcarlo). (3) **"Food offered" en Meals & Food: sí** (texto opcional; se propone el del Weekly Menu publicado de esa comida de hoy). (4) **En la línea de tiempo, lo más reciente arriba.**
- **Meals & Food y el Weekly Menu (Irene, 28/11/2026), aplicado:** (a) **Los tipos de comida son los del Weekly Menu** (los mismos, con los nombres y las comidas activadas de la definición del servicio): no están escritos aparte en Daily Routine, así que si el menú cambia, Daily Routine cambia con él (hoy: Breakfast, Morning Tea, Lunch, Afternoon Tea, Late Afternoon Tea, Dinner). Al elegir comida, **la hora propone la comida** (antes 9:30 Breakfast, 11:30 Morning tea, 14:00 Lunch, 16:00 Afternoon tea, 17:30 Late afternoon tea, después Dinner). (b) **Food offered es lo que la educadora planea en su Weekly Menu para ese día y esa comida, de solo lectura** en Daily Routine (se lee del menú PUBLICADO; no se escribe ni se guarda en la fila). (c) Si fue otra cosa, **se cambia el menú**: botón **Change menu** bajo la comida; abre una **ventana con el menú de hoy** (todas las comidas, con lo planeado) y lo que se publica ahí es **el Weekly Menu como si lo hiciera desde la pantalla del menú**: se publica solo el día de hoy (los otros días no se tocan, ni lo guardado sin publicar), los padres ven el cambio **marcado** (Changed / Added / Removed con lo planeado, igual que Publish menu) y **las líneas de Daily Routine ya informadas cambian al nuevo valor** (se leen del menú). (d) **Si no hay menú para ese día**, sale el mensaje "There is no Weekly Menu for today yet." y el botón **Fill in today's menu**, que abre la misma ventana para rellenarlo y publicarlo (si no hay nada planeado para la comida elegida, el mensaje lo dice y el botón es el mismo). La ventana empieza por lo publicado y, en las comidas sin publicar, por lo que la educadora tenía guardado como borrador de hoy.
- **Si la comida no está planeada en el menú, no se puede terminar de añadir** (Irene, 28/11/2026: "si no hay menú no le debe dejar terminar de añadir; tiene que cambiar el menú"): al pulsar Add now en Meals & Food con una comida que no tiene texto en el menú publicado de hoy (o sin menú de hoy), no se guarda, sale el aviso y se abre la ventana del menú de hoy en esa comida. Está comprobado también en el servidor (`addRoutineEntries`), no solo en la pantalla. Corregir una fila ya hecha no pide esto.
- **Un tablero abierto de otro día se recarga solo** (29/11/2026; Irene vio "Mark the child as here today first." con los niños marcados en pantalla): el servidor siempre usa HOY, y una página abierta desde ayer enseña a los niños de ayer como presentes. Ahora el tablero compara cada minuto (y al volver a la ventana) el día en que se cargó con el día de la educadora; si cambió, avisa y se recarga con los datos de hoy. Si aun así el servidor dice que un niño no está marcado, la pantalla se recarga en vez de dejar un tablero equivocado. Causa deducida, no comprobada con los datos de Irene.
- **Setup: la ventana ya no queda por debajo de la barra de la lista** (29/11/2026): el botón vive en el título fijo de la página, que crea su propia capa, y la ventana abierta ahí dentro quedaba bajo la barra de búsqueda de "Days and children". Ahora la ventana se dibuja fuera (`Portal`, el mismo que ya usa el tablón de Updates).
- **Pantalla de la educadora: Active = el día actual, Archived = los días antiguos** (Irene, 29/11/2026: "no me gusta que el historial esté debajo del día actual; en la pantalla que sea el current day y en archived los antiguos; con la gestión de archived como en otros sitios"), aplicado. Sustituye a "hoy arriba y la lista debajo". Usa el interruptor Active | Archived (n) de toda la app (`components/active-switch.tsx`), junto al título. Active = el tablero de hoy; Archived = la lista de los días anteriores (Day, Child, Entries, filtros, páginas, Load older days; una fila abre el día y la educadora puede corregir). El día de hoy ya no sale en la lista; el contador es el de días ya cargados. El tablero no se desmonta al mirar Archived, así que lo escrito no se pierde. **Decidido (Irene, 29/11/2026): solo la educadora** tiene Active / Archived. La coordinadora y el admin siguen con su lista completa y los padres con el día abierto y la lista debajo.
- **El día de un niño en el listado, para educadora, coordinadora y admin, es la pantalla grande con todo, y se puede corregir** (Irene, 29/11/2026: "¿por qué no sale la pantalla grande con todo que sale en la creación? ese historial por tiempo lo ven los padres, pero educadores y coordinadores deberían ver todo y cambiarlo si hubo algún error"), aplicado. Al abrir una fila del listado sale una ventana grande (`day-review.tsx`) con las mismas tarjetas por categoría de la pantalla de creación (una por sección del servicio, también las vacías), cada fila con hora, dato y comentario y **Edit** (cambiar o borrar), y un segundo botón **Parents' timeline** con la línea de tiempo que leen los padres; también muestra los Day details si el servicio los tiene. Los padres siguen solo con la línea de tiempo, de solo lectura. **Permisos nuevos:** la **coordinadora** (los educadores que ve: sus chains, o todos) y el **admin** (todo el servicio) ya pueden cambiar o borrar filas de sus educadoras, no solo leer; cada cambio hecho por alguien que no es la educadora queda en el **registro de auditoría** (`daily_routine.update_entry` / `daily_routine.delete_entry`, quién y qué fila). Los padres ven el cambio al momento. Irene dijo "educadores y coordinadores"; el admin se ha incluido porque ve lo mismo que la coordinadora (si no, se quita). **Añadir filas olvidadas a un día pasado: sí** (Irene, 29/11/2026: "sí, añadir"), aplicado: cada tarjeta de la ventana tiene **Add entry**, con la hora que elige la persona (en Sleep, hora de dormirse y, opcional, de despertarse), lo que fue y el comentario. Lo pueden hacer la educadora, la coordinadora (sus educadoras) y el admin; solo en un día en que el niño estaba marcado como presente y que no sea futuro. La fila queda a nombre de la educadora que tenía al niño ese día, y si la escribe otra persona queda en el registro de auditoría (`daily_routine.add_entry`). En un día pasado **no se exige que la comida esté en el menú** (la regla de Meals & Food es solo para hoy, porque el menú de un día pasado ya no se puede cambiar desde aquí).
- **Un color suave por categoría** (Irene, 29/11/2026: "es muy difícil diferenciar entre las secciones nappy, meals, drinks; marcar más el borde, y los registros creados con un suave background de color"), aplicado, pendiente de que Irene lo vea: cada categoría tiene borde de 2 px de su color, cabecera con fondo suave, icono y contador del mismo color, y **lo ya anotado debajo de Add now ("Today's history") son bloques con fondo suave del mismo color** (también en la ventana grande del día y en las etiquetas de la línea de tiempo de los padres). Colores (`components/daily-routine/tints.ts`): Nappy verde salvia, Meals ámbar, Drinks verde azulado eucalipto, Sleep violeta suave, Personal Care rosa, Health terracota, Daily Notes arena. Violeta, rosa y verde azulado no estaban en la paleta Natural & Warm: son tonos apagados añadidos para poder distinguir siete categorías; se cambian en un solo sitio.
- **La ventana grande del día de la educadora solo enseña las secciones que ella tiene seleccionadas en Setup** (Irene, 29/11/2026: "debería solo salir lo que ella tenga seleccionado en settings"), aplicado. Antes enseñaba todas las del servicio al corregir. Las que ocultó no salen por categoría ni tienen Add entry. **La pestaña "Parents' timeline" de esa ventana sigue enseñando todo lo que ven los padres**, también lo de las secciones que ella ocultó (es la vista de los padres). Consecuencia a tener en cuenta: si hay filas en una sección que la educadora ocultó (por ejemplo las anotó la coordinadora), no las ve por categoría; las ve en la pestaña de los padres. La coordinadora y el admin ven todas las secciones del servicio.
- **Al publicar el menú, la fila que estaba esperando se guarda sola** (Irene, 30/11/2026: intentó añadir Lunch sin menú, rellenó el menú en la ventana y el registro no se creó; se quedó solo el desayuno), aplicado. Antes la ventana solo cerraba y había que volver a pulsar Add now (era un fallo de diseño mío: el aviso decía que rellenara el menú pero no recordaba la fila). Ahora, si Add now se bloqueó por falta de menú, al publicar el menú con esa comida se guarda la fila con la misma comida, los mismos niños y el mismo comentario/cantidad, sale "Entry added." y la comida ofrecida es la que acaba de escribir. Si la comida se deja vacía en la ventana, no se guarda y el servidor lo dice. El botón de "Change menu" abierto a mano (sin fila esperando) solo cambia el menú, como antes.
- **Nota para el hilo de formularios complejos:** las opciones de Meals & Food que edita la definición de Daily Routine ya no se usan; las comidas salen de la definición del Weekly Menu (`loadSectionDefs`, `lib/daily-routine/server.ts`). El cambio de menú desde Daily Routine usa `publishDay` (`lib/weekly-menu/server.ts`) y `changeTodayMenu` (`app/dashboard/daily-routine-actions.ts`).
- **Cómo quedó (aplicado, sin probar en pantalla):** tablero de la educadora en tres niveles: "Children present" (con el botón **What parents see**, que abre la línea de tiempo de hoy como la leen los padres, de cada niño presente), "Today's records" con una tarjeta plegable por categoría (icono, nombre, contador, flecha) y, dentro, "For" (niños marcables, con All/None), los campos uno por línea con botones grandes (icono sobre el texto), el botón grande Add now (dice "for N children"), y "Today's history" (filas con hora, niño si hay varios, dato y Edit, lo más reciente arriba). Sleep: "Fell asleep" y "Woke up" para los niños marcados. Padres, ventana del día del listado y "What parents see" usan la misma línea de tiempo (`child-day-view.tsx`): hora a la izquierda sobre una línea, tarjeta con etiqueta de categoría y lo que pasó; etiquetas con la paleta Natural & Warm (salvia, eucalipto, terracota, arena). La paleta no cambia (no se aplica la propuesta pegada).
- **SQL de "Food offered": ya no hace falta** (28/11/2026): el texto ya no se escribe ni se guarda en la fila; se lee del Weekly Menu (ver más abajo). `migration_daily_routine_food.sql` se ha borrado. Si ya se ejecutó, la columna `food` de `daily_routine_entries` queda sin usar (no estorba); se puede quitar con `alter table public.daily_routine_entries drop column if exists food;`.

## Planteado por Irene con "quizás / creo" (se trata como Opción hasta que lo confirme)
- La **lista** que se va generando se muestra **por día y niño**.
- Para introducir el **día actual** hay una forma fácil de ver a todos los niños que están y actualizarlos.
- Las **secciones** son las de su imagen 1: Nappy Changes, Meals & Food, Drinks & Hydration, Sleep & Rest, Personal Care, Health & Wellbeing, Daily Notes.

## Opción de Claude (09/11/2026; aplicadas al construir, pasan a Decidido cuando Irene lo diga)
1. **Una sola pantalla de sección para las 7 secciones**: cada sección es una definición en código (`lib/daily-routine/model.ts`: nombre, icono, opciones, cantidad, número, inicio/fin). Añadir o cambiar una sección es tocar una línea.
2. **Pantalla de la educadora** (Irene, 09/11/2026: "se ve lo del día arriba y el historial abajo en forma de lista", sin pestañas; aplicada, pendiente de que la vea): Care > Daily Routine (`/dashboard/educator/m/daily-routine`), una sola página. **Arriba, el día de hoy**: cuadro "Children here today" (casillas con los niños de la educadora, empieza vacío) y una caja por sección con los niños presentes. **Debajo, "Days and children"**: una fila por día y niño (más reciente primero) con el número de filas; la fila abre el día completo del niño. Los niños de hoy salen en la lista en cuanto se marcan (la lista se actualiza sola); los días anteriores vienen del servidor.
2b. **Coordinadora y admin** (Irene, 09/11/2026: "la coordinadora ve la lista"): ven el mismo listado a pantalla completa, solo lectura, con la columna de la educadora. La coordinadora ve las educadoras de sus chains (o todas si ve los datos de todas las educadoras; misma regla que el resto de la app); el admin, todas las del servicio. La asistente sigue con la página vacía.
3. **Cómo se añade una fila**: se marcan los iconos (o la comida, o la cantidad), se escribe un comentario si hace falta y se pulsa el **botón de reloj**, que escribe la hora actual (en la zona horaria de la educadora). Comida sin elegir = la que corresponde a la hora (antes de 9:30 Breakfast, 11:30 Morning tea, 14:00 Lunch, 17:00 Afternoon tea, después Dinner). Para anotar algo con otra hora: se añade y se cambia la hora pulsando la fila.
4. **Sleep & Rest**: "Fell asleep" crea la fila con el inicio; mientras duerme, el mismo botón dice "Woke up" y escribe el fin. La duración se calcula.
5. **Qué lleva cada sección** (todas con reloj y comentario opcional salvo Daily Notes, donde el comentario es obligatorio):
   - Nappy Changes: Dry, Wet, Soiled, Diarrhoea, Toilet (una).
   - Meals & Food: comida (Breakfast, Morning tea, Lunch, Afternoon tea, Dinner) + cantidad (None, Little, Normal, Lots, obligatoria).
   - Drinks & Hydration: tipo (Water, Milk, Bottle, Other) y ml opcional.
   - Personal Care: Hands, Face, Clothes change, Hygiene (varias).
   - Health & Wellbeing: Well, Unsettled, Unwell y temperatura opcional (30 a 45 °C).
6. **Corregir**: la educadora cambia o borra sus filas pulsándolas, en el tablero de hoy o en la ventana del día de un niño del listado (ver Decidido). Inconveniente a tener en cuenta: los padres ya pudieron leer el dato antiguo y no queda rastro de que se cambió. Si se quiere, una marca "edited" o limitar los días que se pueden cambiar.
6b. **Listado**: columnas Day, Child, Educator (solo coordinadora y admin) y Entries; cada nombre ordena y filtra (Day por fechas, Child y Educator por texto), con buscador. 25 filas por página. El servidor trae 600 filas por tanto (los más recientes) y, si hay más antiguas, aparece **Load older days**; los filtros trabajan sobre lo cargado. El límite anterior de 150 lo puse yo sin consultarlo: era arbitrario y lo he quitado.
7. **Un niño, un día, una educadora**: la base de datos no deja marcar al mismo niño el mismo día con dos educadoras. El mensaje dice solo que ya está con otra educadora hoy. Un niño con filas hoy no se puede desmarcar (hay que borrarlas antes).
8. **Padres**: `/dashboard/parent/daily-routine`, botón suelto bajo el Dashboard. Solo lectura, solo sus hijos, un bloque por hijo con el nombre de la educadora que estuvo con él ese día; flechas para cambiar de día (no pasan de hoy). El botón Daily Routine de la tarjeta de cada hijo en My Family abre la misma página con `?child=` (solo ese hijo). Entrada vieja `/dashboard/parent/m/daily-routine`: ya no existe (dirección nueva a propósito).
9. **Secciones del servicio**: se guardan en `fdc_service.settings.dailyRoutineSections` (sin SQL). Si no hay nada guardado, se usan las 7. Se exige marcar al menos una. Desmarcar una sección no borra lo ya anotado: deja de verse (educadora, historial y padres) y reaparece si se vuelve a marcar. Solo el FDC admin ve la pestaña.
10. **Textos en inglés** en la app (los subtítulos de la imagen 1, en español, están en inglés en la pantalla).
11. **Quién ve qué**: la educadora lo suyo; los padres solo sus hijos; el Master nada de lo que rellenan los servicios. Las tablas no tienen políticas: solo el servidor lee y escribe, comprobando quién es la persona.
12. **Paleta**: la misma "Natural & Warm" del Weekly Menu (`components/weekly-menu/palette.ts`), sin color nuevo.
13. **Definición por servicio** (09/11/2026, hilo de formularios; ver `base-complex-forms.md`): las secciones, sus nombres, las opciones que ofrecen y si el comentario es obligatorio salen ahora de una **definición** (Master Data / Service Data > Complex forms > Daily Routine), con copia por servicio. Las pantallas leen `SectionDefsProvider` / `useSectionDefs` (`components/daily-routine/section-defs.tsx`); las funciones de `lib/daily-routine/model.ts` (`sectionDef`, `checkEntryInput`, `entrySummary`, `entryTimeText`) aceptan las secciones como parámetro opcional (sin él, el código). `loadActiveSections` cruza la pestaña de Organisation settings con la definición; `loadSectionDefs` da los nombres y reglas. Sin la tabla `complex_form_definitions`, todo sigue como antes.

## Cómo está hecho
- **Modelo** (puro): `lib/daily-routine/model.ts`. **Servidor**: `lib/daily-routine/server.ts`. **Acciones**: `app/dashboard/daily-routine-actions.ts` (siempre la educadora de la sesión y el día lo da el servidor, nunca el navegador).
- **Pantallas**: `components/daily-routine/` (`daily-routine-screen.tsx` educadora, `today-board.tsx`, `history-list.tsx`, `entry-fields.tsx`, `entry-editor.tsx`, `child-day-view.tsx` que usan la ventana de History y la página de padres, `icons.tsx`, `day-nav.tsx`). Rama en `components/module-route.tsx` (solo educadora; el resto de roles sigue con la página vacía). Padres: `app/dashboard/parent/daily-routine/page.tsx`.
- **Menú de padres**: `PARENT_ROOT_ENTRIES` (`lib/menus/parent-menu.ts`); `daily-routine` ya no está en My Workspace ni en `PARENT_SCREENS`.
- **Ajustes**: pestaña Daily Routine en `components/org-settings-form.tsx` (con el mismo botón Save), `app/dashboard/admin/org-settings/actions.ts`.
- **SQL**: `migration_daily_routine.sql`: `daily_routine_attendance` y `daily_routine_entries`. Irene lo ejecuta en Supabase.

## Pendiente
- **(Aplicado el 09/11/2026 con las respuestas de Irene, ver Decidido; lo que sigue es la propuesta original.)** **Rediseño del Daily Report.** Padres: una línea vertical del día con la hora a la izquierda y, en cada burbuja, una etiqueta de categoría y lo que pasó (hora, tipo, cantidad, comentario), de la más reciente a la más antigua o al revés (a elegir); fichas para filtrar por tipo (All, Nappies, Meals, Drinks, Sleep...); flechas y calendario como ahora; el listado de días se queda debajo. Educadora: tarjetas plegables por categoría (como ahora, ya hay plegado); dentro de cada tarjeta, fichas con los niños presentes (se pueden marcar VARIOS: una sola pulsación crea una fila por niño, sirve para "todos comieron lo mismo" o un cambio de nappy a varios) en vez de una fila por niño repetida en cada categoría; opciones en botones grandes; comentario; un botón grande "Add now" (con la hora actual, decidido) que dice a cuántos niños; debajo "Today's history" como filas con la hora, el niño, el dato y "Edit" (no óvalos); botón "What parents see" arriba, junto a "Children present", que abre la vista de los padres de hoy. Meals con una tercera pieza opcional "Food offered" (texto, que podría venir ya escrito del Weekly Menu publicado de esa comida). Paleta: se mantiene "Natural & Warm" que Irene eligió (la propuesta pegada de cambiarla por verde bosque, salvia, crema y cálidos no se aplica sin que lo pida). Preguntas abiertas: (1) ¿"por tipo" es dentro del día (fichas) o a través de los días (todos los nappies de la semana)? (2) ¿la entrada por tarjeta con niños marcables (recomendado) o primero elegir niño y ver todas sus categorías? (3) ¿Food offered, sí o no? (4) ¿línea de tiempo con lo último arriba o lo primero arriba?
- **Aviso de coordinación**: otro hilo (formularios complejos, `base-complex-forms.md`, punto 13) ha cambiado hoy los mismos ficheros de `components/daily-routine/` (definición de secciones por servicio). El rediseño toca `today-board.tsx`, `entry-fields.tsx`, `child-day-view.tsx` y `daily-routine-view.tsx`: conviene empezarlo cuando ese hilo no esté editando, o fusionarlo con cuidado.
- **Asistente** (Irene, 09/11/2026, **Decidido**: "la asistente tiene los menús iguales, tanto Weekly Menu como Medication como Daily Routine, si tiene autorización para esas familias. Qué familias tiene está pendiente de construir (en Staff Arrangements), pero las pantallas las tendrá"). Hecho: la asistente abre la pantalla de Daily Routine y, mientras no haya familias asignadas, dice que no tiene ninguna. Falta, cuando exista Staff Arrangements: cargar SUS familias y enseñarle el mismo tablero que a la educadora. Opción de Claude para ese día (sin aplicar): las filas y las marcas del día quedan a nombre de la educadora dueña de la familia, con una columna nueva `entered_by` (la asistente) para saber quién las anotó; los padres verían a la educadora (o a la asistente, si Irene lo prefiere). Weekly Menu y Medication de la asistente son de sus propios hilos; aquí solo Daily Routine.
- Irene ejecuta `migration_daily_routine_preferences.sql` (el Setup de la educadora). Hasta entonces el Setup no guarda (avisa de que falta el SQL) y el tablero muestra todas las secciones.
- Ver en pantalla la nueva distribución de la educadora (hoy arriba, lista debajo) y el listado de la coordinadora. Si la lista se hace larga, valorar filtros (por niño o por fecha) o paginación; hoy muestra los últimos 150 días-niño.
- Irene ejecuta `migration_daily_routine.sql`. Hasta entonces la pantalla avisa de que falta el SQL.
- **Probar en pantalla** con educadora, padre y FDC admin (no probado todavía). Falta ver los iconos dibujados a medida (Soiled, Diarrhoea, Bottle) y los de cantidad.
- Confirmar los puntos de "Opción de Claude" (sobre todo 3, 5 y 6).
- Ficha del niño (botón Daily Routine de la tira del niño en el personal): sigue "not built yet". Coordinadora, asistente y admin: página vacía.
- Una educadora única que se gestiona sola (`isSoleEducator`) no puede elegir las secciones (la pestaña es del FDC admin).
- No pedido: alertas (Irene dijo que no), imprimir o exportar, adjuntos.
- Si el motor de formularios deja de empezar por Daily Routine, ver en `base-formularios.md` qué formulario será el primero. Aviso: no crear un tipo `daily_routine` en el Master, chocaría con la dirección de esta pantalla.

## Campos extra por niño y día (10/11/2026, hilo de formularios; ver `base-complex-forms.md`)
La definición de Daily Routine puede llevar **campos extra** (la cabecera común de los complex forms). Son **un conjunto de respuestas por niño y día** (tabla `daily_routine_days`, `extra` jsonb), no por sección. La educadora los rellena en la tarjeta **Day details** del tablero de hoy (un bloque por niño presente, con su Save; un campo obligatorio vacío no deja guardar). Padres, coordinadora y admin los leen en la ventana del día; la educadora solo los edita hoy. **Opción de Claude (provisional)**: por niño y día y no por sección; falta SQL y probar.

## Pantalla de la educadora: rediseño de usabilidad (03/12/2026, menú básico de Koolanga)

**Estado: Opción** (boceto de Claude, pendiente de que Irene lo apruebe). Boceto: `docs/mockups/koolanga-educator-daily-routine.html` (http://localhost:4317/koolanga-educator-daily-routine.html, arrancando "mockups"; `#nappy`, `#sleep`, etc. abren esa categoría y `#parents` la vista de los padres).
- **La asistencia viene del inicio** ("Who's here today", boceto 3 de `base-menu-basico.md`): aquí solo se ve la lista "Here today" con el enlace "Change on Home".
- **Today | Past days** en vez de Active | Archived (mismo comportamiento decidido el 29/11/2026; solo cambia el nombre, más claro para la educadora). Irene decide.
- **Una fila de 7 categorías con su color y contador, y un solo panel abierto**, en vez de 7 tarjetas plegables una debajo de otra. **Cambia lo decidido el 09/11/2026** (plegar y desplegar). Motivo: menos scroll y siempre se ve qué categoría se está anotando. Setup sigue igual.
- **Meals: una fila por niño con su cantidad** (None, Little, Normal, Lots) y un solo botón **"Save lunch for N children"**. **Cambia** la forma actual (una cantidad para todos los niños marcados). Motivo: en la comida cada niño come distinto y hoy hay que repetir la entrada. La comida la propone la hora, el menú de hoy se lee del Weekly Menu con **Change menu** (decidido) y junto a cada niño sale su alergia o necesidad (Leo: peanuts; Mia: insulin 12:00).
- **Sleep: un botón por niño** (Fell asleep / Woke up) y "Asleep since 12:30 · 1 h 05".
- **Nappy, Drinks, Care, Health, Notes**: como lo decidido (niños marcables con All / None, botones grandes, comentario y **Add now for N children**).
- Debajo del panel, **lo anotado hoy de esa categoría**, con su color de fondo y **Edit**.
- **Columna "Here today"** a la derecha: por niño, si duerme, el último nappy y la última comida, y **"Their day"** (lo que ven los padres de ese niño). Sin colores de aviso (decidido: sin alertas).
- **Past days**: la lista de días anteriores (Day, Child, Entries, Last entry, Open).

## Comprobaciones durante el sueño (04/12/2026)

**Estado: Decidido el sitio** (Irene, 04/12/2026: "las comprobaciones de sueño estarán en el daily routine, no quiero otro menú").
- Van dentro de la sección Sleep & Rest de Daily Routine, sin menú nuevo.
- Por decidir: cada cuánto se comprueba (muchos servicios piden cada 10–15 minutos), qué se apunta en cada comprobación (por ejemplo, posición y respiración) y si avisa cuando toca.

## NQSphere (10/12/2026)

Hilo "Care – Daily Routine". **Estado: Decidido** (Irene, 10/12/2026, después de ver el boceto: "doy por bueno todo. haz la app"). Valen las opciones 1 a 6 tal como están escritas abajo, con las respuestas propuestas a las preguntas: pantalla por día sin pestañas, panel único y sin Setup personal, diseño en Master Data > Forms (con secciones propias del servicio), "Who's here" ya marcado con el "Cared for by", comprobaciones del sueño cada 10 minutos de base con "Check due" en naranja, y marca "Edited" para los padres. Lo de arriba cuenta cómo se hizo en `riskcare`: aquí se dice qué se queda, qué cambia y por qué.

**Añadido después del boceto (Claude, 10/12/2026, Irene lo dio por bueno con todo lo demás):** en un día pasado, "Here that day" también tiene **Change**, con la misma ventana, para marcar a un niño que vino y no se marcó. Sin eso no se le pueden añadir filas olvidadas.

**Boceto**: `docs/mockups/nqsphere-care-daily-routine.html` (http://localhost:4317/nqsphere-care-daily-routine.html, arrancando "mockups"). Partes:
- Educadora: `#educator` (hoy), `#here` (quién está hoy), `#meals`, `#sleep`, `#check` (comprobación del sueño), `#theirday` (lo que ven los padres), `#calendar`, `#past` (un día pasado), `#edit` (corregir una fila).
- Coordinadora: `#coordinator` (lista de días y niños), `#coordinator-day` (un día).
- Padre: `#parent`.
- Diseño por servicio: `#design` (Master Data > Forms > Daily Routine) y `#design-sleep` (las comprobaciones del sueño).

### Opción 1. Una sola pantalla por día, sin pestañas
- **La pantalla es siempre un día**: arriba la fecha con flechas y calendario (el de los padres, que marca los días con filas). Se abre en hoy. Ir a un día pasado enseña **el mismo tablero** de ese día: se añade lo olvidado con su hora ("Add entry" con el campo Time) y se corrige con Edit. Sustituye a Today / Past days y a Active / Archived.
- **Pros**: una sola pantalla y un solo sitio para corregir; nada de lista para la educadora; lo mismo para educadora, coordinadora y padre (cambia lo que pueden hacer, no la pantalla).
- **Contras**: para buscar "el día de Leo de hace tres semanas" hay que usar el calendario. Para eso queda la lista de días del niño (botón Daily Routine de su ficha) y la de la coordinadora.
- Alternativas descartadas: hoy arriba y la lista debajo (Irene no lo quiso el 29/11/2026) y Active / Archived (son dos pestañas con otro nombre).

### Opción 2. El tablero de la educadora
- **Una fila de secciones con su color y su contador, y un solo panel abierto** (la propuesta del 03/12/2026, que Irene aún no había aprobado). Debajo, lo anotado ese día en esa sección, con Edit. A la derecha, "Here today": por niño, si duerme, el último nappy, la última comida y **Their day**, que abre lo que ven los padres.
- **Cuatro formas de añadir**, y cada sección usa una:
  - **Tick the children, one tap**: se marcan los niños y un toque crea una fila por niño. Es lo decidido (Nappy, Drinks, Care, Health, Notes y las secciones nuevas).
  - **One row per child**: cada niño tiene su respuesta. Meals: cuánto comió cada uno y un solo "Save afternoon tea for N children".
  - **Start and end, with checks**: Sleep (ver opción 4).
  - **Once a day per child**: los "Day details" de `riskcare` (campos extra por niño y día), sin reloj.
- **Meals**: se queda lo decidido el 28/11/2026 (las comidas y "Food offered" salen del Weekly Menu, Change menu, no se guarda sin menú). Una mejora pequeña: la comida que se propone es **la siguiente que aún no se ha guardado hoy**, no la de la hora. Por ejemplo, a las 13:35 con la comida ya guardada propone Afternoon Tea. Junto a cada niño sale su alergia o necesidad (de Medical Conditions).
- **Hora**: el reloj escribe la hora actual (decidido). En un día pasado, la hora se escribe a mano.
- **El Setup de la educadora** (ocultar secciones solo para ella, 09/11/2026): con un solo panel abierto ya no hace falta. **Propongo quitarlo** (una tabla y una ventana menos). Si lo echa de menos, se vuelve a poner.

### Opción 3. Quién está hoy
- La lista "Who's here today" **viene ya marcada** con los niños que la educadora cuida ese día de la semana (el "Cared for by" de la ficha del niño, `base-ninos-padres.md` punto 3). La educadora solo desmarca a quien no vino o marca a alguien extra. Es la misma lista del inicio (Home).
- **Pros**: la mayoría de los días son cero toques.
- **Contras**: depende de que "Cared for by" esté bien rellenado.
- Siguen las reglas de `riskcare`: un niño, un día, una educadora, y no se desmarca a un niño que ya tiene filas.

### Opción 4. Comprobaciones durante el sueño (dentro de Sleep, decidido el 04/12/2026)
- Cada niño dormido tiene **Check** y **Woke up**. Arriba, **Check all asleep (N)** abre una ventana con todos los dormidos. Las respuestas vienen marcadas como "todo bien" y la educadora solo cambia lo que no lo está. Un toque guarda la comprobación de todos con la hora.
- **Cada cuánto** (10 minutos en el boceto) y **qué se pregunta** (Position, Breathing, Skin colour normal en el boceto) lo pone el diseño del servicio, con una base de Irene.
- Junto a cada niño: "Last check 13:20 · next 13:30". **Pendiente**: si la hora pasa, ¿se marca "Check due" en naranja (como en el boceto) o no? Irene dijo "sin alertas" para los niños sin anotaciones, pero esto es de seguridad, así que es otra cosa. Lo decide Irene.
- Los padres ven el sueño con cuántas comprobaciones tuvo ("checked every 10 minutes"), no cada una.

### Opción 5. Lo que el servicio cambia sale del motor de formularios (en vez de la pestaña de Organisation Settings)
- Un tipo nuevo `daily_routine` en el motor (`lib/forms/kinds.ts`), con su base de Irene y su copia por servicio (Duplicate for a service → Assigned → Publish), y se edita en Master Data > Forms. **Cada sección del diseño es una sección del tablero y sus preguntas son lo que se pregunta en cada fila.** La hora no es una pregunta: siempre la pone el reloj.
- El servicio puede: **renombrar** secciones y respuestas, **apagar** una sección (no se borra nada, deja de verse), **ordenarlas**, cambiar **icono y color**, **añadir respuestas** (otra bebida), **añadir preguntas** (también con "Show only if": Health → Unwell → "What did you notice?") y **añadir secciones propias** (en el boceto, Koolanga añade "Sunscreen" con "Hat on").
- **Secciones del sistema (con candado)**: Meals (la comida sale del Weekly Menu; la cantidad, por niño) y Sleep (Fell asleep, Woke up, cada cuánto se comprueba). Se pueden renombrar y se les pueden añadir preguntas, pero no quitar ni cambiar su forma de añadir. Es la misma regla que las "preguntas del sistema" del motor.
- **Dónde se guardan las filas**: en la tabla propia de Daily Routine (una fila por niño, sección y hora, con `answers` por clave), no en una tabla general. Es lo que el motor ya hace con cada maestro.
- **Pros**: un solo sitio para diseñar todos los formularios, con el mismo ciclo y el mismo borrador / Publish. El servicio puede ajustar las secciones a su forma de trabajar sin pedir nada (Sunscreen es habitual en Australia). Se acaba la pestaña de Organisation Settings y la definición aparte de "Complex forms" que tenía `riskcare` (punto 13).
- **Contras**: el motor necesita cuatro piezas nuevas, pequeñas: (a) **icono en cada respuesta** y **icono y color en cada sección**, elegidos de una lista fija; (b) **la forma de añadir** de cada sección (las cuatro de la opción 2); (c) un **grupo "cada comprobación"** dentro de Sleep (las preguntas de un check); (d) que una pregunta de Meals lea las comidas del Weekly Menu. La pantalla del tablero es propia (como Animals): el motor da el diseño y la comprobación en el servidor, no la pantalla.
- **Aviso: esto cambia lo decidido el 09/11/2026** ("Daily Routine no usa el motor de formularios"). Aquel motor era el viejo (`lib/record-forms`) y la decisión era sobre la pantalla, que sigue siendo propia. Aquí solo el diseño sale del motor nuevo. Irene decide.

### Opción 6. Corregir y lo que ven los padres
- Educadora, coordinadora y admin corrigen con la misma ventana (Edit) desde el día que sea (decidido el 29/11/2026). **Nuevo**: una fila cambiada después de que los padres pudieran leerla sale marcada **"Edited"** en la línea de tiempo de los padres, y la ventana dice quién la cambió, cuándo y qué ponía. Resuelve el inconveniente del punto 6 de `riskcare` (los padres veían un dato distinto sin saber por qué).
- Padres: la línea de tiempo del día con fichas por tipo, lo último arriba, flechas y calendario y, al lado, la lista de días (todo decidido). Si tiene dos hijos, elige el hijo arriba.
- Coordinadora: la lista común (`components/list/data-list.tsx`) con Day, Child, Educator, Entries y Last entry. Una fila abre **el mismo tablero** de ese día y esa educadora, con un selector de educadora. Lo que cambia ella queda en el registro de auditoría (decidido el 29/11/2026).
- Ficha del niño: su línea de `lib/children/buttons.ts` (`daily-routine`) lleva `href` a la misma pantalla filtrada por el niño. Sin `count` ni `alert` (sin alertas, decidido).

### Pendiente
- ~~Irene: ver el boceto y decidir las opciones 1 a 6.~~ Hecho: todo Decidido el 10/12/2026.
- ~~Comprobaciones del sueño~~: Decidido (aviso "Check due" en naranja, cada 10 minutos de base, Position, Breathing, Skin colour normal).
- ~~Lo que hace falta en el motor (opción 5, a–d)~~: hecho en este hilo (ver "Construido"). El grupo "cada comprobación" es una sección con candado (`sleep_check`), no un grupo que se repite.
- Asistente: la misma pantalla con las familias que tenga asignadas (decidido el 09/11/2026, falta Staff Arrangements).
- SQL: dado en el chat el 10/12/2026 (ver "Construido"). Irene lo ejecuta en Supabase.

### Preguntas para Irene
1. ¿Una pantalla por día con flechas y calendario, sin pestañas ni lista para la educadora?
2. ¿La fila de secciones con un solo panel abierto (en vez de tarjetas plegables una debajo de otra)? Si dices que sí, ¿quitamos el Setup personal de la educadora?
3. ¿El diseño de Daily Routine en Master Data > Forms (con secciones propias del servicio, como Sunscreen) en vez de una pestaña de Organisation Settings?
4. ¿"Who's here today" ya marcado con el "Cared for by" del niño?
5. Comprobaciones del sueño: ¿aviso cuando toca?, ¿cada cuánto de base y con qué preguntas?
6. ¿Marca "Edited" para los padres cuando se corrige una fila?

### Construido (10/12/2026)
Estado: hecho en el código; SQL y grants ejecutados por Irene (13/12/2026); probado en parte (ver abajo). Sin commit.

**Base de datos** (SQL en el chat, se puede ejecutar más de una vez):
- `daily_routine_days`: una fila por niño y día (`unique(child_id, day)`). Es la asistencia (Who's here) y guarda quién lo tuvo (`educator_id`), las respuestas de las secciones "once a day" (`details`, por clave de sección) y, para las listas, `entries`, `last_at` y `last_section` (los pone un trigger).
- `daily_routine_entries`: una fila por niño, sección y hora (`at_time`; Sleep también `end_time`), con `answers`, `checks` (comprobaciones del sueño: hora, respuestas, quién) y `edits` (qué ponía antes, quién y cuándo: es la marca "Edited"). No se borra: `deleted_at`/`deleted_by`.
- Triggers: el servicio sale del niño; la educadora de la fila es la del día; no hay días futuros (zona del servicio); el niño, el día y la sección de una fila no cambian.
- RLS: ve quien ve al niño (`can_see_child`); el padre no ve lo borrado. Escribe `can_edit_team_member` de la educadora del día (ella, su coordinadora, quien gestiona el equipo) con acceso `edit`/`view` al niño. Un día solo se desmarca si no tiene ninguna fila (tampoco borrada).
- `role_authorizations`: CARE.DAILY_ROUTINE para SERVICE_ADMIN, COORDINATOR, EDUCATOR y PARENT.
- **Permisos (grant)**: el primer SQL no los llevaba y la app daba "permission denied for table daily_routine_days". Se dio el 13/12/2026 en el chat: `authenticated` lee y escribe (las entradas sin delete) y `service_role` todo.

**Motor de formularios** (piezas pequeñas, solo para tipos con `board`; Weekly Menu y el resto no cambian, comprobado):
- `lib/forms/types.ts`: `FieldOption.icon` y `SectionDef.look` (`SectionLook`: icono, color, forma de añadir, nombre corto, `every`, `off`).
- `lib/forms/kinds.ts`: `FormKind.board` (`BoardRules`) y el tipo `daily_routine` con su base: Meals & Food, Nappy Changes, Drinks & Hydration, Sleep & Rest, Sleep check, Personal Care, Health & Wellbeing (con "What did you notice?" si Unwell), Daily Notes y Day details (Dropped off by, Collected by).
- `lib/forms/content.ts`: comprueba icono, color y forma; Meals, Sleep y Sleep check no se quitan ni cambian de forma; checks de 5 a 60 minutos; "One row per child" necesita una pregunta "One choice".
- `components/forms/form-designer.tsx`: en cada sección, icono y color, "Not used", candado, y un botón (paleta) que abre nombre corto, forma de añadir, icono, color, cada cuánto y "Used by this service". Cada respuesta puede llevar icono.
- Las listas fijas (iconos, colores, formas, secciones con candado) están en `lib/daily-routine/look.ts`.

**Pantalla** `/care/daily-routine` (una para todos los roles):
- Educadora (rol EDUCATOR): su tablero del día. Flechas, calendario con punto en los días escritos del mes, "Back to today". Who's here (ventana con los niños de Cared for by; marcados los de ese día de la semana). Fila de secciones con un solo panel: **tick** (marcar niños, un toque, una fila por niño), **child** (Meals: comida propuesta del Weekly Menu, lo publicado para esa comida, una respuesta por niño con "All"), **sleep** (Fell asleep) y **day** (Day details por niño). "Asleep now" con Check, Check all asleep, Woke up y "Check due" naranja. Lista del día (lo último arriba, con su color) y "Here today"; un niño abre "Their day" con sus filas y Day details. El lápiz de cada fila abre Change the entry (hora, Woke up, comida, respuestas, Delete).
- Días pasados: lo mismo, con la hora a elegir (no la pone el reloj).
- Coordinadora y Service Admin: lista común (Day, Child, Educator, Entries, Last entry), últimos 30 días; cada fila abre el mismo tablero (`?educator=&day=`). Si no puede editar a esa educadora, el tablero es de solo lectura.
- Padre (todos sus roles son PARENT): la línea de tiempo del día con fichas por sección, Day details, selector de hijo si tiene más de uno, flechas y calendario, y "Other days". Ve "Edited", no lo que ponía antes.
- Botón "Daily Routine" de la ficha del niño: `/care/daily-routine?child=<id>` (`lib/children/buttons.ts`).

**Ficheros**: `lib/daily-routine/look.ts`, `model.ts` (puro), `read.ts`, `actions.ts`; `components/daily-routine/icons.tsx`, `parts.tsx`, `board.tsx`, `timeline.tsx`; `app/(app)/care/daily-routine/page.tsx`.

- **Nombre de la educadora para el padre** (13/12/2026): el padre no puede leer los usuarios; la función `daily_routine_educator(child, day)` da solo el nombre de quien tuvo a su hijo ese día. SQL dado en el chat y ejecutado por Irene (13/12/2026).

**Probado**: `npm run typecheck` y lint de los ficheros tocados, sin errores. Un script con la lógica pura: la base pasa la validación sin cambios; quitar Sleep, cambiar la forma de Meals y "cada 2 minutos" dan error; Weekly Menu sigue igual; textos de las filas, duración del sueño, "Check due" y comida propuesta. En el navegador (sesión de una educadora) la página responde con "Daily Routine is not set up yet: the database update is missing.", lo esperado sin el SQL.
**Probado con datos** (13/12/2026, cuenta de educadora, con permiso de Irene; día de prueba: miércoles 9 de diciembre): Who's here, una comida (lee lo publicado en el Weekly Menu), un pañal, un sueño con comprobación y despertar, corregir una fila (sale "Edited"), borrar otra, la ventana "Their day" y el punto del calendario. La cuenta de padre ve las filas, "Edited", el filtro por sección y "Other days", y no ve lo borrado. Con la función ejecutada (13/12/2026) ve también el nombre de la educadora.
**No probado**: el diseñador en Master Data > Forms, la vista de la coordinadora, guardar Day details, los paneles de Drinks, Care, Health y Notes, el aviso "Check due" (solo sale en el día de hoy) y el móvil.

**Pendiente** (de este apartado; lo que se completó después está en el siguiente):
- Irene: probar el resto.
- Asistente y relief: escriben cuando exista Staff Arrangements (la RLS ya los deja ver, no escribir).
- Un niño marcado por una educadora no sale en el tablero de otra ese día (un niño, un día, una educadora). Desde el 16/12/2026 el aviso dice quién está ya con otra educadora.

### Completado (16/12/2026)
Irene (16/12/2026, hilo principal): «dejame todo programado y luego probare. quiero la seccion care terminada totalmente». Se comparó el boceto y este documento con el código y se programó lo que faltaba. **Sin SQL nuevo.** Sin commit.

**Lo que faltaba y ya está** (todo ello ya Decidido arriba):
- **Change menu** en Meals: ventana con las comidas de hoy; publica solo hoy en el Weekly Menu. Sin menú de esa comida no se guarda (también lo comprueba el servidor), y al publicar desde ese aviso la fila se guarda sola.
- **Food offered** en las filas de Meals (tablero, «Their day» y padres), leído del menú publicado.
- **Comprobación del sueño niño a niño** (antes una sola respuesta para todos), con las respuestas de cada comprobación visibles al abrir la fila. «Asleep since … · 1 h 05».
- **Alergias / condiciones** junto a cada niño en Meals y en «Here today» (de los planes de Medical Conditions).
- **Meals**: comentario por niño.
- **Tablero**: contador en cada sección; la lista de abajo es la de la sección abierta; «Here today» con el último pañal y la última comida; un tablero abierto de otro día se recarga solo; aviso de «día pasado».
- **Día pasado**: un sueño se escribe entero (hora de dormirse y de despertarse).
- **Day details**: todos los niños presentes, cada uno con su Save.
- **Calendario**: los puntos salen en cualquier mes, no solo en el del día abierto.
- **Coordinadora**: selector de educadora en el tablero.
- **Padres**: «Past days» con la lista común (Day, Child, Entries), de todos sus hijos.
- **Diseño**: «Preview» enseña los botones del tablero y lo que se pregunta (también cuando el servicio solo mira el diseño).

**Opciones de Claude (16/12/2026), estado: Opción, para que Irene las revise al probar**:
1. «Their day» es exactamente lo que ven los padres (solo lectura). Los Day details se rellenan con su botón de sección; las filas se corrigen en la lista del tablero.
2. Al guardar, el panel de la sección se queda abierto y vacío.
3. «Change menu» solo lo tiene la educadora, en su tablero de hoy. Si la semana no se había publicado, los padres ven la semana con solo el día de hoy.
4. Sin menú de esa comida no la puede guardar nadie hoy (tampoco la coordinadora). En días pasados no se exige. Consecuencia: un servicio que no use Weekly Menu no podría anotar comidas en el día.
5. Junto al niño salen los nombres de sus planes de Medical Conditions no archivados (también los que aún no están firmados), con la guía rápida al pasar el ratón.
6. El botón «Daily Routine» de un niño (personal) abre la lista de todos sus días.
7. La coordinadora o admin que además es educadora ve su tablero y un enlace «Days of my team».
8. «Past days» del padre va debajo del día, no al lado como en el boceto.
9. Sin avisos en To do ni Calendar (decidido «sin alertas»); el único aviso es «Check due» en el tablero.
10. Los cambios de la coordinadora quedan en la propia fila (quién y qué ponía): NQSphere todavía no tiene registro de auditoría (lo decidido el 29/11/2026 pedía uno).

**No hecho**:
- Asistente: falta Staff Arrangements (decidido el 09/11/2026) y sus permisos.
- «Who's here» en Home: es la pantalla de inicio, no este menú.

**Probado (16/12/2026)**: `npm run typecheck` y lint de los ficheros tocados, sin errores. En el navegador, con una cuenta que ve a todo el equipo y sin guardar nada: el listado, el tablero de un día pasado (Meals, Sleep, «Their day», calendario y cambio de mes), la lista de días de un niño, la vista previa del diseño y el móvil.
**No probado**: nada que escriba datos (guardar filas, comprobaciones, Change menu, comentario por niño, Day details), la pantalla de la educadora en el día de hoy, la del padre, las etiquetas de alergia (el niño de prueba no se ha visto con plan), el selector de educadora (solo hay una con días) y el diseñador de una copia propia.


### Sin «Day details» (22/12/2026)
**Estado: Decidido** (Irene, 22/12/2026, con una captura del tablero: «quita la opcion de day details de aqui»). Se quita la sección «Day details» (Dropped off by, Collected by) del diseño estándar: desaparece del tablero, de «Their day», de los padres, de la vista previa y de la guía. Lo ya guardado en ella no se borra, pero deja de verse. La forma «Once a day per child» sigue disponible para una sección propia de un servicio. Una base o copia guardada en Platform > Forms que tenga la sección la conserva hasta quitarla allí.
