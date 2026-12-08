# base-policies — Governance > Policies

Última actualización: 08/12/2026 (hilo "Governance – Policies"). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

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
- **Una policy**: texto y, al lado, notas, versiones y quién la ha leído.
- **Editar**: borrador de la versión siguiente mientras el equipo sigue viendo la actual. Las notas marcadas se cierran al publicar.
- **Publicar**: qué cambió, en vigor desde, próxima revisión y, en la misma ventana, avisar al equipo y a las familias.
- Cada policy termina, en pantalla y al imprimir, con **Effective date, Review due y Amendments**, como en el Word; la app lo escribe de los datos de la versión (por eso la tabla de fechas del Word **nunca** se copia al texto; lo que diga en Amendments pasa a los Amendments de la versión). Las filas vacías de las tablas del Word no se cargan.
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

## Pendiente
1. **Revisar lo cargado de Koolanga** (su Word ya está subido): títulos, numeración, tablas y que no haya páginas de cierre pegadas a la última policy.
2. Que Irene confirme las opciones de arriba, sobre todo quién deja notas y "I have read it".
3. Cursos de la master: enlace por "tema" **construido** (08/12/2026, `base-cursos.md`, "Cursos y policies"); sin probar contra Supabase.
4. Comparar dos versiones lado a lado (no se ha hecho).
5. "Related policies and procedures" es texto, no enlaces.
6. Formato del manual completo impreso (portada, índice, números de página, logo).
