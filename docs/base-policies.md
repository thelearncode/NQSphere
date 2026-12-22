# base-policies — Governance > Policies

Última actualización: 09/12/2026 (hilo "Governance – Policies"). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

**Programado el 08/12/2026.** El SQL está ejecutado en Supabase (comprobado el 08/12/2026). Falta probarlo con usuarios reales. Boceto previo: `docs/mockups/nqsphere-policies.html` (http://localhost:4317/nqsphere-policies.html).

## Decidido (Irene, 08/12/2026)
- Hay **una plantilla por servicio**, basada en sus policies reales.
- **Cargamos las policies del servicio**; a partir de ahí el servicio puede crear nuevas y cambiarlas.
- Se pueden **tomar notas de una policy** para tenerlas en cuenta en las renovaciones.
- **Cada servicio tendrá un Word.** Antes de que el servicio entre, nosotros creamos su **esqueleto** y **subimos sus policies**: cuando entra, ya las tiene.
- **La master puede subir el Word de cualquier servicio.**
- **La estructura sale del Word**: primero se sube y la app saca de él las secciones y las páginas de entrada, no al revés ("que tomaras tú la estructura una vez te suben el Word").
- Se programa todo; después Irene pasa el Word de Koolanga.
- **El Word del servicio no se toca.** Es la app la que tiene que entender su diseño; **antes de cargar se comprueba** que lo ha entendido. Con cada servicio trabajaremos su formato (ajustar la lectura) para evitar problemas.
- Los cursos que hablen de una policy enlazan con la versión activa (`base-cursos.md`, "Cursos y policies").
- **La tabla de fechas del Word no debe aparecer en la policy**: las fechas van solo abajo. A las ya cargadas se les quita con SQL, sin volver a subir el Word.
- **Al modificar una policy es obligatorio escribir los Amendments** (qué ha cambiado) para publicarla.
- **La coordinadora puede gestionar las policies, como el admin** (renovar, editar y publicar): Irene le añadió la autorización `GOVERNANCE.POLICIES.MANAGE` el 08/12/2026.
- **Imprimir**: directo desde la policy, sin pantalla previa; sin pie con la dirección web ni cabecera con día y hora, respetando márgenes y con letra más pequeña, como en el resto de la app. El formato del manual completo se verá más adelante.

## Cómo estaba en riskcare (leído en el código el 08/12/2026, sin ejecutarlo)
- Un manual por servicio en tres partes: páginas de entrada, las policies y un cierre. Cada policy con las secciones del servicio.
- Borrador, publicar, versiones, fecha de vigor y de revisión, "revisada sin cambios", archivar, comparar versiones.
- Notas para la próxima revisión (solo el admin) y una ventana "Start review".
- Avisar a familias y al equipo como un paso aparte después de publicar.
- Carga desde Word con IA (solo el master), unas 2.300 líneas ajustadas a un manual concreto.

No se copió: una policy activa no se podía guardar a medias; marcar "hay que avisar" y avisar eran dos pasos; la plantilla aparte de las secciones; no quedaba registro de quién había leído.

## Opción de Claude, programada así (08/12/2026)

### Plantilla y pantallas
- El esqueleto **son las secciones del servicio** (las de cada policy y las páginas de entrada). No hay una entidad "plantilla". El servicio las puede cambiar después ("Sections").
- Una sola pantalla para todos los roles; los botones salen según la autorización.
- **Policies** (lista común) con pestañas Policies, To review y Opening pages.
- **To review** recoge las policies publicadas con revisión vencida o cercana, con notas, **con borrador sin publicar** o **con AI review pending** (Decidido, Irene, 10/12/2026). La columna Why enseña todos los motivos a la vez y su filtro encuentra cada uno. El número de la pestaña sale de la misma regla. Una policy nueva que nunca se ha publicado no entra: sale como "Draft" en la lista. Probado con datos inventados y una página temporal; sin probar con tus datos.
- **Una policy**: texto y, al lado, notas, versiones y quién la ha leído.
- **Editar**: borrador de la versión siguiente mientras el equipo sigue viendo la actual. Las notas marcadas se cierran al publicar.
- **Publicar**: qué cambió, en vigor desde, próxima revisión y, en la misma ventana, avisar al equipo y a las familias.
- Cada policy termina, en pantalla y al imprimir, con **Effective date, Review due y Amendments**, como en el Word; la app lo escribe de los datos de la versión (por eso la tabla de fechas del Word **nunca** se copia al texto; lo que diga en Amendments pasa a los Amendments de la versión). **Amendments** empieza con la fecha de la revisión que provocó el cambio, que es el **día en que se publica la versión** ("Reviewed 21/12/2026: …"), en pantalla, al imprimir y en la ventana de los cursos; solo desde la versión 2, porque lo cargado de Word ya trae sus fechas (Decidido, Irene, 21/12/2026). Si algún día la revisión y la publicación son días distintos, habrá que pedir la fecha al publicar (Opción, necesita una columna nueva). Las filas vacías de las tablas del Word no se cargan.
- **Imprimir** (08/12/2026), hecho como los formularios y las listas (`base-hojas-pdf.md`): un documento para papel que abre directamente la ventana de imprimir (ahí está "Guardar como PDF"). Botón **Print / Download PDF** en cada policy (imprime la versión que se está viendo; si ya hay otra más nueva o está archivada, lo dice) y **Print / Download manual** en la lista.
  - Cada hoja: A4, márgenes de 16 mm arriba y abajo y 18 mm a los lados, letra de 9 pt; cabecera con el servicio en pequeño, el título, versión y desde cuándo, y una raya; al final, Effective date, Review due y Amendments.
  - Manual: portada, índice, páginas de entrada y policies, cada una en hoja nueva. **Sin número de página** (se verá con el formato del manual).
- Calendario y To do: las revisiones (quien gestiona) y las versiones por leer.

### Texto
- El editor común de NQSphere más subtítulos, tablas y numeración 1.0 / 1.1 / a) / i). Librería nueva: `@tiptap/extension-table`.

