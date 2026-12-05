# Digital Devices (Master Data): los aparatos que se usan con los niños

Creado: 05/12/2026, hilo "Master Data – Digital Devices". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: `docs/mockups/nqsphere-digital-devices.html` (http://localhost:4317/nqsphere-digital-devices.html). Abajo a la derecha, el selector de vistas: `#list`, `#add`, `#sheet`, `#changes`, `#archived`, `#archive`, `#todo`, `#file`, `#her`, `#review`, `#inbox`, `#assistant`, `#relief`, `#print` y `#paper`. El borde amarillo marca lo que cambiaría en piezas comunes (Approvals y la hoja).

En esta fase **no se construye nada**. Se construye después de Animals, que define cómo guarda el motor varios registros por educadora (Irene, 05/12/2026, en `base-the-team.md`: "a la hora de construir solo cuando el anterior acabe").

## Ya decidido

- **Sitio**: una entrada Digital Devices en Master Data, después de Transport (Irene, 04/12/2026, `base-risk-assessments.md`). Ya está en `lib/menu/definition.ts` (`/master-data/digital-devices`, cadena `MASTER_DATA.DIGITAL_DEVICES`).
- **Por qué es un registro aparte y no parte de la RA** (Irene, 04/12/2026): "el servicio debe aprobar ese digital device, el coordinador debería poder tener una lista… si cambia el digital device tendría que cambiar el RA y no tiene sentido".
- **La entrada del menú es solo para los aparatos de la propia educadora.** El Service Admin y la coordinadora los ven desde la ficha de la educadora, en "Her records" (Irene, 04/12/2026: "mete también Digital Devices"). Irene ya quitó la cadena a Service Admin y Coordinator (05/12/2026).
- **Quién cambia qué** (Irene, 04/12/2026: "sí, la misma"): la educadora, los suyos; sus coordinadoras, los de sus educadoras; el Service Admin, todos. Assistants y reliefs que trabajan con ella, solo ven.
- **Digital Devices sí vale para una relief educator**: no es de la casa (encargo del hilo, 05/12/2026).
- **Cada servicio diseña sus preguntas** con el motor de formularios (Irene, 04/12/2026: "no quiero nada fijo").
- **Aprueba cualquier coordinadora de esa educadora** (`public.works_with(educadora, true)`), con la bandeja única de Approvals que ya está construida (`lib/approvals/`) (encargo del hilo, 05/12/2026; responde a la respuesta 1 de `base-the-team.md`).
- **En Approved, quién lo aprobó y cuándo** (Irene, 05/12/2026: "en approved necesitaría saber quién lo aprobó y cuándo"). Ver punto 4.

## Respuestas de Irene a las preguntas (05/12/2026)

1. **Cualquier cambio vuelve a pedir aprobación: Decidido** ("sí").
2. **El Service Admin también aprueba: Decidido** ("puede también, sí").
3. **"Save and approve": Decidido, opción A** (Irene, 05/12/2026: "pregunta 3 la A"). Si quien guarda puede aprobar (su coordinadora o el Service Admin), el aparato queda aprobado con su nombre y la fecha, sin mandarse una petición a sí misma.
4. **Los aparatos de la assistant no van en la lista de la educadora, sino en la suya: Decidido** ("no, en su lista"). Claude lo entiende como que la assistant tiene su propio Digital Devices. Lo que eso abre está en el punto 9 (**Pendiente**).
5. **No hay lista de todos los aparatos dentro de Digital Devices: Decidido** ("ya se está haciendo un report para ver la lista de todos"). La lista de todos será un informe, en otro hilo.
6. **La aprobación no caduca: Decidido** ("no"). Se revisa con la RA anual.
7. Irene preguntó cuáles son las preguntas. Claude se las enseñó en el chat (son las del punto 2). **Pendiente** de que diga si sobran o faltan.
8. **La educadora no ve los aparatos de la relief que la cubre: Decidido** ("no").

**Decidido** (Irene, 05/12/2026): "cuando acabe animales haz" el cambio de Approvals (que cada petición diga de qué educadora es y decida quien trabaja con ella). Ver "Qué habrá que tocar en piezas comunes".

## Propuesta (Opción, 05/12/2026, salvo lo marcado)

### 1. Quién lo rellena
- **La educadora**, desde su menú Digital Devices. Es quien sabe qué aparatos usa, de quién son y dónde van las fotos.
- **La coordinadora y el Service Admin**, desde la ficha de la educadora (por ejemplo, si lo revisan en una visita). Mismo listado y misma hoja.
- **Assistant y relief** que trabajan con ella: lo ven, sin botones (vista `#assistant`). Así saben qué aparatos están aprobados para hacer fotos.

### 2. Qué pregunta: el diseño de partida
Un registro = un aparato. El servicio lo cambia en Master Data → Forms, como My Home. Diseño de partida (vista `#add`):

1. **The device**: Name\* (cómo lo llama ella: "My iPhone", "Koolanga iPad"), Brand and model, Type\* (Phone, Tablet, Laptop or computer, Camera, Smart watch, Other), Whose is it?\* (Mine, Given by Koolanga, Someone else at home). "My assistant's" se quitó el 05/12/2026: los aparatos de la assistant van en su propia lista.
2. **Photos and videos of the children**: Will you take photos or videos of the children with it?\* Si es Yes: Where do they go?\* (Only the Koolanga app, The device's own gallery, A personal cloud, Memory card, Other) y "If they stay on the device: when do you delete them?". Un texto para leer con el criterio del National Model Code (2024): fotos con aparatos del servicio y guardadas solo en la app del servicio.
3. **Use by the children**: Do the children in care use it?\* Si es Yes: para qué, cuánto tiempo y cómo se supervisa; y si tiene controles parentales.
4. **Who else uses it and security**: Who else uses it? (varias), Passcode, fingerprint or Face ID?\*, Locks by itself after.

- **Pregunta del sistema** (con candado): solo **Name**. La lista, la bandeja de Approvals y el To do necesitan un nombre para cada aparato. Todo lo demás es del diseño.
- Todo cabe en lo que el motor ya hace: el "Show only if" mira una pregunta Yes/No o de una opción (por eso "Do the children use it?" es una pregunta aparte, y no una casilla dentro de "Who else uses it?").
- **Cambios respecto a `riskcare`** (pensados de nuevo): se añade "Use by the children" (para qué y cuánto tiempo; las guías de tecnología digital para menores de 5 años lo piden) y "cuándo se borran"; la aprobación deja de ser una sección de la hoja y pasa a ser una franja encima (no es una pregunta: la rellena quien aprueba).

### 3. Aprobación
- **Qué necesita aprobación** (**Decidido**, 05/12/2026): dar de alta un aparato y **cualquier cambio** en uno ya aprobado. El botón es uno solo: **"Save and send for approval"**. No hay borrador.
  - Por qué cualquier cambio: si cambia "dónde van las fotos" de la app a la galería, la aprobación anterior ya no vale.
  - Para que no sea pesado, la coordinadora ve **"What changed since it was approved"**: solo las respuestas que cambiaron, la anterior tachada y la nueva marcada (vista `#review`). Si es una errata, es un clic.
  - Contra: mientras espera, el aparato no se usa para fotos, aunque el cambio sea pequeño.
- **Archivar** no necesita aprobación. **Restore** lo devuelve con la última aprobación que tenía.
- **Estados**: los de la bandeja de Approvals, con el mismo nombre en todas las pantallas: **Waiting**, **Approved**, **Changes requested** y **Rejected**.
  - Changes requested: "arréglalo y vuelve a enviarlo" (por ejemplo, ponle contraseña).
  - Rejected: "este aparato no se usa con los niños" (por ejemplo, la tablet de la familia con las fotos en una nube personal). Se queda en la lista en rojo hasta que ella lo archive.
  - Para pedir cambios o rechazar hace falta un comentario; para aprobar, no (lo que ya hace la bandeja).
- **Quién decide** (**Decidido**): cualquier coordinadora de esa educadora y el Service Admin.
- **Si quien guarda puede aprobar** (su coordinadora o el admin), el botón dice **"Save and approve"** y queda aprobado con su nombre (**Decidido**, Irene, 05/12/2026: "pregunta 3 la A").
- **Dónde se decide**: en la bandeja Approvals (vista `#inbox`) y, con la misma ventana, desde la lista de la educadora en su ficha (botón Review junto a "Waiting", vista `#her`). Lo que decide una coordinadora desaparece de la bandeja de las demás.
- **La franja de aprobación** sale encima de la hoja, en todas las vistas: verde "Approved by Anna Lee on 12/03/2026", azul "Waiting for approval… don't use it for photos until it's approved", naranja con el comentario y "Fix and send again".
- **No caduca** (**Decidido**, 05/12/2026). Se revisa una vez al año con la RA de Digital devices (ver punto 8).

### 4. La lista (la de la educadora y la de su ficha son la misma)
- La lista común (`components/list/data-list.tsx`): ordenar y filtrar desde la cabecera y buscar en todas las columnas.
- **Decidido** (Irene, 05/12/2026: "en approved necesitaría saber quién lo aprobó y cuándo"): en la columna Approval, debajo de "Approved", el nombre de quién lo aprobó y la fecha ("Anna Lee · 12/03/2026"). **Opción** de Claude: la misma línea en Changes requested y Rejected (quién decidió y cuándo), y en Waiting, desde cuándo espera ("Since 01/12/2026"). Así la columna se puede ordenar y filtrar también por quién decidió. La hoja y el papel ya lo decían en la franja y al pie.
- Columnas: **Device** (icono según el tipo, el nombre y debajo la marca) y **Approval**, siempre; las demás, las preguntas marcadas "Show in the list" en el diseño. En el de partida: Type, Whose is it?, Photos or videos of the children (dónde van) y Used by the children?
- "Add device", tres puntos (Edit, Archive; en archivados Restore y Delete), interruptor Active | Archived (n) y contador ("4 devices · 1 approved"). Igual que Animals.
- Al pulsar una fila se abre la hoja en una ventana, con la franja de aprobación encima.
- Sin bloque "Needs you" arriba: lo que pide algo va a To do (punto 6), como se decidió para todas las pantallas.

### 5. Lo que ve la coordinadora desde la ficha
- En "Her records", la línea Digital Devices dice lo que importa sin abrirla: "4 devices · 2 waiting for approval · 1 changes requested" (vista `#file`).
- Al abrirla: la misma lista, con "← Sarah Jones", un aviso de que puede añadir, cambiar y aprobar, y el botón Review en los que esperan (vista `#her`).
- **Decidido** (Irene, 05/12/2026): la lista de "todos los aparatos de todas mis educadoras" no va aquí; será un informe que se está haciendo en otro hilo. Lo que espera decisión está en Approvals.

### 6. To do
- **Educadora**: una fila por aparato con "Changes requested" o "Rejected" que siga activo, con el botón Fix. Lo que espera no sale: no tiene nada que hacer.
- **Coordinadora**: la fila resumen de Approvals que ya existe ("3 requests waiting for your approval").
- **Service Admin**: solo lo que se atasca: un aparato de una educadora sin coordinadora, o que nadie ha decidido en 7 días (vista `#todo`).

### 7. Impresión
- Cada aparato tiene su hoja **Digital Device Registration Form** con Print / Download PDF, dibujada por el motor como las demás.
- Al pie de la hoja impresa, la **aprobación**: quién, con qué rol y cuándo, o "Waiting for approval" (vista `#paper`). En una inspección es lo que se busca.
- Desde la ficha de la educadora, "What do you want to print?" añade la casilla **Digital Devices (N sheets, archived ones left out)**, como Animals (vista `#print`). Cada hoja empieza en página nueva (la regla de las demás hojas).

### 8. Relación con la Risk Assessment de Digital devices
- La RA **lee** la lista y no la copia (ya escrito en `base-risk-assessments.md`). Añadir o cambiar un aparato no toca la RA.
- En la renovación anual de la RA, la coordinadora ve los aparatos activos de ese momento con su aprobación. Esa es la revisión anual; el aparato no caduca por su cuenta.

### 9. Assistant y relief
- **La assistant tiene su propia lista** (**Decidido**, Irene, 05/12/2026: "no, en su lista"). Lo que eso abre (**Pendiente**, preguntas para Irene):
  - **Menú**: la assistant necesita la entrada Digital Devices. Irene le daría la cadena `MASTER_DATA.DIGITAL_DEVICES` al rol Assistant (Roles and Authorizations). Es la misma pantalla.
  - **Quién aprueba sus aparatos**: la assistant no tiene coordinadora; está unida a educadoras. Opciones:
    - A) **Solo el Service Admin**, como sus documentos en Documents. Pros: sencillo, sin regla nueva, igual que Documents. Contras: más trabajo para el admin.
    - B) **Las coordinadoras de cualquiera de sus educadoras**, y el admin. Pros: lo aprueba quien conoce la casa. Contras: una regla nueva ("coordinadora de una educadora con la que trabaja esta assistant").
    - Claude recomienda **A**, por ser igual que Documents.
    - **Cambia** (Irene, 05/12/2026: "una coordinadora también debe tener asignados asistentes, no solo educadoras"). Con eso, la assistant tiene sus propias coordinadoras, y la regla es la misma que para la educadora: aprueban **sus coordinadoras y el Service Admin** (Opción que se sigue de lo decidido; ver `base-the-team.md`). Se monta antes de Digital Devices.
  - **Quién los ve**: desde la ficha de la assistant en The Team ("Her records", como la de la educadora). ¿Y la educadora con la que trabaja? Claude recomienda que **sí, solo para ver**, debajo de su lista ("Your assistants' devices"): el móvil de la assistant entra en su casa y en su RA. Contras: un bloque más en la pantalla.
