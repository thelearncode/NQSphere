# Diseño: colores por portal

## Selector de vistas: uno solo en toda la app (22/12/2026)

**Estado: Decidido** (Irene, 22/12/2026: "no puede ser que cada vez uses uno"; "el de mi foto, alineado con cualquier otro botón que haya y el search field"; "Sí, anótala").

Para elegir entre vistas de una misma cosa (Active / Archived, Open / Resolved, Month / Week…) se usa **siempre** la pieza común, nunca botones hechos a mano:
- `Segmented` (`components/app-shell/segmented.tsx`) si la vista cambia en la misma pantalla.
- `SegmentedLinks` (`components/app-shell/segmented-links.tsx`) si cada vista es una dirección. Se ve igual.

Aspecto: caja blanca con borde, opciones pegadas, la elegida en negro y el número entre paréntesis ("Archived (0)").
Sitio: en la fila del buscador de la lista, a la derecha, junto a los demás botones (`actions` de `DataList`), con la misma altura (36px) que el buscador y los botones.

No entran los interruptores de sí/no ni los chips para rellenar un formulario o filtrar.

## Aspecto general: tres retoques comunes (21/12/2026)

**Estado: Decidido** (Irene, 21/12/2026: "Los tres", tras ver el boceto). Propuesta de Claude tras ver un programa de la competencia que Irene encontró más fresco y profesional. Boceto con casillas para activar cada retoque: `docs/mockups/nqsphere-look.html` (`#side`, `#admin`). **Programado el 21/12/2026, sin probar en pantalla** (ver "Cómo está hecho").

Qué hace que la competencia se vea más fresca: cabecera de página como tarjeta con degradado suave e icono, título más pesado en azul marino, botón principal en azul marino, tarjetas con sombra casi invisible y cabeceras de tabla agrupadas con tinte. Nuestro fondo cálido, menú blanco y píldoras de estado ya están al mismo nivel.

Los tres retoques propuestos (todos centrales, valen para todos los roles, sin tocar pantallas una a una):
1. **Cabecera de página** (`PageTitle`, `components/app-shell/page-parts.tsx`, unas 70 pantallas): tarjeta con degradado muy suave del color de acento (azul; violeta en modo Admin), título semibold en azul marino oscuro e icono opcional.
2. **Tarjetas** (`Panel`): una sombra muy suave.
3. **Botón principal en azul marino** (violeta oscuro en modo Admin) en vez de negro.

### Cómo está hecho (21/12/2026)
- **Botón**: basta cambiar `--primary` en `app/globals.css` (azul marino `211 67% 18%`; violeta oscuro `255 49% 24%` en `:root:has(.mode-admin)`). Lo usan el `Button` de shadcn y los `bg-primary` sueltos. Corrección a lo dicho antes: los botones principales no estaban con `bg-nq-ink` escrito a mano; esos ~30 `bg-nq-ink` son casi todos el estado "seleccionado" de pestañas, interruptores y chips, y **se dejan en negro a propósito** (son selección, no acción). Solo se cambió un enlace-botón del calendario (`calendar-screen.tsx`) a `bg-primary`.
- **Cabecera** (**sustituida el mismo día por la cabecera B del "Color por área", más abajo: sin degradado y sin la prop `icon`**): `PageTitle` (`components/app-shell/page-parts.tsx`) era la tarjeta suave, con título semibold en `text-nq-head` (variable `--nq-head-rgb`, también violeta oscuro en Admin) y prop opcional `icon` (un icono de lucide). Ninguna pantalla pasa icono todavía: sin él el título empieza en el borde izquierdo de la tarjeta. En móvil ya no reserva el hueco de la campana y la foto (ahí van en su propia fila).
- **Campana, Log y foto (Irene, 21/12/2026: "se centran en la cabecera o hay que buscar otro sistema"; después "Sí, dentro")**: flotan encima de la página (posición absoluta en `app/(app)/layout.tsx`, clase `nq-actions`). Un primer intento con una altura fija (59 px) se descuadraba con un enlace "‹ Back" encima o un subtítulo largo. Sistema final: **anclaje CSS** (`app/globals.css`, bloque `@supports (anchor-name…)`): la tarjeta (`nq-pagehead`) es el ancla y los iconos se pegan a ella, centrados en vertical y a 1,5 rem de su borde derecho, con cualquier altura y con lo que haya encima. La tarjeta deja sitio a la derecha (`md:pr-64`). Se probó con Chrome 156 en una página de prueba con el CSS real: centrados al píxel con tarjeta de 98 px (con enlace encima) y de 118 px.
  - Se descartó dibujar `HeaderActions` dentro de `PageTitle`: `page-parts.tsx` lo importan también componentes de cliente (`requirement-new.tsx`), y un componente de servidor con datos no puede ir en el cliente; habría que reestructurar ese y futuros usos. El anclaje da el mismo resultado sin tocar pantallas.
  - Navegadores que no soportan anclaje (Safari antes de la 26, Firefox antiguo): usan el sitio fijo de antes (`right-14`, `top-[59px]`, la tarjeta mide 96 px como mínimo con `md:min-h-[96px]`). Ahí, con un enlace encima, se descuadran como en la captura de Irene. Si hay que cuidar iPads antiguos, habrá que revisarlo.
  - Una sola tarjeta `PageTitle` por página (si hubiera dos, los iconos se pegan a la última). Las páginas con `<h1>` propio no cambian de sitio.