### Carga (Platform → Services → el servicio → Policies)
- Pestañas: **Upload the Word**, **What the service has** y **Skeleton** (esta última, para cambiarlo después).
- Sin IA; se apoya en los estilos de título que ya tenga el Word. Un título que se repite de una policy a otra se propone como **sección**; el estilo que está por encima marca dónde empieza cada policy; lo que tiene texto antes de la primera policy, como **página de entrada**.
- Antes de cargar se marcan o desmarcan, se **renombran**, y lo que no es sección se deja como subtítulo o se mete dentro de otra.
- Si el Word pone el número en un título ("POLICY 1.0") y el nombre en el siguiente (como el de Koolanga), son **una sola policy**; lo anterior a la primera son páginas de entrada.
- No guarda nada hasta **Load**; entonces se guardan a la vez el esqueleto y las policies.
- Las policies entran **ya en vigor, como versión 1**. Las que ya existen (mismo número) se saltan.
- NQSphere puede quitar lo cargado que el servicio aún no haya tocado, para volver a cargarlo.
- **Resumen en la ficha del servicio** (Irene, 18/12/2026: "pon algo para que sepa que ya hay un juego de policies"): en Platform → Services → el servicio, la sección Policies muestra una etiqueta (**Loaded**, **Skeleton only** o **Nothing loaded yet**) y los números: policies, páginas de entrada, secciones del esqueleto y fecha del último cambio. El enlace "Skeleton and upload of the Word" sigue debajo, para ver o volver a cargar. Cuenta lo que no está archivado, venga del Word o lo haya creado el servicio. `readPolicySummary` en `lib/policies/read.ts`. Sin probar en pantalla.
- Las **imágenes y los cuadros de texto del Word no se cargan** (se avisa).

### Quién (autorizaciones)
| Código | Qué | De partida |
|---|---|---|
| `GOVERNANCE.POLICIES` | Leer lo publicado | Service Admin, Coordinator, Educator, Assistant, Parent |
| `GOVERNANCE.POLICIES.SUGGEST` | Dejar notas; cuenta como "equipo" para la lectura | Todo el equipo |
| `GOVERNANCE.POLICIES.MANAGE` | Crear, editar, publicar, archivar | Service Admin y Coordinator |
| `PLATFORM.POLICIES.MANAGE` | Preparar las de cualquier servicio (sin publicar versiones nuevas) | Master |