- **La relief** tiene su propio menú Digital Devices (es una educadora). Aprueban **sus** coordinadoras y el Service Admin (vista `#relief`). La educadora a la que cubre no ve sus aparatos (**Decidido**, 05/12/2026).

### 10. La ley de WA desde el 1/11/2026 y lo que cambia en el diseño (Opción, 05/12/2026)
Irene enseñó el formulario que usa hoy Koolanga ("Device/s Registration Declaration") y preguntó si falta algo para la nueva ley de WA. Se miraron las fuentes oficiales; el PDF tiene datos reales y aquí no se copia ninguno.

**Qué dice la ley** (Education and Care Services National Law (WA), Parte 6A, en vigor en WA desde el 1/11/2026; en el resto de Australia desde el 27/02/2026):
- En FDC, las fotos y vídeos de los niños (hacerlas, guardarlas o pasarlas: mensaje, email, USB, redes, streaming) solo con un aparato **service-supplied** (lo da el servicio) o **service-authorised** (de la educadora, autorizado por el servicio). Secciones 175B, 175C, 175E y 175F. Multas para el proveedor, la nominated supervisor y cada persona (coordinadoras, educadoras, assistants y voluntarias).
- Un aparato autorizado se usa **solo** para educar y cuidar a los niños. Nada personal, tampoco entrar en cuentas personales. El servicio debe asegurarse de que está **configurado** según sus políticas de seguridad (175C(2)).
- "Device" incluye **memorias** (tarjeta, USB, disco duro). Las **cámaras de seguridad** (CCTV, timbre con cámara) quedan fuera de la prohibición solo si el proveedor las autoriza (175F(9)).
- En FDC el móvil personal **se puede tener** con los niños, pero **nunca** para fotos. Las excepciones (emergencias, salud, familia, aparato estropeado: 175H a 175J) son para centros, no para FDC, y ninguna permite fotos.
- El registro de autorizaciones en FDC es **recomendado**, no obligatorio. ACECQA da una plantilla de autorización y otra de registro. Piden: persona autorizada y su rol, quién autoriza y su rol, descripción del aparato (tipo, marca, modelo e identificador), **condiciones de uso**, fecha de inicio, fecha de fin si la hay, **revisión** (recomiendan una vez al año), las dos declaraciones y la **retirada** de la autorización (quién y cuándo).
- La política de la regulación 168(2)(ha) (uso seguro de la tecnología digital) sigue igual; hay que ponerla al día con esto.

