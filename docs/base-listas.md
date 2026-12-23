# Listas: ordenar y filtrar desde la cabecera

Creado: 05/12/2026, a petición de Irene: "las listas tienen cabecera y está bien, pero no se aprovecha para filtrar u ordenar. Todas las listas de la plataforma deberían tener esa opción". Primero la propuesta; después se cambian las listas que ya hay y, a partir de ahí, todas las nuevas lo llevan.

Boceto: http://localhost:4317/nqsphere-lists.html (`#list`, `#filter`, `#active`, `#dates`).

## Propuesta (Decidido, 05/12/2026)

**Estado: Decidido** (Irene, 05/12/2026, tras ver la versión 2 del boceto: "me parece bien… empieza a construir").

1. **Una sola pieza para todas las listas.** Un componente común de lista: cada pantalla solo dice qué columnas tiene y de qué tipo es cada una. Ordenar, filtrar, los chips y el contador salen solos. Ninguna pantalla repite ese código.
2. **Ordenar.** Al pulsar el nombre de una columna, la lista se ordena de la A a la Z; si se vuelve a pulsar, de la Z a la A, y una tercera vez vuelve al orden normal de esa lista. La flecha indica qué columna manda.
3. **Filtrar: todas las columnas igual** (versión 2, 05/12/2026). Irene no quería que unas columnas filtraran y otras no: "quiero que todas las columnas se comporten igual". Ahora el embudo de cualquier columna abre la misma ventana, con tres partes:
   - **Ordenar:** "A → Z" y "Z → A". En las fechas pone "Oldest first" y "Newest first".
   - **Un cuadro para escribir parte de un valor.** Al escribir, se acorta la lista de valores y la tabla se filtra al momento ("contiene"). Así, con 100 nombres, escribir "ann" deja solo los que lo contienen.
   - **Los valores que hay en la lista**, cada uno con una casilla y con cuántas filas lo tienen. Si son muchos, la lista tiene barra de desplazamiento. Se pueden marcar varios. Si una fila tiene varios valores, como los roles, entra si tiene alguno de los marcados.
   - Las fechas salen agrupadas por mes ("December 2026"), para que la lista no tenga un valor por día. Ya no hay "Last 7 days" ni "entre dos fechas": se quitaron para que todas las columnas funcionen igual. Si se echan de menos, se añaden.
   - En la versión 1, el nombre no tenía filtro y las fechas tenían otro distinto. Irene la descartó.
4. **El buscador de arriba busca en todas las columnas**, también en lo que una columna enseña debajo de su valor, como el email debajo del nombre. Antes buscaba solo en el nombre y el email, y a Irene le parecía confuso. Se escribe en el aviso del cuadro: "Search in every column".
5. **Lo filtrado se ve.** Encima de la tabla aparece un chip por cada filtro y por la búsqueda ("Roles: Coordinator, Educator ×", "Name: contains "ann" ×") y un "Clear all". Abajo sigue el contador ("6 of 44 people"). Si no queda nada, sale "Nothing matches" con un enlace para quitar filtros y búsqueda.
6. **Se recuerda en la dirección de la página.** Si abres una persona y vuelves, la lista está como la dejaste. Además, el To do o un enlace pueden abrir una lista ya filtrada, por ejemplo The Team con solo las invitaciones pendientes.
7. **Dónde se filtra.** En el navegador, con las filas que ya se han cargado, así que es instantáneo. Sirve hasta unos pocos miles de filas. Las listas que crecerán mucho con los años (historiales, incidentes de varios años) llevarán la misma cabecera, pero filtrando en la base de datos. Se decide cuando lleguemos a ellas.

## Dónde se aplica (Decidido, 05/12/2026)