- Las notas y quién ha leído son del servicio: NQSphere no los ve.

### Avisos
- "I have read it" **se elige al publicar** (no siempre).
- Familias: correo en el momento y una línea en su To do. Con menos de 14 días de margen se avisa a quien publica, pero no se bloquea.
- Quien lee ve también la versión que está por entrar en vigor.

### Cursos
- Bloque **Policy** en los cursos del servicio: guarda cuál es, nunca el texto ni la versión; abre la vigente en una ventana encima del curso, sin menús (Decidido, Irene, 08/12/2026). Solo sale si el servicio tiene Policies.

## Revisión con IA (09/12/2026)
Boceto: `docs/mockups/nqsphere-policy-ai.html` (http://localhost:4317/nqsphere-policy-ai.html; `#review` abre la revisión). Texto inventado y fuentes de ejemplo, sin comprobar. **Programado** (09/12/2026); Irene ha hecho la primera revisión real.

**Decidido** (Irene, 09/12/2026, lo que pide):
- Dentro de cada policy, un **botón que se identifique como IA**, que se usará en más sitios.
- Da una **versión revisada de su policy**, teniendo siempre en cuenta que es **family day care** y la regulación y legislación de esa policy.
- Su policy y la propuesta, **una al lado de la otra**; que queden claros **la propuesta y el porqué**, y que se pueda **aceptar y aplicar** a su policy.
- Su policy la puede **cambiar a mano** en esa pantalla; la propuesta no.
- Se paga con el **crédito de IA** que cada persona tiene en su perfil (`base-ai-credit.md`).
- **Desde la revisión con IA no se publica**: solo cambia la policy; fuera se revisa con calma y se publica como siempre.
- **No se reescribe la policy entera**: sugerencias.
- **La IA tiene que entrar en la web.** Fuentes seguras y actualizadas: **legislation.wa.gov.au** (la ley y la regulación), **ACECQA** y el **National Quality Framework**.
- **Dos opciones para quien la usa**, sin hablar de modelos (una básica y una profunda, "o algo así"), y que elija.
- Se programa (09/12/2026).
- Al acabar la revisión, el sistema **va directamente al borrador** y desde allí se publica (Irene, 09/12/2026).
- Mientras revisa **no se puede cerrar** la ventana, y se ve **cuánto queda** (Irene, 09/12/2026).
- Al recibir el resultado se ve **lo que ha costado de verdad** (Irene, 09/12/2026).

**Comprobado en legislation.wa.gov.au (09/12/2026):** en WA rigen desde el **1 de mayo de 2026** la *Education and Care Services National Law (WA)* (`law_a147519`) y las *Education and Care Services National Law Regulations (WA)* (`law_s55999`); las regulaciones de 2012 se derogaron ese día. La web admite lectura automática.

**Opción** (construido por Claude el 09/12/2026, pendiente de que Irene lo pruebe y lo confirme):
- Botón **AI review** en la policy, para quien puede cambiar policies (`GOVERNANCE.POLICIES.MANAGE`). Pantalla `/governance/policies/<id>/ai`.
- Antes de lanzarla: las dos opciones, **Standard review** (Claude Sonnet 5.5, hasta 4 búsquedas y 3 páginas) e **In-depth review** (Claude Opus 5.5, hasta 8 y 6), con su **precio máximo**, el saldo, las notas (se pueden quitar) y una caja "¿algo en particular?". No se llaman "básica" y "profunda" porque "básica" suena a poco fiable.
- Precio máximo para una policy normal: unos **A$1,00** y **A$3,10** (con el recargo del 30 %, `base-ai-credit.md`) (con el cambio a 1,50). Se cobra solo lo usado; **cuánto es de verdad no está medido**. **La primera In-depth real costó el doble del máximo** (`base-ai-credit.md`): pendiente de ajustar.
- **Sugerencias sueltas**: cada una con tipo (Required by law, Recommended, From your note, Clearer wording), dónde va, el texto, el porqué y la fuente. Lo del servicio a la izquierda, la IA a la derecha.
- Si la IA cita una página que no abrió, sale "The AI did not open this page itself: check it". Solo se enlazan webs oficiales.
- **Use it** abre el texto para cambiarlo y **Add to my policy** lo pone en su sitio, con Undo. **Dismiss** la aparta. Si la línea ya cambió, lo dice. La línea que se sustituye pierde su negrita o sus enlaces.
- Los cambios van al **borrador** con **Save and go to the draft**; salir sin él los pierde (como en el editor). La policy avisa de que hay un borrador sin publicar.
- El botón de la policy dice cómo está la revisión: **AI review** (no hay ninguna desde la última publicación), **AI review pending (N)** (sugerencias sin mirar, o añadidas a un borrador que luego se descartó) o **AI review done dd/mm/aaaa**. Al pasar el ratón: "Opening it again is free". Contesta a que Irene preguntó cómo saberlo (09/12/2026). En la lista de policies, junto al estado, sale **AI review pending** (Decidido, Irene, 09/12/2026); el filtro de Status la encuentra. Es el mismo nombre en la lista y en el botón. Las opening pages no tienen esa marca. El borrador y la revisión solo los ve quien puede cambiar las policies de ese servicio, y la master con permiso de policies. Probado el texto del botón con una página temporal; sin probar con tu sesión.
- Mientras revisa: sin X, Esc no la cierra, el navegador avisa antes de cerrar la pestaña, y una barra con el reloj ("1:20 of up to 4:30"). La IA no informa de cuánto lleva: la barra es el tiempo sobre el máximo.
- No se puede lanzar otra mientras la persona tiene una en marcha (no se paga dos veces). Cerrar la pestaña no para el servidor: la revisión se cobra y se guarda.
- El coste real sale arriba de las sugerencias.
- Al publicar, si quedan **[corchetes]** sin rellenar, la ventana lo avisa y los enseña; no lo impide (Irene pidió el aviso, 09/12/2026). Probado con una página temporal.
- Si la IA escribe el número de la línea dentro del texto ("1.0 …"), se quita.
- La revisión **se guarda**: volver a abrirla es gratis; **New review** hace otra (y se paga) y sustituye en pantalla a la anterior.
- **Después de publicar**, la revisión de antes ya no se enseña: **AI review** abre directamente las dos opciones. Las sugerencias que no se hubieran mirado dejan de verse (Decidido, Irene, 09/12/2026). Guardar solo el borrador, o **Reviewed, no changes**, no la quita. Probado con una base de datos de mentira; sin probar con tu sesión.
- A la IA va el texto de la policy, las notas marcadas, lo que se escriba en la caja y el estado del servicio; **no** el nombre del servicio.
- Tiempo máximo 4 minutos y medio: si no acaba, no se cobra (a la persona; a NQSphere sí le cuesta). Depende del alojamiento, sin decidir.
- Si el modelo se niega a contestar, Anthropic prueba otro en la misma petición.

**Opción sin construir:** al publicar, los **Amendments** podrían venir ya redactados a partir de lo aceptado.

**Probado (Claude, 09/12/2026):** typecheck y lint; dónde se coloca cada cambio, qué se guarda de la respuesta y el precio, con datos inventados; la pantalla en el navegador con una página temporal sin login (ya borrada): usar, cambiar, añadir, quitar, deshacer, apartar y la ventana de las dos opciones.
Después, con una página temporal (ya borrada): la ventana bloqueada y que el servidor termina aunque se cierre la pestaña. Irene hizo una revisión In-depth real y el borrador quedó guardado.
**Sin probar:** ir al borrador al acabar y el aviso de "ya hay una en marcha" con tu sesión, si la búsqueda llega a ACECQA (su web rechazó una lectura directa) y la calidad de las sugerencias. Parte de la regulación de WA es muy larga: hay que ver si la IA llega a los artículos del final.

## Pendiente
1. **Revisar lo cargado de Koolanga** (su Word ya está subido): títulos, numeración, tablas y que no haya páginas de cierre pegadas a la última policy.
2. Que Irene confirme las opciones de arriba, sobre todo quién deja notas y "I have read it".
3. Cursos de la master: enlace por "tema" **construido** (08/12/2026, `base-cursos.md`, "Cursos y policies"); sin probar contra Supabase.
4. Comparar dos versiones lado a lado (no se ha hecho).
5. "Related policies and procedures" es texto, no enlaces.
6. Formato del manual completo impreso (portada, índice, números de página, logo).