**Lo que no encaja con el diseño de partida (punto 2)**. Claude lo dice antes de tocar nada:
- "Whose is it? → Someone else at home" y "Who else uses it?" no caben: un aparato autorizado no lo usa nadie más ni para nada más. Hoy el diseño mezcla dos cosas: el **registro de aparatos autorizados** (lo que pide la ley) y las **pantallas de la casa** (la tablet de la familia, para la RA).
- **Decidido** (Irene, 05/12/2026: "sí, solo autorizados"): Digital Devices = solo el registro de aparatos service-authorised y service-supplied. Las pantallas de la casa que usen los niños, si interesan, son una pregunta de la RA de Digital devices, no un aparato aquí.

**Diseño de partida nuevo (Opción)**. Sigue siendo del servicio, que lo cambia en Forms:
1. **The device**: Name\*; Type\* (Phone, Tablet, Laptop or computer, Camera, Smart watch, Memory card, USB or hard drive, Security camera (CCTV or doorbell), Other); Brand and model\*; **Serial number or IMEI\***; Phone number (solo si Type es Phone); **Supplied or authorised?\*** (Mine, authorised for Koolanga use only · Supplied by Koolanga).
2. **Photos and videos of the children**: Will you take, keep or send photos or videos of the children with it?\*; si es Yes: **Where do they go?\*** (Only the Koolanga app · Another of my approved devices · A memory card approved by Koolanga · Other) y "When do you delete them from the device?". Un texto para leer con la ley (175E y 175F, en palabras sencillas).
3. **Security**: Passcode, fingerprint or Face ID?\*; Locks by itself after; **How do you tell it apart from the family's devices?** (funda, etiqueta: lo pide la plantilla de ACECQA); **Where is it kept when you are not using it?\***
4. **Use by the children**: se queda como sección opcional (el servicio la quita si no la quiere).
5. **Declarations\*** (casillas que hay que marcar): I use it only for education and care, never for anything personal or personal accounts · I never use a personal device for photos or videos of the children · I will tell Koolanga the same day if it is lost, stolen, accessed by someone else, sold, replaced or no longer used · The information is true.