- **Tarjetas**: `Panel` lleva la sombra suave.
- **Fuera de este cambio**: unas 20 pantallas tienen su propio `<h1>` y no usan `PageTitle` (Calendar, Helpdesk, Noticeboard, Chats, Transport, fichas de niño/padre/persona, plan de cuidados, etc.): no tienen la cabecera nueva hasta que se pasen a `PageTitle`. Los `bg-white` escritos a mano (tarjetas que no son `Panel`) no tienen sombra.
- Probado: `npm run typecheck`, ESLint de los ficheros tocados y que Tailwind genera las clases nuevas. **No probado en pantalla** (la app pide sesión).

Si solo se hace uno: la cabecera.

No se copia: la onda decorativa, los colores pastel por cada QA ni el vídeo de la presentadora. Mantiene la regla de un solo acento (rojo y naranja solo para avisos).

Pendiente de decidir (no incluido en los tres): cabeceras de tabla agrupadas con tinte (`data-list`), que es un cambio mayor y toca el componente común de listas.

## Cabecera de página: retirada (22/12/2026)
**Estado: Decidido** (Irene, 22/12/2026: "la cabecera me está dando muchos dolores de cabeza. quítala", "déjala como estaba, y los botones siempre arriba a la derecha"). Se quitan la tarjeta de cabecera (degradado y cabecera B), el anclaje de la campana, Log y foto, y el título azul oscuro. `PageTitle` vuelve a ser el título con su subtítulo y los iconos van siempre arriba a la derecha. **Todo lo que más abajo habla de cabecera, `nq-pagehead`, anclaje, `data-current` o `nq-root` es historia y ya no está en el código.** Se mantienen: el botón principal azul marino, la sombra de `Panel`, y el color por área en el menú (menú A y nombres de bloque B).

## Color por área del menú (21/12/2026)

**Estado: cabecera B y menú A, Decidido (Irene, 21/12/2026) y programados el mismo día, sin probar en la app real (pide sesión). Tablas con grupos tintados y colores de Reports/Analytics: Opción/Pendiente.** Irene vio un programa de la competencia con color, preguntó por qué el nuestro no lo tiene y pidió un boceto. Boceto: `docs/mockups/nqsphere-colour.html` (eligiendo área con `#care`, `#safety`, etc.).

Origen del diseño sin color: lo propuso Claude el 03/12/2026 en `base-menu-basico.md` ("menú blanco, sin bloques de colores, un solo acento"), por limpieza y para que rojo y naranja signifiquen solo aviso. Se pasó de sobrio: el color de la competencia es funcional (QA1–QA7, grupos de columnas con tinte).

Qué enseña el boceto:
1. **Cabecera de página** con el color del área (se compara con la de hoy, toda azul): A tarjeta tintada, B tarjeta blanca con barra e icono de color (la más suave), C tarjeta tintada con icono sólido (la más marcada). Todas con el nombre del área en pequeño sobre el título.
2. **Menú**: A icono en cuadradito de color, B solo un punto de color. El área abierta y su página usan el color del área, no el azul. El azul queda para Home, Calendar y los botones.
3. **Tablas anchas con grupos de columnas tintados** (como Staff Compliance de la competencia). Los grupos tienen sus propios colores; las celdas conservan los de estado.