Irene: "me parece bien la excepción de las cuadrículas, pero todo lo que parezca una lista como la que estamos viendo en el mockup debe tener la opción".
- **Llevan la cabecera de ordenar y filtrar:** todo lo que sea una lista (una fila por cosa y columnas), también las tablas pequeñas dentro de una ficha, como los módulos de un servicio o los documentos de una persona.
- **Quedan fuera solo las cuadrículas de casillas**, como "Who works with whom" o la comprobación de documentos por persona, que tienen su propio buscador y sus filtros.
- Claude propuso dejar fuera también las tablas pequeñas, pero Irene no lo aceptó.
- **Otra cuadrícula fuera** (Decidido, Irene, 16/12/2026): la de **Care > SAFE care** (niños en columnas, documentos y Risk Assessments en filas, una celda de color por niño y fila). Irene la quiere cuadrícula para ver de un vistazo lo que no está hecho, y una educadora tiene unos 10 niños. Ver `base-safe-care.md`.

## Listas que ya existen y se cambiarían

- Platform → Users y Master Data → The Team. Las dos usan el mismo componente, así que se cambian a la vez. En Users, el desplegable de servicio pasa a ser el filtro de la columna Service.
- Platform → Services.
- Platform → Roles.
- Platform → Forms y Master Data → Forms.
- Approvals: las pestañas "Waiting for you" y "Decided".
- Documents: la lista de tipos de documento y la de documentos por revisar.
- Dentro de fichas: los módulos de un servicio (Platform → Services → servicio) y los documentos de una persona (My Documents y la ficha de The Team).

## Regla para lo nuevo

**Decidido (05/12/2026).** Está escrita en `CLAUDE.md` (Diseño y roles), para que todos los hilos la cumplan.

## Hecho (Claude, 05/12/2026)

- **El componente común** está en `components/list/data-list.tsx` (`DataList`). Cada pantalla le pasa sus columnas y, por cada fila, el valor de cada celda (por eso ordena y filtra) y lo que se enseña. Funciona igual desde una página de servidor o de cliente.
  - Las fechas se le pasan como YYYY-MM-DD, el día de la persona en su zona horaria. El filtro las agrupa por mes.
  - Una columna sin título es de botones: no ordena, no filtra y no se busca en ella.
  - Lo ordenado y filtrado va en la dirección de la página (`<id>.sort`, `<id>.q`, `<id>.t.<columna>` y `<id>.f.<columna>`), sin recargar la página.
  - Las columnas `usualOrderOnly`, como los botones de subir y bajar, solo se ven en el orden normal de la lista.
- **Listas cambiadas:**
  - Platform → Users y Master Data → The Team (`components/people/people-screen.tsx`). El desplegable de servicio de Users ya es el filtro de la columna Service.
  - Platform → Services y Platform → Roles.
  - Master Data → Forms y Platform → Forms. En Platform, ahora hay una fila por diseño (la base y cada copia), con la columna "Whose": "NQSphere base" o el nombre del servicio.
  - Approvals: las dos pestañas. "Type" pasa a ser una columna propia, para poder filtrar por menú. En "Decided" se añade la columna de fecha "Decided".
  - Dentro de las fichas: los módulos de un servicio; "Everyone in this service", que ahora es la misma lista que Users; las excepciones de una persona; y el historial de cambios (de una persona y de un rol).
- El enlace "← The Team" (o el de cualquier ficha) vuelve a la lista tal como se dejó, igual que la flecha atrás del navegador. Cada lista guarda su dirección en sessionStorage, y `components/app-shell/back-link.tsx` la lee.
- Typecheck y lint, sin errores.
- **Probado en pantalla como FDC admin (05/12/2026):**
  - The Team: ordenar, filtrar por rol, el cuadro de texto del filtro y el buscador escribiendo de verdad (no se pierden letras). Al entrar en una ficha y volver, con la flecha del navegador o con "← The Team", la lista sigue igual. Abrir una dirección ya filtrada también funciona, sin errores en la consola.
  - Approvals: el filtro de Sent agrupa por mes y "Newest first" ordena bien. La pestaña Decided funciona, aunque está vacía.
  - Master Data → Forms.