**Lo que rellena quien aprueba** (no es una pregunta de la educadora):
- **Conditions of use** (texto, opcional): apps permitidas, nada de nubes personales, si el servicio puede revisarlo… Sale en la franja de aprobación y al pie de la hoja impresa.
- El nombre, el rol y la fecha ya los guarda la aprobación. **Revisión**: la de la RA anual (Decidido 6: no caduca). Al pie de la hoja: "Reviewed with the Digital devices RA".

**Retirar una autorización** (Opción): "Archive" pide el motivo (Lost or stolen · Replaced · Sold or given away · No longer used for Koolanga · Other) y queda quién y cuándo. "Lost or stolen" avisa enseguida a sus coordinadoras (To do). Los archivados no se borran durante 3 años; "Delete" solo para los que nunca se aprobaron. **Pendiente** de Irene.

**Del formulario actual de Koolanga** (contenido del servicio, para cuando lo cargue en Forms):
- La lista "Limited essential exceptions" sale de las reglas de centros (175H a 175J). En FDC no aplica y puede hacer creer que hay casos en que el móvil personal vale para fotos.
- Varias preguntas van en negativo ("Images are not shared via… Yes/No"). Un "No" se lee al revés. Mejor en positivo.
- El nombre, la dirección y la fecha ya los sabe la app; no hace falta preguntarlos.
- El consentimiento de los padres para fotos es de cada niño, no del aparato. Va en Children.
- Un móvil que pasa las fotos al portátil por cable obliga a que el portátil también esté autorizado. Por eso "Another of my approved devices" en "Where do they go?".