Colores propuestos (suaves; sin rojo, naranja ni verde, que son de estado y aviso): Child Learning violeta, Care verde azulado, Safety azul índigo, Knowledge Base azul cielo, Master Data gris azulado, Governance (con Quality y Reconciliation, el segundo bloque del menú) ciruela, People azul actual.

**Decidido (Irene, 21/12/2026: "b en los títulos")**: la cabecera de página es la **B** (tarjeta blanca con barra de color a la izquierda, icono tintado y el nombre del área en pequeño sobre el título). Sin programar todavía: antes Irene quiere estar segura de que funciona mejor con color (ver "Comprobaciones" abajo).
**Decidido (Irene, 21/12/2026: "menús la A")**: el menú es la **A** (cada área con su icono en un cuadradito de color; el área abierta y su página en el color del área). Irene había notado que con color "se parece mucho a riskcare" (allí eran 15 colores, uno por bloque; aquí son 6 con función: cabecera, menú y etiquetas del mismo color).

Comprobaciones hechas por Claude (21/12/2026, con una cuenta, no con personas):
- Contraste del texto de color sobre su tinte (mínimo 4,5:1): todas pasan salvo Knowledge Base (3,9:1), que se oscureció de `#1F7FA8` a `#16688F` (5,3:1) en el boceto.
- Simulación de daltonismo (deuteranopía): varios pares se confunden solo por color (Master Data/Governance, Child Learning/Safety, Child Learning/People). Por eso el color **nunca va solo**: siempre el nombre del área, y el icono en cabecera y menú.
- No se ha probado con personas. Propuesta de prueba barata: 3 o 4 educadoras/coordinadoras buscan 5 cosas en el boceto de hoy y en el de color; se compara cuánto tardan y si dudan.

### Cómo está hecho (21/12/2026)
- **Cómo sabe una página su área**: sin mirar la dirección (un componente de servidor no puede leerla, y `usePathname` en `PageTitle` podría romper el build en rutas dinámicas con `cacheComponents`, que no se puede comprobar porque no se ejecuta `next build`). En `components/app-shell/sidebar-nav.tsx` cada bloque del menú lleva `data-area` (su clave en `lib/menu/definition.ts`) y `data-current="true"` si la página abierta es una de sus entradas. `app/globals.css` tiene una regla por área: `.nq-root:has([data-current="true"][data-area="care"])` pone el color y el nombre en todo el marco (`.nq-root` es el div principal de `app/(app)/layout.tsx`). Sin área (Home, Calendar, Approvals, Reports, Analytics, barra de comunicación): azul de acento, que es el valor por defecto de `--nq-area-rgb`.
- **Colores y nombres** están solo en `globals.css` (variables `--nq-area-rgb`, `--nq-areabg-rgb`, `--nq-area-name`; en Tailwind `nq-area` y `nq-areabg`). Los iconos de cada área, en `lib/menu/areas.ts`. Quality y Reconciliation comparten el color de Governance, y Platform el de Master Data.
- **Cabecera B** (`PageTitle`): tarjeta blanca, barra de color a la izquierda, icono del área en cuadradito tintado y el nombre del área en pequeño sobre el título. Todos los iconos van en la página y el CSS enseña solo el del área. Se quitó la prop `icon` y el degradado de acento. Campana, Log y foto siguen anclados a la tarjeta.
- **Menú A** (`SidebarNav`): cada bloque es una fila con el icono del área en cuadradito de color (antes, un título pequeño gris); sus entradas van algo sangradas y la abierta se marca con el color del área, no con el azul. Home, Calendar, Approvals, Reports y Analytics siguen en azul.
- Probado: `npm run typecheck`, ESLint, que Tailwind genera las clases y una réplica estática del menú y de la tarjeta con el CSS real en Chrome: área Care, Governance, Quality (nombre propio, color de Governance) y página sin área (barra azul, sin icono ni nombre); un solo icono visible; campana y foto centradas (0 px de diferencia). **No probado**: en la app real con sesión, en móvil, en modo Admin, ni las 70 pantallas.