- **Probado en pantalla con el usuario de plataforma (05/12/2026):**
  - Users: la columna Service filtra (el desplegable de antes ya no está).
  - Services: ordenar y filtrar números.
  - Ficha de un servicio: las dos listas (Modules y personas) en la misma página, cada una con su filtro, sin mezclarse.
  - Roles: ordenar por Codes de mayor a menor.
  - Historial de cambios de un rol y de una persona.
  - Platform → Forms con la columna Whose.
  - Las excepciones de una persona.
- Una lista vacía ya no pone "0 …" debajo: el mensaje de dentro ya lo dice.
- **Export y Print** (05/12/2026, con Reports, ver `base-reports.md`): la lista común los enseña si la pantalla le pasa `output` (título, líneas de cabecera y nombre del fichero). Sacan lo que la lista enseña en ese momento. Cada celda puede decir con `text` cómo se lee en papel (por ejemplo, la fecha en el formato de la persona). Hoy solo los usan los informes. Una columna puede venir **oculta** (`exportOnly`, 05/12/2026): no se ve ni se imprime, pero Export la saca (Irene: "en el Excel pon todos"). Con `output.columns`, la lista enseña el botón **Columns** para que cada persona elija qué columnas se ven (y se imprimen) y en qué orden (flechas; el orden vale también para Export); se guarda en su usuario (`base-reports.md`).

- **Casilla por fila** (07/12/2026, hilo "People – Growth Plan", Irene: "me gusta la A"): la lista común admite `selection` para elegir filas (los padres a los que se pregunta en una ronda de Growth Plan). Cada fila lleva una casilla; la de la cabecera marca o desmarca **las filas que se ven** (después de filtros y búsqueda), con estado a medias si solo algunas; las filas `disabled` salen en gris y no se marcan; el contador de abajo añade "N ticked". La lista solo avisa: la pantalla guarda lo marcado. Las demás listas no cambian. Un uso: `components/growth/family-parents.tsx`.

## Pendiente

- **Documents**: la lista de tipos ("What we ask for" y Platform → Documents) y "To check" ya usan la lista común (hilo "Master Data – Documents", 05/12/2026). También los documentos de una persona (My Documents y la ficha de The Team). By person es una cuadrícula y se queda fuera.
- **"Service admin"** en la ficha de un servicio se queda como tarjeta: suele ser una persona con el botón de invitar.
- No probado: añadir o parar un módulo con la lista nueva (todos los módulos ya están contratados, así que no sale el selector), y el botón Remove de una excepción (no había ninguna).

## Mismo diseño en el mismo sitio, para todos los roles (Decidido, 22/12/2026)

Irene, 22/12/2026, sobre Care > Support Plans: "el listado de la coordinadora es limpio, el de la educadora es un lío… siempre tiene que permitir archivar y siempre tiene que usar el mismo diseño en el mismo lugar".

- El personal (coordinadora, educadora, assistant, relief) ve **la misma lista común**, no tarjetas propias por rol.
- **Buscador** arriba a la izquierda; **Active / Archived** (y otros selectores) a su derecha, junto al botón de crear.
- Toda lista de cosas que se archivan tiene **Active / Archived**.
- Lo que la persona tiene que hacer sale encima de la lista, igual para todos.
- El padre sigue con tarjetas (decisión anterior del 22/12/2026).

Hecho en los planes del niño (`components/care-plans/plans-page.tsx`): Medical Conditions, Support Plans y Court Order. Parent Requirements ya lo tenía.

**Pendiente:** si la educadora puede archivar un plan (hoy solo coordinación y admin; en Parent Requirements también ella).

**Aclaración (Irene, 23/12/2026):** lo dijo porque la versión de la educadora "era un mess y no se entendia nada": lo que manda es que se entienda. **Excepción (Decidido, Irene, 23/12/2026):** en Risk Assessments la educadora va con **tarjetas**, ordenadas por color y con leyenda (`base-risk-assessments.md`).

- **Tarjetas (Decidido, Irene, 22/12/2026)**: en todas, se entra pulsando en cualquier parte de la tarjeta; no llevan enlace "Open the plan" ni botón en lo ya hecho. Hecho en las tarjetas de planes.