**Otras preguntas que abre (Pendiente)**:
- **Coordinadoras**: la ley también las incluye. Si hacen fotos en las visitas, su aparato tiene que ser del servicio o autorizado. ¿Tienen también su Digital Devices?
- **Motor de formularios**: faltan dos piezas. Un tipo **"casilla para aceptar"** (las declaraciones) y un **campo que rellena quien aprueba** (Conditions of use). La firma dibujada no hace falta: guardar con su usuario y la aprobación con nombre y fecha ya dejan constancia. Claude recomienda no añadir firma.

### 11. El informe "Digital devices" en Reports
**Decidido** (Irene, 05/12/2026): "se debe hacer un report… para dar todos los digital devices que se han dado de alta, con los datos básicos, el estado y cuándo se aprobó". Es la lista de todos de la respuesta 5. Se hace con la pieza de Reports que ya está construida (`base-reports.md`), sin pantalla nueva. Lo de abajo es **Opción** de Claude, siguiendo cómo están hechos los otros dos informes:
- **Registro**: una entrada más en `lib/reports/registry.ts` y sus datos en `lib/reports/data.tsx`. Código `REPORTS.VIEW.DIGITAL_DEVICES`, junto a `REPORTS.VIEW`. Área Master Data.
- **Quién lo ve**: el Service Admin, todo el servicio; la coordinadora, solo sus educadoras ("Covers: Your educators only"). Es el mismo alcance que los otros informes. Se reparte en Roles and Authorizations (SQL en el chat cuando toque). Propuesta: los dos roles.
- **Una fila por aparato dado de alta**, activos y archivados. "Todos los que se han dado de alta" incluye los que ya no se usan; el filtro de la cabecera los quita si estorban.
- **Columnas**:
  - **Person**: la educadora o la assistant. Al pulsarla, se abre su ficha.
  - **Roles**: como en Team documents.
  - **Device**: el nombre.
  - **Los datos básicos**: las preguntas marcadas "Show in the list" en el diseño del servicio, las mismas que la lista de la educadora. En el diseño de partida son Type, Supplied or authorised? y dónde van las fotos. Si el servicio quiere también Brand and model o Serial number en el informe, las marca y salen en los dos sitios. Así el informe no fija preguntas que el servicio puede cambiar.
  - **Approval**: Waiting, Approved, Changes requested o Rejected. Son los mismos nombres que la lista.
  - **Approved by** y **Approved on**: quién y cuándo aprobó la última vez. Si el aparato está en Waiting tras un cambio, sigue saliendo la aprobación anterior, para saber que lo estuvo.
  - **Sent on**: cuándo se mandó a aprobar por última vez.
  - **Active**: Active o Archived. Si está archivado, el motivo y la fecha (Ended).