### Problema visto por Irene en la app (21/12/2026, con captura) y segundo boceto
Irene: "los bloques no se distinguen muy bien… el nombre del bloque (Care, Governance…) ¿debería tener más color o algo diferente? es confuso, parecen todos menús de un tipo". Es cierto: tal como se programó, el bloque y sus entradas tienen el mismo tamaño, peso y gris; solo cambia el cuadradito. Boceto: `docs/mockups/nqsphere-colour-2.html` (`#blocks`, `#tables`, `#reports`, `#admin`).
- **Menú, nombre del bloque** (`#blocks`): **Decidido como prueba (Irene, 21/12/2026: "vamos a probar la b para menús, pero no sé si me convencerá cuando la use")**: opción **B**, nombre en negrita y color del área + línea fina del mismo color a la izquierda de sus entradas. Programado el mismo día en `components/app-shell/sidebar-nav.tsx`, sin probar en la app real. Irene lo usará y dirá si la deja; alternativas del boceto: A solo el nombre en negrita y color, C banda tintada siempre bajo el nombre + la línea (la más colorida, pesada con todo cerrado).
- **Tablas con grupos** (`#tables`): **Decidido (Irene, 21/12/2026: "group bar la C")**: opción **C**, barra de grupo + línea fina entre grupos, sin tinte en las columnas. Los colores de grupo no son de área. **Sin programar**: `data-list` (`components/list/data-list.tsx`) tendría que aceptar un grupo por columna y hoy ninguna lista lo usa; se programa cuando la primera lista ancha lo necesite (sin grupos se ve igual que hoy). Opciones descartadas: A con tinte tenue en las columnas, B solo la barra.

Siguen en **Opción** (sin decidir):
- **Reports y Analytics** (`#reports`): **A (recomendada) azul de acento, como hoy**, y el color viene de los datos (etiqueta de área en cada informe y cada tarjeta de Readiness); B un gris grafito para ambos; C marrón arcilla propio (cerca del ámbar de "caduca pronto").
- **Child Learning frente a Admin** (`#admin`): **A (recomendada) dejar ambos violetas** (los avisos de Admin son banda, etiqueta y aro de la foto, también con palabras y formas, y los colores libres para cambiar son peores); B Child Learning en oliva (cerca del verde de "OK"); C en rosa (cerca del rojo de alertas).

Para decidir (Irene):
- ~~Qué cabecera y qué menú~~ (decidido: cabecera B, menú A).
- ~~Tablas con grupos~~ (decidido: C; falta programarlo cuando una lista lo necesite).
- Reports y Analytics no tienen color asignado todavía (recomendado: azul de acento, como Home y Calendar; ver `#reports`).
- En modo Admin el acento es violeta y Child Learning también (recomendado: dejarlo; ver `#admin`).

## Portal de padres: paleta "Natural & Warm" (09/11/2026)

**Estado: Opción** (Irene, 09/11/2026, pidió probarla en el portal de padres "al menos"). Aplicada, pendiente de que Irene la vea en pantalla. Pasa a Decidido cuando ella lo diga.

Paleta pedida: crema cálido `#F5F1E8`, salvia `#DCE5D8`, eucalipto `#A9B9A0`, terracota `#D9A188`, arena `#D8C7A8`. Idea: madera, naturaleza, luz natural, sensación de hogar y seguridad.

Cómo está hecho:
- `app/globals.css`: bloque `:root:has(.theme-parent)` que cambia las variables de color (`--background`, `--primary`, `--muted`, `--border`, etc.). Solo actúa mientras la página tenga un elemento con la clase `theme-parent`.
- `app/dashboard/parent/layout.tsx`: el contenedor del portal lleva la clase `theme-parent`.
- Se hizo con variables y no con clases por pantalla para que todos los componentes compartidos (listas, formularios, informes, modales) se vean con los colores del portal sin tocar ni duplicar código. Los modales salen del contenedor, por eso la clase se detecta desde `:root`.
- Resto de portales: sin cambios.