- **Cifras arriba**: aparatos y personas, Approved, Waiting, Changes requested y Rejected.
- **Export to Excel** y **Print**: los de la lista común. Sacan lo que se ve con los filtros puestos.
- Se construye **con** Digital Devices, cuando exista su tabla (después de Animals y del cambio de Approvals).
- **Boceto**: `nqsphere-reports.html#report` (admin) y `#report-coordinator`, puestos al día el 05/12/2026 a petición de Irene ("sí, ponlo al día"). Ya no salen aparatos de la casa, los estados son los cuatro de Approvals y están las columnas de arriba. Incluye un archivado y un aparato en Waiting que conserva su aprobación anterior.

## Qué habrá que tocar en piezas comunes (al construir)
Descrito en palabras. El SQL irá en el chat cuando toque.
- **Approvals** (**Decidido**, Irene, 05/12/2026: "cuando acabe animales haz"): hoy decide "quien tiene la cadena de aprobar". Hace falta que una petición diga **de qué persona es** el registro (la educadora, o la assistant si se elige B en el punto 9). También hace falta que pueda decidir quien cumpla `works_with(educadora, true)` o sea Service Admin. Cambia la regla de la tabla `approval_requests`, la función `decide_approval` y la bandeja. Es lo que quedó pendiente en `base-the-team.md` ("se hace con el primer módulo que pida aprobaciones"). Se hace **en cuanto Animals termine**, antes del resto de Digital Devices.
- **La hoja del motor**: un hueco encima para la franja de aprobación, que sirva a cualquier maestro que apruebe algo.
- **"What changed"**: al aprobar, el aparato guarda una copia de las respuestas aprobadas. La ventana compara las de ahora con esa copia.
- **To do**: una fuente nueva (Digital Devices) en `lib/todo/providers.ts`.
- **Tabla propia** del maestro (como `homes`): un aparato por fila, de una persona (educadora o assistant), con `answers`, archivado, estado de aprobación y la copia aprobada. Seguridad con las funciones de The Team (`team_record_access`).
- **Ficha de The Team**: la línea de Digital Devices en "Her records" (hoy "Not built yet") y la casilla en "What do you want to print?". También en la ficha de la assistant.

## Construido (05/12/2026), sin probar en pantalla
Irene: "ok empiezas a construir todo lo de digital devices?" y "nada, continua". Lo que no contestó se construyó con la propuesta de Claude, y sigue siendo **Opción**: el diseño de partida del punto 10 tal cual, con las declaraciones como casillas; "Delete" solo para lo que nunca se aprobó; las coordinadoras todavía sin su propio Digital Devices.

**Piezas comunes** (sirven para cualquier maestro que apruebe algo):
- **Approvals por relación**: `approval_requests.subject_id` (de quién es el registro). Ve y decide la petición quien tenga la cadena de aprobar (para los aparatos, `MASTER_DATA.THE_TEAM.MANAGE`: el Service Admin) o sea coordinadora de esa persona (`works_with(subject_id, true)`). Cambian la regla de lectura, la de crear y `decide_approval`.
- **Coordinadoras con assistants** (`base-the-team.md`): necesario para que la coordinadora apruebe los aparatos de una assistant.
- **Tipo "Tick to agree"** y **listas con aprobación** en el motor (`base-formularios.md`).

**Digital Devices**:
- Tabla `digital_devices`: un aparato por fila, de una educadora (también relief) o una assistant (`person_id`), con `answers`, archivado con motivo y quién, el estado de aprobación, la última aprobación (quién, cuándo, Conditions of use) y la copia de las respuestas aprobadas.
- La base de datos guarda la aprobación: nadie la cambia a mano. Al guardar, la app llama a `submit_digital_device`: si guarda la propia persona, va a Approvals (**Waiting**); si guarda su coordinadora o el Service Admin, queda aprobado con su nombre (**Save and approve**). Si las respuestas vuelven a ser las aprobadas, sigue Approved sin mandar nada. Al decidir en Approvals, un trigger pasa la decisión al aparato; al aprobar, el comentario es la **Conditions of use**.
- Cambiar las respuestas sin mandarlas (por ejemplo, desde fuera de la app) deja el aparato sin estado ("Not sent"): ya no es lo aprobado.
- Archivar pide el motivo (Lost or stolen, Replaced, Sold or given away, No longer used for the service, Other) y guarda quién y cuándo. Si esperaba aprobación, la petición se retira. Restore lo devuelve con su última aprobación. Lo que se aprobó alguna vez no se puede borrar.
- Pantallas: `/master-data/digital-devices` (los suyos), `/master-data/the-team/<persona>/digital-devices` (desde su ficha, en "Her records"; también en la ficha de la assistant) y `/master-data/digital-devices/open/<aparato>` (el enlace "Open" de Approvals, que lleva a la lista correcta con el aparato abierto).
- La lista común con la columna **Approval** (el estado y debajo quién y cuándo, o "Since…") y, en Archived, la columna **Ended** (motivo, quién y cuándo). Encima de la hoja, la franja (verde, azul, naranja o roja). Si espera y quien mira puede decidir, debajo de la franja: "What changed since it was approved", Conditions of use, comentario y Approve / Request changes / Reject.
- Impresión: la hoja lleva arriba Approved by, Conditions of use y Review; y entra en "Print / Download PDF" de la ficha.
- **To do**: la persona ve sus aparatos con Changes requested o Rejected (botón Fix). Sus coordinadoras y el Service Admin ven en rojo un aparato archivado como **Lost or stolen** durante 14 días (Opción). Lo que espera ya sale en la fila de Approvals.
- **Informe** "Digital devices" en Reports (punto 11), con `REPORTS.VIEW.DIGITAL_DEVICES`.
- Formulario de partida `digital_devices` en `lib/forms/kinds.ts` (punto 10), con "the service" en lugar del nombre de Koolanga.