Decisiones de diseño (a confirmar):
- Fondo de página, tarjetas, modales y bloques del menú = blanco (Irene, 09/11/2026: "me gustan los tonos pero prefiero más blanco"). Antes era crema `#F5F1E8`; la crema queda solo en la paleta como referencia. Los tonos (salvia en cabeceras y selección, eucalipto en botones, terracota, arena) se mantienen.
- Botones principales y anillo de foco = eucalipto oscuro (`hsl(100 17% 34%)`), NO el pastel `#A9B9A0`: con texto claro encima el pastel no da contraste suficiente.
- Hover y selección del menú = salvia. Bordes = arena muy clara. Terracota y arena en los gráficos.
- Rojo de errores: sin cambios.
- Menú lateral (Irene, 09/11/2026: "incluyendo menus"): los 15 colores de bloque (`NAV_TONES`, que siguen igual para los demás roles) caen en 4 familias de la paleta mediante `PARENT_NAV_TONES` en `components/nav-tones.ts`. Salvia = verdes, eucalipto = azules y morados, terracota = rojos, rosas, naranjas y magenta, arena = amarillos. Las claves y el color que cada bloque tiene en `menu_items` no cambian, solo las clases. Solo lo usa `components/parent-sidebar.tsx` (prop `palette="parent"` en `NavIcon` y `NavDivider`).
- Inconveniente: con 4 colores en vez de 15, bloques vecinos pueden compartir color; se distinguen por nombre e icono.
- No incluido: colores de bloque fuera del lateral (columna Area del dashboard, pestañas, cabeceras de listas, pastillas de Helpdesk), que siguen con los colores comunes.

## Formularios: un solo estilo para escribir (22/12/2026)

**Sustituido en parte** (23/12/2026) por "Formularios compactos, sin cajas", más abajo: ya no hay recuadro por tabla ni tarjeta por línea en móvil. Siguen las bandas de sección y el botón "Add a line".

**Decidido** (Irene, 22/12/2026: "unifica para todos igual en TODA la aplicación y a partir de ahora usa el mismo"; "cambia todos los formularios a la 4 y cuando trabaje con ellos te diré si funcionan o no"). Todos los formularios, y los nuevos, usan la **variante 4** del boceto `docs/mockups/nqsphere-form-style.html`. **A prueba**: Irene dirá si funciona al usarlos. Antes se descartaron las tablas con líneas y sin cajas (confunden) y la primera ronda de cajas (plana, demasiado neutra).

La variante 4:
- Cada sección, una tarjeta con banda del color del área y su número.
- Cada tabla (grupo), en su recuadro con cabecera tintada.
- Nombres de campo en negrita oscura (clase `nq-label`) y cajas de borde marcado, con foco del color del área.
- En las tablas cada hueco es una caja, se añade con el botón "Add a line" (sustituye a la línea vacía del final, 22/11/2026) y en el móvil cada línea es una tarjeta.

**Cómo está hecho** (22/12/2026): reglas comunes en `app/globals.css`; el color sale del área de la página abierta (`data-current` en el menú; sin área, azul); hoja en `components/forms/form-sheet.tsx`, tablas y recuadro (`TableGroup`) en `components/forms/table-field.tsx`; secciones del Growth Plan en `components/growth/plan-section.tsx`. **Opción** de Claude: los campos sueltos no llevan recuadro propio (sería un recuadro por pregunta); el papel (PDF) no cambia.

## Todo dato, en su caja (22/12/2026)

**Sustituido** (23/12/2026) por "Formularios compactos, sin cajas", más abajo. No aplicar. Irene: "sé lo que dije, pero cuando empiezas a trabajar con ellos te das cuenta que no es usable".

**Decidido** (Irene, 22/12/2026: "no quiero tener que repetir más que no se quede ningún dato sin caja, si hemos decidido que ese es el formato"). En las hojas de formulario **ningún dato va suelto**: cada pregunta (fecha, sí/no, texto corto, fichero…) tiene su recuadro con cabecera tintada, con el nombre del dato; los cortos van de dos en dos. Sustituye a la **Opción** de arriba ("los campos sueltos no llevan recuadro propio"). Solo quedan fuera los textos informativos, que no son datos. Cómo: `FormSheet` con `TableGroup` (prop `half`). El papel (PDF) no cambia.

## Formularios compactos, sin cajas (23/12/2026)

**Estado: Decidido, rellenar y leer** (Irene, 23/12/2026: "esta para rellenar y la foto anterior para leer", sobre capturas del boceto). **Programado** (23/12/2026: "Sí, prográmalo"); falta verlo con datos reales y la sesión iniciada. Pidió: "sigue sin gustarme nuestros formularios… ocupan mucho y ahora es confuso con tantas cajas"; la cabecera de sección está bien; dentro, algo como su captura, optimizando espacio. Boceto: `docs/mockups/nqsphere-form-design.html` (servidor "mockups": http://localhost:4317/nqsphere-form-design.html), con rellenar y lectura, ordenador y móvil, y un ejemplo con todos los tipos de campo. Vale para todos los formularios.

**Sustituye** a "Todo dato, en su caja" (22/12) y a los recuadros por grupo y la tarjeta por línea en móvil de la variante 4.

- **Campos:** nombre encima en negrita; caja redondeada (10px) con borde gris algo más suave que antes; foco del color del área.
- **Ancho según el dato:** número 90px, hora 132, fecha 152, teléfono y desplegable 220, nombre, email y texto corto 340, ficheros y fotos 340 (como en las capturas); texto largo y tabla, la línea entera. Dirección: calle 340, suburb 220, state y postcode 90. Textos largos en paralelo si caben (mínimo 340px cada uno).
- **Opciones:** Yes/No y hasta 8 opciones, chips; más de 8, desplegable.
- **Agrupar:** banda de sección (la de hoy), subtítulo si hace falta y filas. Ningún recuadro dentro.
- **Móvil:** una columna; fechas, horas, números y las columnas cortas de tabla, de dos en dos.
- **Lectura:** mismos anchos y orden que al rellenar; nombre en gris encima y el dato en un campo con fondo gris suave, sin borde. La primera versión, sin fondo y con rayas, no gustó ("me confunden tantas líneas"). **Opción** de Claude, a falta de que Irene lo vea (su captura no tenía tablas): en tablas, communication plan y firmas, el mismo fondo gris y ninguna raya.
- **Firmas:** dentro de la última sección ("Dates and signatures"), en una fila, no tres tarjetas.
- **Papel / PDF:** no cambia.
- **Cancel y Save, arriba y abajo. Decidido y programado** (Irene, 23/12/2026: "no pueden estar arriba y abajo, para facilitar el uso según dónde esté?"): al escribir salen en la cabecera de la hoja y al final. El aviso de error sale junto al botón que se pulsó. En las ventanas sin cabecera (Received, Save dose) solo abajo. La barra fija al pie del boceto no se hace. **Opción** de Claude, sin programar: que los de arriba sigan a la vista al bajar.
- **Pendiente:** elegir en el diseñador qué campos van en la misma fila y poner subtítulos propios. Hoy los campos van seguidos, en su orden, y los únicos subtítulos son los nombres de las tablas.
- **Al programar** (23/12/2026, **Opción** de Claude, a falta de que Irene lo vea): la tabla no repite su nombre si ya lo dice la sección o su primera columna; la línea "PDF or image, up to 10 MB each" desaparece (sale al pasar el ratón y en el error); el borde suave y la esquina de 10px son de todos los campos de la app, también los buscadores; en móvil la letra de las fechas es algo menor para que quepan dos.
- **Dónde está:** `form-sheet.tsx`, `table-field.tsx`, `signature-table.tsx`, `address-fields.tsx` y `globals.css`.

## Pendiente

- Verlo en pantalla con un usuario padre (no se pudo comprobar sin sesión de padre).
- Muchos componentes tienen `bg-white` escrito a mano (unos 500 usos en 227 ficheros): se quedan blancos sobre el fondo crema. Es válido, pero si Irene los quiere cremas hay que cambiarlos a `bg-card`.
- Si gusta, decidir si el resto de portales también la usan.

## Ancho de las pantallas (22/12/2026)

**Decidido** (Irene, 22/12/2026: "si la pantalla es pequeña o un iPad o un phone, que se ajuste a ese tamaño, pero si estoy con un ordenador, que se ajuste siempre a la pantalla del usuario. Esto debe pasar para cada pantalla que tengamos"): ninguna pantalla lleva tope de ancho (`max-w-…` en el contenido). Quedan acotados, **Opción** de Claude: ventanas modales, hojas de impresión (facturas, certificados), el lienzo de cursos (editor y reproductor), los diagramas de procedimientos, globos de chat y textos o controles sueltos dentro de una fila.