- **Review en Approvals abre la hoja del aparato** (**Decidido**, Irene, 05/12/2026: "la coordinadora recibe la alerta y se le abre esto… no sirve para nada. Tendrá que ver lo que ha dado de alta la educadora… se tendría que abrir directamente la pantalla [del aparato]"). Review lleva a la hoja del aparato, con la franja y la ventana para decidir encima; ya no abre la ventanita genérica de la bandeja. Pieza común: un tipo de aprobación con `decidesOnRecord` en `lib/approvals/kinds.ts` hace lo mismo. Los tipos sin pantalla propia siguen con la ventanita. En Decided, pulsar una fila sigue abriendo la ventanita con la decisión y el enlace Open.

**Lo que falta o queda abierto**:
- **La educadora no ve los aparatos de su assistant**. **Decidido** (Irene, 05/12/2026): "la educadora no ve los aparatos de su asistenta". No hace falta regla nueva. Tampoco la assistant ve los de su educadora (ver `base-the-team.md`, 05/12/2026).
- Las Conditions of use solo se escriben al aprobar desde la ventana de decidir. Con "Save and approve" se quedan las que había.
- Si una coordinadora aprueba dejando vacías las Conditions of use, se quedan las anteriores.

## Preguntas abiertas para Irene
1. ~~Solo registro de autorizados~~: **Decidido** el 05/12/2026 (punto 10).
2. El diseño de partida nuevo, para la ley de WA (punto 10).
3. Retirar la autorización: motivo al archivar, guardar 3 años, borrar solo lo nunca aprobado (punto 10).
4. Coordinadoras: ¿tienen también su Digital Devices? (punto 10).
5. Aparatos de la assistant: ¿quién los aprueba (A o B) y la educadora los ve? (punto 9).

## Pendiente
- Las preguntas abiertas.
- Ejecutar el SQL del 05/12/2026 (en el chat) y probar en pantalla: alta y "Waiting" como educadora; decidir como coordinadora y como Service Admin; "Save and approve"; archivar con motivo; el informe; el To do.
- El boceto ya enseña el punto 10 (05/12/2026): diseño nuevo en `#add`, Conditions of use en `#review`, `#sheet` y `#paper`, la vista nueva `#archive` (motivo al archivar) y la columna Ended en `#archived`. Los ejemplos ya no tienen la tablet de la familia. Lo que es Opción en el punto 10 sigue siendo Opción.
- Al terminar Animals: el cambio de Approvals. Después, Digital Devices (un maestro cada vez).

## Qué se probó (05/12/2026)
- El boceto se abrió en el navegador a 1536 × 864, sin errores en la consola. Se miraron las vistas `#list`, `#add`, `#review`, `#changes`, `#file`, `#todo`, `#paper`, `#inbox` y `#her`. Las demás (`#sheet`, `#archived`, `#assistant`, `#relief`, `#print`) usan las mismas piezas y no se miraron una a una.
- No se tocó código de la app, ni el menú, ni la base de datos.
- Punto 10 (05/12/2026): se leyó el texto de la Parte 6A en la ley consolidada de WA (legislation.wa.gov.au), la página del regulador de WA (fecha 1/11/2026), la ficha de ACECQA para FDC y sus dos plantillas, y la regulación 179A en la versión de Queensland. No se pudo abrir la versión de NSW (bloqueo anti-robots). No es asesoría legal: conviene que el servicio lo confirme con el ECRU si hay dudas.
- Boceto de Reports (05/12/2026): `#report` y `#report-coordinator` mirados a 1536 × 864, sin errores en la consola. La tabla cabe sin cortarse. La coordinadora ve solo a sus educadoras (5 aparatos). No se tocaron las otras vistas de ese boceto.
- **Construcción (05/12/2026)**: `npm run typecheck` y `npm run lint` sin errores. Irene ejecutó el SQL el mismo día.
- **Probado en pantalla como coordinadora (Helen, 05/12/2026), en la ficha de Adriana**, con un aparato de prueba "Test iPad (Claude)" (se queda en los datos de prueba; se puede archivar):
  - "Her records" enseña Digital Devices con "No devices yet" y abre la lista.
  - Add device: el botón dice "Save and approve". Sin "Where do they go?" no guarda, y sin marcar las declaraciones tampoco.
  - Al guardar: "Added and approved." y en la lista "Approved · Helen · 05/12/2026". La hoja enseña la franja verde y las cuatro declaraciones marcadas.
  - Edit sin cambios: "Nothing changed: it stays approved." Con un cambio: "Saved and approved."
  - Archive pide el motivo (Archive no se activa sin él). En Archived sale la columna Ended ("Lost or stolen · Helen · 05/12/2026") y el menú solo ofrece Restore (no Delete, porque se aprobó).
  - To do: fila roja "Device lost or stolen · Test iPad (Claude) · Adriana"; su Open abre el aparato. Al hacer Restore, la fila desaparece y el aparato vuelve como Approved.
  - Reports → Digital devices: "Covers: Your educators only", la fila con Type, Supplied or authorised?, Where do they go?, Approved by Helen, fechas y "Archived · Lost or stolen".
  - Approvals abre bien con la regla nueva.
  - Arreglado al probar: el aviso de una casilla sin marcar decía "Answer…" y ahora dice "Tick…"; y un aparato archivado abierto desde un enlace pone la lista en Archived.
- **Probado con un aparato enviado por Adriana ("Phone", Irene lo dio de alta como Adriana, 05/12/2026)**, como Helen:
  - Sale en la bandeja de Helen ("Phone · Digital device · Adriana"), que no tiene la cadena de aprobar: entra por ser su coordinadora.
  - El enlace del aparato lleva a la lista de Adriana con la hoja abierta: franja azul "Waiting for approval since 05/12/2026" y la ventana para decidir (sin "What changed", porque nunca se aprobó).
  - Request changes sin comentario: "Write a comment for the person who asked."
  - Approve con Conditions of use: "Approved.", la lista pone "Approved · Helen", la franja enseña las Conditions of use, desaparece de "Waiting for you" y sale en Decided.
  - Después del cambio de Review (abrir la hoja directamente): la bandeja carga, pero no había ningún aparato esperando para probar el botón.
- **Segunda ronda (Adriana cambió el número de serie del Phone ya aprobado)**, como Helen:
  - En Approvals, Review es un enlace y abre directamente la hoja del aparato.
  - La franja azul dice además "Approved before by Helen on 05/12/2026: the change is what waits". "What changed" enseña solo el número de serie, con el antiguo tachado y el nuevo. Las Conditions of use vienen ya rellenas con las de la aprobación anterior.
  - Request changes con comentario: la lista pone "Changes requested · Helen" y la franja naranja enseña el comentario y "Fix it with Edit and save".
- **Arreglado al probar** (Irene, 05/12/2026: "cuando la educadora edita un device, esta pantalla se le queda abierta después de dar enviar. Se tiene que cerrar y actualizar la lista"): al guardar un cambio, la ventana se cierra y la lista se actualiza, como al dar de alta. Vale para todas las listas del motor (también Animals). Además, al cerrar un aparato abierto desde un enlace, se quita `?open=` de la dirección, para que al recargar no se vuelva a abrir. Probado como Helen.
- **No probado todavía**: Reject, el To do "Fix" de la educadora (hace falta su sesión) y el "Phone 2" que Adriana dejó esperando.
- **Antes no probado**: el camino de la propia persona (Waiting, la ventana para decidir con "What changed", Request changes y Reject, el To do "Fix"), porque hace falta entrar como la educadora o la assistant. Tampoco la impresión, el Service Admin, la ficha de una assistant ni las pestañas nuevas de "Who works with whom".
- Boceto con el punto 10 (05/12/2026): se dibujaron las 15 vistas sin errores en la consola. Se miraron a 1536 × 864 `#list`, `#add`, `#review`, `#archive`, `#archived` y `#paper`. Las demás usan las mismas piezas y no se miraron una a una.
