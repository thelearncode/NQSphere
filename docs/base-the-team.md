# The Team (Master Data): ficha profesional y relaciones

Creado: 04/12/2026, hilo "Master Data – The Team". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Punto de partida (04/12/2026)
- Ya hecho y probado (ver `base-usuarios-autorizaciones.md`): The Team en `/master-data/the-team` con la lista, "Add person" (nombre, email y rol, con invitación) y la ficha (nombre, teléfono, roles, Resend invitation, Archive/Reactivate). Mismo código que Platform → Users (`components/people/`, `lib/people/`).
- **Decidido** (Irene, 04/12/2026): The Team se amplía desde `app/(app)/master-data/the-team/`, no se rehace. Los datos de más van en una tabla aparte unida a `app_users`; nombre, email y teléfono no se duplican. Primero se habla de los campos y después se construye.
- Orden del hilo (Irene, 04/12/2026): 1) terminar The Team (ficha profesional y relaciones coordinadora–educadoras y assistant–educadora); 2) después los maestros de la educadora (Animals, Transport, Other Adults, Digital Devices…), uno a uno.
- **Decidido** (Irene, 05/12/2026): "vale, solo los bocetos, y a la hora de construir solo cuando el anterior acabe". Los hilos de Animals, Other Adults, Digital Devices y Transport preparan en paralelo solo su propuesta, su boceto y su `base-*.md`. El código se construye de uno en uno: cada maestro empieza cuando el anterior ha terminado. Animals va primero, porque define cómo guarda el motor varios registros por educadora.

## Cómo estaba en `riskcare` (leído por Claude, 04/12/2026)
Los datos de una persona del equipo estaban repartidos en muchas tablas:
- `educators`: nombre, email, teléfono, fecha de entrada (`entered_at`), `qualifications` (texto libre), firma (imagen) y "relief only".
- `staff_settings`: marcas Nominated Supervisor, Educational Leader, Relief only (sin casa propia), Can be relief (tiene casa y cubre a otras) y Assistant; y las casillas de permisos (Create/Edit Educators, See all educators…), que en NQSphere ya son roles y cadenas.
- `residence`: dirección de la casa (Geoscape).
- `educator_emergency_info`: dónde están la habitación de lockdown, el botiquín, la manta ignífuga y el extintor.
- `educator_floor_plan` (plano de la casa, fichero) y `educator_fdc_insurance` (seguro, fichero con fecha de vencimiento).
- `service_documents` + `educator_documents`: el servicio define qué documentos pide a cada rol (obligatorio o no, con caducidad) y cada persona sube los suyos.
- `coordinator_educators`: la coordinadora "master" de cada educadora **y una cadena de aprobación por tipo** (RA, medical plan, growth, updates), con niveles.
- `assistants`: tabla aparte; la assistant se unía a la educadora como "Other Adult". La relief educator también se elegía en Other Adults.
- Modos de Updates y Chat por persona: van con sus módulos, no con The Team.

## Respuesta de Irene a la primera propuesta (04/12/2026)
- "No quiero que asumas que lo que teníamos es lo mejor. Hay que pensar." Pidió un boceto de las pantallas.
- Preguntó si en The Team, al elegir a una persona, se ven más o menos datos según su rol. Respuesta de Claude: sí. La ficha es la misma para todos y enseña unas secciones u otras según el rol (ver el boceto).
- **Decidido**: los documentos son un tema aparte. El servicio pide los documentos que quiera, y la educadora necesita un sitio donde subirlos. En `riskcare` estaban en el menú de su foto, y "no es un buen sitio". **Van en Basic (opción A)**.
- **Decidido**: "relief no es más que una educadora sin casa, pero todo lo demás es igual". No es una relación ni un rol: es una educadora con "no tiene casa propia".
- "La función de visibilidad es solo para el admin del servicio." Claude lo entiende así: ver todo el servicio (`SERVICE.ALL_DATA`) solo lo tiene el Service Admin, y los demás ven según sus relaciones. **Pendiente** de que Irene lo confirme.
- Preguntó qué significan las relaciones. Respuesta de Claude: quién trabaja con quién. La coordinadora tiene a sus educadoras: ve sus niños y sus registros y aprueba lo que envían. La assistant trabaja en casa de una educadora y ve los niños de esa educadora.

## Boceto (04/12/2026)
**Estado: Opción.** `docs/mockups/koolanga-the-team.html` (http://localhost:4317/koolanga-the-team.html). Abajo a la derecha, un selector de vistas: `#list`, `#educator`, `#relief`, `#coordinator`, `#assistant`, `#edit`, `#documents` y `#my-documents`.
- **The Team** (vista del Service Admin): Needs you (educadora sin coordinadora, documento que falta, invitación no aceptada); buscador, filtro por rol, Active/Archived y "Add person". Columnas: nombre, rol, "Works with" (su coordinadora y su assistant, o cuántas educadoras tiene), documentos y estado.
- **Ficha, la misma para todos**. Las secciones salen según el rol:
  - Educadora: Professional details, Home and care, Her records (Children, Animals, Transport, Digital Devices y Other Adults, con números), Her team (su coordinadora y sus assistants), Documents y Role.
  - Educadora sin casa: lo mismo, pero en Home and care solo dice "No" y no tiene los registros de la casa (Animals y Other Adults). Tampoco se le pide el seguro.
  - Coordinadora: Professional details, Documents, Her educators y Role.
  - Assistant: Professional details, Documents, Works with (sus educadoras) y Role.
- **Edit** abre la hoja "Team Member Registration Form" con Print / Download PDF: 1 The person, 2 Work, 3 Emergency contact y 4 Home and care (solo educadoras).
- **Documents** (Service Admin): "What we ask for", con qué documento, a quién se pide, si es obligatorio y cada cuánto caduca, más "Ask for a document". Pestañas "To check" y "By person" (sin dibujar).
- **My Documents** (educadora): lo que le pide el servicio, con su estado y un botón Upload o Replace; abajo, "Upload a document" para otros papeles.
- **Cambios respecto a la primera propuesta**, pensados de nuevo y no copiados de `riskcare`:
  - **Nuevos**: contacto de emergencia de la persona (a quién llamar si a la educadora le pasa algo mientras está sola con los niños), y días y horas de cuidado (para el calendario y la asistencia del día).
  - **Fuera de The Team**: los sitios de emergencia de la casa (lockdown room, botiquín, extintor) y el plano. Son parte del plan de emergencia y van con Emergency (Safety). El seguro es un documento más.
  - La qualification se elige entre cuatro niveles (Working towards Cert III, Certificate III, Diploma, Bachelor or higher), no en texto libre: así se puede contar y filtrar.
  - Relief deja de ser un tipo de relación.
- **Idea de Irene (04/12/2026)**: "¿esto tiene sentido aquí o mejor en un maestro, igual que tenemos animales, que haya una home con detalles?". **Opción** de Claude: sí, un maestro **Home** en Master Data, junto a Animals y Transport, en lugar de la sección "Home and care" de la ficha.
  - Lleva la dirección, los sitios de emergencia (lockdown room, botiquín, manta ignífuga, extintor, punto de encuentro) y el plano.
  - Lo rellena la educadora, que es quien sabe dónde está cada cosa. La coordinadora lo ve desde la ficha, en "Her records".
  - Lo leen Emergency, las RA de "Your home", Home Assessments y Change at the Residence. Así hay un solo sitio para la casa.
  - En la ficha de The Team quedan solo "¿cuida niños en su casa?" (si es No, no hay Home), y los días y horas de cuidado.
  - Pendiente: qué campos lleva y si el servicio los puede cambiar (como Animals con Forms).
  - **Decidido** (Irene, 04/12/2026): "no quiero nada fijo". Los campos de My Home y de la ficha profesional de The Team los define cada servicio con un motor de formularios. Se hace antes de seguir con The Team. Propuesta del motor en `base-formularios.md`, apartado "NQSphere: un solo motor de campos por servicio".
  - **Hecho** (Irene, 04/12/2026: "añade también el de home"): entrada **My Home** en Master Data, después de Parents y antes de Animals (`/master-data/my-home`, cadena `MASTER_DATA.MY_HOME`, módulo Basic, en el paquete de Educator). Hasta que se construya, abre "not built yet". Se llama "My Home" y no "Home" porque Home ya es el inicio (**Opción**; el nombre se cambia en una línea de `lib/menu/definition.ts`). La coordinadora no la tiene en el menú: verá la casa desde la ficha de la educadora, como Animals. SQL dado en el chat.
- **Menús de documentos** (comprobado por Claude, 04/12/2026): My Documents (`/people/my-documents`, `PEOPLE.MY_DOCUMENTS`) y Documents (`/people/documents`, `PEOPLE.DOCUMENTS`) ya están en `lib/menu/definition.ts`, en el bloque People. Hoy abren la página "not built yet". **Pendiente** al construirlos: pasar sus dos cadenas del módulo People a Basic (SQL en `authorizations.module_code`), porque se decidió la opción A.
- **Por decidir** (Pendiente): si un documento subido lo revisa alguien ("Koolanga is checking it" en el boceto) y quién; y dónde va My Documents en el menú (hoy está en People, pero el módulo pasa a ser Basic).

## Construido con el motor de formularios (04/12/2026), sin probar con datos
Pedido de Irene (04/12/2026): "haz el motor, seguimos con The Team, My Home y cada maestro, dejando padres y niños para el final". El motor está en `base-formularios.md`, "NQSphere: un solo motor de campos por servicio".
- **Ficha de The Team** (`/master-data/the-team/<id>`): debajo de Roles, la hoja **Team Member Registration Form** (Professional details), con Edit (el Print se quitó el 05/12/2026: ver abajo). Las respuestas van en `team_profiles.answers`. Irene (Platform → Users) no la ve: son datos del servicio.
- **Diseño de partida** (Opción; cada servicio lo cambia en Forms): 1 Work (start date, qualification en cuatro niveles, responsibilities: Nominated Supervisor y Educational Leader), 2 The person (date of birth), 3 Emergency contact (nombre, relación, teléfono), 4 Care, solo para el rol Educator (Relief educator, días y horas de cuidado).
  - **Qualification** (Irene, 05/12/2026: "no me interesa qualifications de esta manera; cuando hagamos cursos y training habrá una lista gigante"). **Opción** de Claude: quitar la pregunta de cuatro niveles del diseño de partida. Cuando se construya Training, los cursos que son una titulación (Cert III, Diploma, Bachelor) llevan un nivel, y el nivel de cada persona sale de su training: completado = ese nivel; en curso = "Working towards". En la ficha se ve sin poder editarlo, y sirve para lo que pide la normativa: educadora con Cert III o estudiándolo, coordinadora con Diploma. Así no se escribe dos veces. Mientras tanto, la prueba es el documento "Qualification certificate". **Decidido** (Irene, 05/12/2026: "bueno, vamos a dejarlo por ahora"): la pregunta se queda como está; se vuelve a mirar al hacer Training.
- **Preguntas del sistema** (con candado): start date, date of birth y "Relief educator (no home of their own)". La última decide si la educadora tiene casa.
- **Decidido** (Irene, 04/12/2026): "esto es un family day care service, las educadoras cuidan niños por defecto en su casa, lo raro es una relief educator; debería cambiarse el enfoque". La pregunta ya no es "¿cuida niños en su casa?" sino "Relief educator (no home of their own)", no obligatoria: sin contestar o No = tiene casa. Días y horas de cuidado salen siempre para las educadoras.
- **Home**: en la ficha de una educadora sale el enlace "Home Registration Form" (`/master-data/the-team/<id>/home`), salvo que sea relief (Yes).
- **My Home** (`/master-data/my-home`): la misma hoja, de la educadora. Diseño de partida (Opción): 1 The home (dirección con Geoscape, tipo de casa, habitaciones de cuidado), 2 Emergency (lockdown room, botiquín, manta ignífuga, extintor, fecha de prueba de las alarmas, punto de encuentro, plano obligatorio), 3 Water and outdoors (piscina, certificado de la valla si hay piscina, zona de juego). La dirección es pregunta del sistema. Si su ficha dice que es relief, se lo avisa.
- **Quién cambia qué** (Opción, la base de datos lo comprueba igual):
  - Professional details: solo quien tiene `MASTER_DATA.THE_TEAM.MANAGE`. La persona ve la suya (la regla lo permite; la pantalla para ella aún no existe).
  - Home: la educadora (`MASTER_DATA.MY_HOME`) y quien tiene `MASTER_DATA.THE_TEAM.MANAGE`. Con solo `MASTER_DATA.THE_TEAM` se ve.
- **Decidido** (Irene, 04/12/2026): "al igual que el admin y coordinador no tiene el menú My Home (que es muy particular de la educadora), creo que deberíamos quitar también Animals, Transport y Adults de su menú, y verlo dentro de la ficha de la educadora, como están viendo My Home". Las entradas de Master Data de la educadora son para **lo suyo**; el admin y la coordinadora lo ven desde la ficha de cada educadora (con `MASTER_DATA.THE_TEAM`), igual que Home. **Decidido** (Irene, 04/12/2026: "mete también Digital Devices"): Digital Devices va igual. **Hecho por Irene** (05/12/2026): quitar las cadenas de Animals, Transport, Other Adults y Digital Devices a Service Admin y Coordinator (Platform → Roles and Authorizations).
- **Decidido** (Irene, 04/12/2026): "en la impresión se puede querer imprimir lo básico, o cualquiera de estos menús que estamos metiendo dentro ahora". Desde la ficha se elige qué imprimir: la ficha profesional y cualquiera de sus registros (Home y, cuando existan, Animals, Transport, Other Adults y Digital Devices), en un solo documento.
  - **Decidido y hecho** (Irene, 05/12/2026: "el de arriba es suficiente y si solo quiere el registration form, seleccionará solo el primero"): en la ficha de The Team, la hoja Professional details ya no tiene su propio Print / Download PDF; queda solo el de arriba, con la casilla "Professional details". Edit se queda. En My profile, la hoja sigue con su Print (allí no hay otro). Código: `noPrint` en `FormSheet`. Probado en pantalla (Adriana, como Service Admin): un solo botón Print, y su ventana con las cuatro casillas.
- **Hecho** (04/12/2026): en la ficha, el bloque "Home" pasa a llamarse **"Her records"**. Irene (04/12/2026): "me gustaría ver ya en la ficha de la educadora las secciones para todo esto que hemos metido ahora, aunque no haga nada hasta que lo diseñemos". Sale en toda persona con el rol Educator, con cinco líneas: Home Registration Form (abre su casa), Animals, Transport, Other Adults y Digital Devices (estas cuatro sin enlace, con "Not built yet" hasta construir cada maestro). **Opción** de Claude: a una relief no le salen Home, Animals ni Other Adults (son de la casa); sí Transport y Digital Devices.
- **Sigue pendiente**: documentos (hilo propio) y la regla del último Service Admin. Las relaciones y la visibilidad están construidas (ver "Relaciones y visibilidad: construido", 05/12/2026).

## Enlaces de la educadora a Care, Risk Assessments y SAFE care (16/12/2026, hilo "Care – SAFE care")
- **Decidido** (Irene, 16/12/2026): en la ficha de la educadora hacen falta los enlaces a **sus** Medical Conditions, Support Plans, Parent Requirements, Court Order, Risk Assessments y **SAFE care**. La coordinadora entra a SAFE care desde la ficha de la educadora.
- **Decidido** (Irene, 16/12/2026: "tiene que estar también medication, daily routine, weekly menu y de safety todo… pon todos los botones ya aunque no estén construidos"): van **todos** los menús de Care y de Safety, además de SAFE care.
- **Decidido** (Irene, 16/12/2026: "como coordinador si entro en esos menús, veo todos"): desde el menú se ve a todas sus educadoras; desde la ficha, solo a esa.
- **Construido** (16/12/2026): los botones y el filtro `?educator=<id>` en Medical Conditions, Support Plans, Parent Requirements, Court Order, Medication, Daily Routine y Weekly Menu. El filtro enseña los niños que esa educadora cuida hoy o desde una fecha posterior ("Cared for by"). Encima del menú filtrado salen su nombre, "Her file", "All educators" y los botones.
- **Decidido** (Irene, 16/12/2026: "sí, solo esa fila") y **construido**: en las pantallas filtradas sale **solo la fila del menú abierto** (Care o Safety). Las tres filas, solo en la ficha.
- Cómo quedan en la ficha: ver "Diseño de la ficha".

## Propuesta de Claude (04/12/2026)

**Estado: Opción.** Para hablar con Irene antes de construir. Lo cambiado después de la respuesta de Irene está en el apartado "Boceto".

### 1. Ficha profesional: qué va en The Team y qué no
Una tabla nueva `team_profiles`, una fila por persona del equipo, unida a `app_users`.

**Professional details** (todas las personas del equipo):
- Start date (fecha de entrada en el servicio).
- Date of birth. La normativa pide un registro de educadoras, coordinadoras y assistants con estos datos (de memoria, Reg 153 de las National Regulations; conviene comprobarlo).
- Qualification: texto corto (por ejemplo "Diploma of Early Childhood Education and Care"). Las pruebas van como documentos.
- Responsibilities: Nominated Supervisor y Educational Leader. Son marcas, no roles: no abren menús.

**Home** (solo educadoras):
- Relief only (sin casa propia) o Can relieve other educators.
- Dirección de la casa, con Geoscape (`AddressFields`, ya existe). Si es Relief only, no se pide.
- Emergency info de la casa: lockdown room, botiquín, manta ignífuga y extintor. Emergency la leerá de aquí.
- El plano y el seguro FDC van como documentos (el seguro caduca).

**Se queda fuera de The Team** (lo pone su módulo cuando se haga): Training y Growth (People), la firma (cuando el primer módulo firme algo), los modos de Updates y Chat (Comunicación). Animals, Transport, Other Adults y Digital Devices son sus propios maestros; desde la ficha de la educadora solo habrá enlaces a los suyos.

**Pendiente de Irene: documentos.** En `riskcare` estaban en People (My Documents / Documents) y el menú nuevo también los tiene en People, que es un módulo que se factura aparte.
- Opción A, **documentos en Basic** (en The Team y en My Documents): todos los servicios controlan lo mínimo legal (WWC, primeros auxilios, seguro) y To do avisa de lo que caduca. Contra: My Documents y Documents pasan de People a Basic.
- Opción B, **documentos en People**: la ficha enseña la pestaña solo si el servicio tiene People. Contra: un servicio solo con Basic no controla los WWC de su equipo.
- Claude recomienda A.

### 2. Relaciones: una sola tabla
Una tabla `team_links`: servicio, tipo, la persona que acompaña, la educadora, desde y hasta (fechas opcionales, como las excepciones). Tres tipos:
- **coordinator**: la coordinadora de la educadora. **Una sola** a la vez por educadora.
- **assistant**: la assistant de la educadora. Una assistant puede estar con varias educadoras y una educadora tener varias.
- **relief**: la relief educator que cubre a la educadora (con fechas si es una sustitución).

Quién las pone: quien tiene `MASTER_DATA.THE_TEAM.MANAGE`, en la ficha de la educadora ("Coordinator", "Assistants", "Relief educators"). En la ficha de la coordinadora se ve la lista de sus educadoras. Más adelante, My Team (People) podrá dejar que la educadora proponga su assistant y la coordinadora lo apruebe, con esta misma tabla.

Sin cadenas por tipo ni niveles (lo que tenía `riskcare`): Approvals ya decidió un solo nivel. Con la relación, "quien decide" se afina a "la coordinadora de esa educadora".

Nuevo aviso en To do (para quien gestiona The Team): "Educator without a coordinator".

### 3. Qué datos ve cada uno (la idea abierta)
- Una función en la base de datos, `visible_educators()`: las educadoras cuyos datos puedo ver.
  - Educadora: ella misma.
  - Coordinadora: sus educadoras (tipo coordinator).
  - Assistant y relief: las educadoras con las que está, dentro de sus fechas.
  - Con la cadena `SERVICE.ALL_DATA`: todas las del servicio. Una sola cadena para toda la app; Irene la da al Service Admin en Roles.
- Después, con Children, `visible_children()` = los niños de esas educadoras (y para el padre, sus hijos). Todas las reglas (RLS) de los módulos llaman a estas funciones; ningún menú lo programa por su cuenta.
- Pros: un solo sitio; un módulo nuevo solo llama a la función; cambiar una relación cambia lo que se ve en toda la app a la vez.
- Contras: un módulo con una regla más fina (por ejemplo, Child Safety Concern, confidencial) añade su propia condición encima; y una coordinadora sin educadoras asignadas no ve nada (por eso el aviso de To do).

### 4. El Service Admin puede dar cualquier rol de equipo, también Service Admin
- Claude recomienda **sí** (un servicio necesita un segundo admin para vacaciones o bajas), con una regla más: **el último Service Admin activo de un servicio no se puede archivar ni perder el rol**. Así ningún servicio se queda sin admin. Todo queda en el historial de autorizaciones.

### 5. Pantalla
- La ficha (`/master-data/the-team/<id>`) crece por secciones: Details (lo de hoy), Professional, Home (solo educadoras), Team (relaciones), Roles y Status.
- **Formato**: los otros maestros usan la hoja de papel con Print / Download PDF ("Registration Form"). Propuesta: lo profesional y la casa en una hoja "Team Member Registration Form"; roles y estado siguen como paneles.
- La lista de The Team añade la columna Coordinator (para educadoras) y un filtro por rol.
- La educadora ve su ficha en My profile, solo lectura. Los cambios de dirección irán por "Change at the Residence" (Safety) cuando se haga.

### Respuestas de Irene (04/12/2026)
**Decidido** (Irene, 04/12/2026), una por una:
1. **Coordinadoras**: una educadora puede tener **varias coordinadoras**, y cualquiera de ellas puede aprobar lo suyo ("hay varias coordinadoras, y podría aprobar una u otra en función de la carga de trabajo").
2. **Assistants**: una assistant puede estar con varias educadoras y una educadora puede tener varias assistants.
3. **Relief**: "es como una sustituta de la educadora; en lugar de estar ella está la relief". La relación lleva inicio y fin, pero el fin es opcional: "como suele repetirse el soporte, no pondría una fecha de fin cercana, y así puede verlo siempre". Sin fin = sin caducidad.
4. **Quién pone las relaciones**: el Service Admin. Una educadora puede estar con varias coordinadoras, y hace falta poder asignar de golpe (por ejemplo, todas las educadoras a todas las coordinadoras).
5. **Aviso en To do** "Educator without a coordinator" para el Service Admin: sí.
6. **Visibilidad**: como propuso Claude. Ver todo el servicio solo el Service Admin; educadora, lo suyo; coordinadora, sus educadoras y sus niños; assistant y relief, las educadoras con las que están (la relief, dentro de sus fechas).
7. **Service Admin puede dar el rol Service Admin**: sí ("no será habitual"), con la regla de que el último Service Admin activo no se archiva ni pierde el rol.
8. **Ficha profesional**: la rellena el Service Admin o la propia persona (educadora, coordinadora…). Y también **las coordinadoras, la de sus educadoras** (Irene, 04/12/2026).
   - **Decidido** (Irene, 04/12/2026: "basta la relación"): quién edita la ficha de una persona, **sin cadena nueva**.
     - El Service Admin, con `MASTER_DATA.THE_TEAM.MANAGE`: la de todo el equipo (como hoy).
     - La propia persona: la suya.
     - La coordinadora: la de **sus** educadoras (tipo coordinator en `team_links`), siempre. No edita a educadoras que no son suyas ni a otras coordinadoras. Ningún servicio lo puede quitar (se descartó la cadena `MASTER_DATA.THE_TEAM.EDIT_LINKED`).
   - **Decidido** (Irene, 04/12/2026: "sí, la misma"): la misma regla para My Home y los demás registros de "Her records" (Animals, Transport, Other Adults, Digital Devices). La educadora edita los suyos; su coordinadora, los de sus educadoras; el Service Admin, todos. Una sola regla en un solo sitio (`lib/forms/records.ts` y la RLS de cada tabla).
   - **Hecho** (05/12/2026) con las relaciones: ver "Relaciones y visibilidad: construido".
9. **La persona ve su ficha** en My profile, con la misma hoja.
10. **Lista de The Team**: Irene no lo entendió; Claude lo explicó en el chat. **Decidido** (Irene, 05/12/2026):
   - Columna "Works with" en la lista: no ("no me hace falta").
   - Filtro por rol: ya existe en la lista (filtro de la columna Roles).
   - Aviso "X educators without a coordinator": Irene prefiere "que esa educadora tenga alguna marca en la lista". **Opción** de Claude: sí; una marca naranja "No coordinator" junto al rol Educator, en la fila de cada educadora sin coordinadora. El total ya sale en To do. **Decidido** (Irene, 05/12/2026: "sí, ponla") y **Hecho**: etiqueta naranja "No coordinator" en la columna **Status** de la lista de The Team (Irene, 05/12/2026: en Roles "es muy confuso, parece que hablas de su rol"), en cada educadora no archivada sin coordinadora (`UserRow.warnings`).
11. **Documentos subidos**: se tienen que confirmar. Lo puede hacer **cualquier coordinadora que tenga a esa educadora** (y el Service Admin). Va al hilo de Documents.
12. **My Documents** pasa a Master Data. **Hecho** (04/12/2026): la entrada está en Master Data, después de My Home (`/master-data/my-documents`, abre "not built yet"). Su cadena sigue llamándose `PEOPLE.MY_DOCUMENTS` hasta el hilo de Documents; el SQL que la pasa a Basic se dio en el chat.
13. **Documents** tiene **hilo propio** ("Master Data – Documents").

## Relaciones y visibilidad: construido (05/12/2026), sin probar con datos
Pedido de Irene (05/12/2026): "sí, constrúyelas", con sus respuestas 1 a 8 de arriba. SQL dado en el chat.
- **Tabla `team_links`**: servicio, tipo (`coordinator`, `assistant`, `relief`), la persona que trabaja con la educadora (`member_id`), la educadora (`educator_id`), desde y hasta. Una fila por pareja y tipo.
  - Solo la relief lleva fechas: desde obligatorio, hasta opcional (sin fin = siempre). Coordinadora y assistant, sin fechas.
  - Un trigger comprueba que las dos personas son del servicio, que la educadora tiene el rol Educator y que la otra tiene el rol del tipo (Coordinator, Assistant o Educator para la relief).
  - Quitar una relación la borra (sin historial). **Opción**: si un día hace falta saber quién fue coordinadora de quién, se cambia por "hasta hoy".
- **Quién las pone**: quien tiene `MASTER_DATA.THE_TEAM.MANAGE` (Service Admin).
  - En la ficha de la educadora, sección **Her team**: Coordinators, Assistants y Relief educators, con Add y la cruz para quitar. Sin coordinadora sale "No coordinator yet".
    - **Corregido** (06/12/2026; Irene: "me salen los nombres de las educadoras que hay, aunque no tengan el check de relief"): en Relief educators solo salen las educadoras con "Relief educator (no home of their own)" marcado en su ficha profesional. Al guardar se comprueba lo mismo (`lib/team/actions.ts`). La base de datos todavía no lo comprueba (el trigger solo mira el rol Educator).
  - ~~En la lista de The Team, botón **Assign**~~ (ventana con dos listas): sustituida el 05/12/2026 por la página "Who works with whom" (ver abajo).
  - En la ficha de una coordinadora, una assistant o una relief, sección **Works with**: sus educadoras. **Hecho** (05/12/2026; Irene: "desde la coordinadora debo poder también"): se cambia también desde aquí, con Add y la cruz, igual que en Her team. Es el mismo componente para los dos lados (`components/team/her-team.tsx`, `TeamLinks`).
  - Irene (05/12/2026), sobre la ventana Assign: "no me gusta mucho; si tenemos 10 coordinadoras y 100 educadoras tendremos que tirar de scroll mucho". **Opción** de Claude, con boceto `docs/mockups/nqsphere-team-links.html`: en lugar de la ventana, una página **"Who works with whom"** que se abre desde The Team.
    - Una tabla: una fila por educadora y una columna por coordinadora (pestaña Assistants para las assistants). Se marca o se desmarca la casilla y se guarda al momento, con "Undo".
    - Buscador (nombre o suburb), filtro "Without a coordinator" y filtro "Of <coordinadora>".
    - En cada columna, "All shown": une a esa coordinadora con todas las educadoras que se ven con el filtro puesto.
    - Cabecera y primera columna fijas al hacer scroll. Sirve también para ver de un vistazo quién está con quién.
    - **Decidido** (Irene, 05/12/2026): "ese boceto para asignar me gusta más; pero igual que puedo poner All shown, que haya una para quitarlo todo, y en las filas también: una educadora debe tener un All y se asigna a todas las coordinadoras, y también el quitarlo todo".
    - **Hecho** (05/12/2026): página `/master-data/the-team/links`, botón "Who works with whom" en The Team (solo con `MASTER_DATA.THE_TEAM.MANAGE`). Cada columna tiene "All shown · None" y cada fila "All · None". Se guarda al momento, con Undo. El suburb sale de la dirección de su My Home. La relief no va aquí porque lleva fechas: se pone en Her team. La ventana Assign se ha quitado. Boceto actualizado.
- **Visibilidad** (respuesta 6), funciones de la base de datos que usarán todos los módulos:
  - `works_with(educadora, solo_coordinadora)`: ¿trabajo hoy con esta educadora? Cuenta el rol actual de la persona y las fechas en la zona horaria del servicio.
  - `can_see_team_member(persona)`: ella misma; `SERVICE.ALL_DATA`; `MASTER_DATA.THE_TEAM.MANAGE`; o es su coordinadora (desde el 05/12/2026; antes, cualquier tipo de relación).
  - `can_edit_team_member(persona)`: ella misma; `MASTER_DATA.THE_TEAM.MANAGE`; o es su coordinadora (respuesta 8).
  - `team_record_access(persona)`: `edit`, `view` o nada; la usa la app para enseñar o no el botón Edit.
  - `visible_educators()`: las educadoras que puedo ver. La usarán Children y los demás maestros.
  - `team_profiles` y `homes` usan estas funciones en su RLS. La propia educadora ya no necesita `MASTER_DATA.MY_HOME` para cambiar su casa en la base de datos (la cadena sigue abriendo el menú).
  - Cadena nueva **`SERVICE.ALL_DATA`** (servicio, Basic), dada al Service Admin: ver los datos de todo el servicio. Así se cierra lo "Pendiente" del apartado de la primera respuesta de Irene.
- **Decidido** (Irene, 05/12/2026): "la asistenta no verá datos de la educadora; como mucho verá padres e hijos. Los maestros de la educadora, como Other Adults o Digital Devices, no tiene que verlos. Y la educadora no ve los aparatos de su asistenta". Cambia el "solo ven" de la respuesta 8 (04/12/2026) para la assistant, y el resumen de Other Adults para la assistant (`base-other-adults.md`, respuesta 3).
  - Lo que hay hoy: `can_see_team_member` cuenta cualquier tipo de relación, así que la assistant tiene `view` en la ficha profesional, Home y los maestros de su educadora (de Other Adults, el resumen). En la app no llega porque no tiene The Team, pero la base de datos se lo deja leer.
  - **Decidido** (Irene, 05/12/2026: "nada, como la assistant"): la relief tampoco ve nada de la educadora a la que sustituye.
  - **Construido** (05/12/2026; SQL en el chat, pendiente de ejecutar): `can_see_team_member` cuenta solo la relación de coordinadora (`works_with(persona, true)`). Así la ficha profesional, Home, Documents y todos los maestros dejan de abrirse a la assistant y a la relief, también el resumen de Other Adults. `view` queda solo para quien tiene `SERVICE.ALL_DATA` sin gestionar el equipo. Comentarios del código actualizados.
  - `works_with` (cualquier relación) se queda igual: lo usarán Children y Parents para "padres e hijos". Ojo: `visible_educators()` usa `can_see_team_member`, así que ya no da a la assistant ni a la relief sus educadoras; Children tendrá que usar `works_with`.
  - La educadora no ve nada de su assistant: ya es así hoy (la relación va de la assistant a la educadora, no al revés).
- **Ficha de una persona con la que no trabajo** (por ejemplo, una coordinadora abre a una educadora que no es suya): se ven el nombre, los roles y "Her team", pero no la ficha profesional ni sus registros, con el aviso "You don't work with this person".
- **To do**: "Educator without a coordinator", una fila por educadora (no archivada), en naranja, para quien gestiona The Team; el botón abre su ficha.
- ~~**Pendiente**: que las aprobaciones (Approvals) vayan a "cualquier coordinadora de esa educadora" (respuesta 1)~~. **Construido** (05/12/2026, hilo Digital Devices; SQL en el chat, pendiente de ejecutar): una petición dice de quién es el registro (`approval_requests.subject_id`), y la ve y la decide quien tenga la cadena de aprobar o sea su coordinadora (`works_with(subject_id, true)`). Ver `base-digital-devices.md`, "Construido".
- **Hecho** (05/12/2026) la respuesta 9: en **My profile**, debajo de todo, la hoja **Professional details** de la propia persona, con Edit (la misma hoja de The Team). Solo para personas del equipo (no padres).
- **Hecho** (05/12/2026) la respuesta 7: el Service Admin ya podía dar el rol Service Admin desde la ficha (es un rol de equipo). Nueva regla en la base de datos (trigger `keep_one_service_admin`, SQL en el chat): no se puede quitar el rol Service Admin ni archivar a una persona si es el último Service Admin activo del servicio. La app enseña "A service needs at least one active Service Admin. Give the role to someone else first." La regla vale también para Irene desde Platform.
- **Hecho por Irene** (05/12/2026): quitar a Service Admin y Coordinator las cadenas de Animals, Transport, Other Adults y Digital Devices.
- **Decidido** (Irene, 05/12/2026, hilo Digital Devices): "una coordinadora también debe tener asignados asistentes, no solo educadoras. Si eso no está montado tendremos que hacerlo". Hoy no está: `team_links` siempre une a alguien con una **educadora**.
  - **Opción** de Claude: el tipo `coordinator` de `team_links` vale también cuando la otra persona es **Assistant**. La columna `educator_id` pasa a significar "la persona coordinada" (educadora o assistant). El trigger acepta, en el tipo coordinator, que esa persona tenga el rol Educator o Assistant.
  - Así `works_with(assistant, true)`, `can_see_team_member` y `can_edit_team_member` sirven sin cambios: la coordinadora ve y edita a sus assistants como a sus educadoras, y aprueba lo suyo (Digital Devices).
  - Pantallas: en la ficha de la assistant, "Her team" enseña también **Coordinators**, con Add y la cruz. En la de la coordinadora, "Works with" enseña sus educadoras y sus assistants. En "Who works with whom", una pestaña más: **Coordinators of assistants** (fila = assistant, columna = coordinadora, con All y None).
  - **Construido** (05/12/2026), código y SQL (el SQL del trigger `team_links_guard`, en el chat del hilo Digital Devices, pendiente de ejecutar): todo lo de arriba, más la marca "No coordinator" en la lista de The Team también para las assistants (Irene, 05/12/2026: "que también se vea aquí cuando una asistenta no tiene coordinadora asignada").
  - To do "Assistant without a coordinator", como el de las educadoras: **construido** (Opción de Claude, el mismo aviso para quien gestiona The Team).
  - Efecto a saber: la pantalla Documents y los informes de la coordinadora (misma regla, `peopleICheck`) incluyen ahora también a las assistants que coordina.
  - Alternativa descartada: deducirlo (coordinadora de la assistant = coordinadoras de sus educadoras). Irene quiere asignarlo a mano.

### Preguntas para Irene (actualizadas después del boceto, 04/12/2026)
1. ¿Faltan o sobran campos en la hoja del boceto?
2. ¿Una sola coordinadora por educadora?
3. ¿Ver todo el servicio, solo el Service Admin, y los demás según sus relaciones?
4. ¿El Service Admin puede dar el rol Service Admin, con la regla del último admin?
5. Documentos: ¿alguien revisa lo que sube la educadora? ¿Y dónde va My Documents en el menú?
6. ¿La educadora (o la coordinadora, o la assistant) rellena su propia ficha profesional, o solo quien gestiona The Team? Hoy: solo quien gestiona The Team.
- Contestadas: documentos en Basic (A) y relief = educadora sin casa. Las preguntas 2 a 6 de esta lista, contestadas el 04/12/2026 (ver "Respuestas de Irene" justo encima).

## Diseño de la ficha: plegar y enlaces (16/12/2026, hilo "Master Data – The Team")
- Irene (16/12/2026): "las secciones se deberían poder plegar" (Professional details, Her team, Her records; Documents puede tener 30) y hay que mostrar de forma inteligente todo lo enlazado con ella (Care y Safety). Boceto: `docs/mockups/nqsphere-team-file.html`.
- **Decidido** (Irene, 16/12/2026: "menu safety tiene más opciones, tiene que estar todo. Una vez esté todo, constrúyelo"):
  - Bajo el nombre, **tres filas de botones**: **Her home** (Home, Animals, Other Adults, Transport, Digital Devices), **Care** (Children, SAFE care y todo el menú Care) y **Safety** (todo el menú Safety). Care y Safety salen del menú (`lib/menu/definition.ts`), así que una entrada nueva aparece sola. Sin construir = borde discontinuo. Sustituyen al bloque "Her records".
  - En Her home: número gris = cuántos hay; rojo o ámbar = cuántos caducados o esperando aprobación.
  - Debajo, los **avisos** (documentos caducados o por revisar, fechas de Transport caducadas, pendientes de aprobar, Home sin rellenar).
  - Debajo, **secciones plegables** con resumen en la cabecera: Contact and roles, Professional details, Her team, Works with, Documents y Status. Empiezan plegadas y se quedan como se dejaron, la misma elección para todas las fichas.
  - Documents, al abrirlo, enseña primero lo que pide acción, con "All" al lado.
- **Construido** (16/12/2026): `components/people/educator-buttons.tsx` (las filas; Care y Safety los empezó el hilo "Care – SAFE care"), `file-section.tsx`, `file-notices.tsx`, `person-file.tsx`, `components/documents/person-section.tsx`. Children se abre filtrado por la educadora (`?educator=`). En Platform → Users la ficha no cambia.
- **Pendiente**: números en los botones de Care; SAFE care y los menús de Safety cuando se construyan.

## Alta del equipo antes de invitar y carga masiva (18/12/2026, hilo "Master Data – The Team")
Irene (18/12/2026): "el master admin debería poder dar de alta el equipo para que el servicio ya entre con todo: coordinadores, educadoras, asistentas, relief. Para ambos admin necesitamos una herramienta de carga masiva: un Excel. Aparte de full name, mail y rol, ¿qué otros datos meteríamos? Cuando se está creando ya desde el principio se envía una invitación; yo la pondría dentro del maestro, porque si se envía ahora aún no ha dado tiempo a configurar nada. Una vez está todo, desde dentro, el admin envía la invitación. Y desde fuera, en la lista, se ve el estado y se podría enviar también."

**Estado: Opción** (propuesta de Claude, a confirmar por Irene). Nada de esto está construido ni probado.
- **Dar de alta no envía nada.** Estado nuevo **Not invited** (antes de Invited, Active, Archived). La persona existe, con su rol, sus relaciones y su ficha, pero sin email y sin acceso. La invitación se envía después:
  - desde la ficha de la persona (botón "Send invitation");
  - desde la lista de The Team, con el estado en la columna Status: botón en cada fila y "Send to all shown" (con el filtro Status = Not invited), como el "All shown" de "Who works with whom";
  - **"Add person" solo tiene "Save"** (corregido tras Irene, 18/12/2026: "no se trata de que el servicio esté creado, se trata de que el usuario esté creado"). Nunca envía la invitación; se envía siempre desde la ficha o desde la lista.
  - **Autorizaciones**: sin acceso hasta que la persona abre el enlace (Not invited e Invited no tienen ninguna cadena), así que roles, excepciones y relaciones se ajustan en la ficha con calma antes de enviar.
  - "Resend invitation" sigue igual para Invited. El aviso de To do "Invitation not accepted" cuenta desde que se envía, no desde el alta.
  - Para Service Admin vale lo mismo: Irene puede dejarlo todo cargado y enviar cuando quiera.
- **Construido el paso 1** (18/12/2026; typecheck y lint sin errores; **sin probar** con Supabase, falta el SQL del chat):
  - Estado `not_invited` ("Not invited", gris) en `lib/people/types.ts`. "Add person" (The Team), "Add user" (Platform → Users) y "Add service admin" (página del servicio) usan el mismo formulario (`components/people/add-person-form.tsx`), con solo "Save": crea el login de Supabase sin email (`createUser`, sin confirmar) y la fila en `app_users` con el rol, sin enviar nada (`addPerson`).
  - `sendInvitation` (antes `resendInvitation`): envía el email a un Not invited (primera vez) o a un Invited (otra vez) y pasa a Invited con `invited_at` de ahora. Botón `InvitationButton` ("Send invitation" / "Resend invitation") en la columna de acciones de la lista y en la cabecera de la ficha.
  - Reactivar a alguien que nunca abrió el enlace: vuelve a Not invited si nunca se le envió (el login no tiene `invited_at`), o a Invited si sí.
  - Sin cambios: el aviso de To do "Invitation not accepted" (solo cuenta los Invited), los padres (se invitan desde Parents).
  - **Comprobado** (Irene pegó la función, 18/12/2026): `activate_my_account` solo activa a quien está `invited` (`where … status = 'invited'`), así que un Not invited no se puede activar por error.
  - **Por probar (Irene)**: que Supabase deja invitar a un login creado sin confirmar (si no, plan B: nuestro propio email con Resend).
  - **Todavía no**: "Send to all shown" en la lista (hace más falta con la importación), un aviso en To do "N people not invited yet" y la importación del Excel.
- **Construido el paso 2: la importación del Excel** (18/12/2026; typecheck y lint sin errores; sin SQL nuevo; **sin probar en pantalla**, solo el lector con el Excel de ejemplo de Irene fuera de la app):
  - En The Team (con `MASTER_DATA.THE_TEAM.MANAGE`, solo Service Admin y no Irene): botón **Import from Excel** y, a su lado, el icono **i** (`components/people/import-people.tsx`). La **i** abre "How the Excel works": una lista con cada columna (qué es, si es obligatoria, qué escribir, ejemplo) para el rol elegido y el botón "Download the empty template". La importación tiene cuatro pasos: elegir rol y fichero, vista previa fila a fila, importar por tandas de 10 con progreso, y resumen.
  - Plantilla vacía (`/master-data/the-team/template?role=`): .xlsx con una hoja People (cabeceras con nota, texto para el móvil y los números, fechas dd/mm/yyyy, desplegables de Yes/No y de las preguntas de una sola opción) y una hoja "How to fill it". Las columnas salen del formulario del servicio (`lib/people/import-columns.ts`).
  - Lector (`lib/people/import-read.ts`): reconoce las columnas por su nombre sin mirar mayúsculas ni signos, y por alias ("Registration Date" = start date); las que no conoce se dejan fuera y se dicen. Las fechas valen como fecha de Excel, número de Excel, 31/12/2026 o 2026-12-31. Probado con el Excel de ejemplo (45 filas): lo reconoce entero, sin errores ni avisos. Probado también un ciclo plantilla vacía, fila rellenada, lectura.
  - Errores (la fila no se importa): sin nombre, apellido o email; email no válido, repetido en el fichero o ya existente; un valor que no cuadra con la pregunta (fecha, Yes/No, opción). Avisos (se importa, se dice qué se deja fuera): móvil no válido, dirección que no se puede leer, relief con dirección, coordinadora o educadora que no está en The Team como tal.
  - Qué crea cada fila: la persona como **Not invited** con el rol elegido (mismo `createPerson` que "Add person", en `lib/people/create.ts`), su ficha profesional (`team_profiles`), su My Home (`homes`) con la dirección, y los vínculos de coordinadora (y "Assistant of") con `addLinks`. Nada obligatorio de la hoja impide importar: lo que falta se rellena después.
  - Dirección: se busca en Geoscape con la calle y "suburb state postcode"; si coincide, se guarda verificada; si no, tal como viene.
  - Diseño de partida: nueva sección "Registrations" (solo Educator) con ABN, PRODA ID, CCS Person ID y CRN, ninguno obligatorio (`seed` de `lib/forms/kinds.ts`).
  - Tope: 1000 personas y 900 KB por fichero (el límite de una acción del servidor es 1 MB).
  - **Todavía no**: la carga desde la página del servicio por Irene, y "Send to all shown" (la lista común ya ofrece `selection` y `onShown` para hacerlo).
- **Construido el paso 3: la WWC del Excel en Documents** (18/12/2026; typecheck y lint sin errores; **sin probar** y con SQL por ejecutar):
  - **Cómo** (Opción de Claude, cambia el "documento sin fichero"): una tabla pequeña nueva, `team_document_pending` (persona, tipo de documento, número y caducidad), en lugar de guardar un documento sin fichero en `team_documents`. Así nada de lo que ya existe (estados, "To check", "valid", los informes) tiene que aceptar un documento vacío. La WWC sigue contando como **no entregada** hasta que se sube y se confirma.
  - El Excel tiene dos columnas nuevas, **WWC number** y **WWC expiry date** (también reconoce "WWCC Number" y "WWCC Expiry Date", como el ejemplo de Irene). En la vista previa, si el fichero trae WWC, sale "Which document is the WWC?" con los documentos del servicio (propone el que se llame WWC); "Do not load the WWC" la deja fuera.
  - Al importar, cada persona con WWC recibe su fila en `team_document_pending`. En My Documents y en su ficha de The Team, esa línea sale en **rojo** "Card to upload · number … · valid until …", con el botón "Upload the card". En To do de la persona: "WWC: card to upload" (rojo si es obligatorio).
  - Al subir la tarjeta, la ventana de subida ya trae el número y la caducidad escritos (se pueden corregir) y el documento va a **To check** como cualquier otro; la fila pendiente se borra al subir. Quien revisa lo confirma uno a uno, y ahí se guardan **quién y cuándo** (lo que ya hacía Documents).
  - Sin la tabla (antes de ejecutar el SQL) todo sigue funcionando: simplemente no hay nada pendiente.
  - **Por probar**: que `can_check_documents_of` da permiso al Service Admin sobre una persona recién creada (Not invited), que es lo que usa la importación para guardar la fila.
- **Quién carga el Excel** (**Decidido**, Irene, 18/12/2026: "por ahora que sea el admin del servicio el que lo haga; yo estaría con esa persona"): el Service Admin, desde su The Team. Irene lo acompaña, sin verlo desde su sesión. Así Irene no escribe datos del servicio (ficha profesional, My Home). **Pendiente** para más adelante: que Irene también pueda dar de alta el equipo desde la página del servicio (Platform → Services), con la misma pieza.
- **Carga masiva (Excel)**: botón "Import from Excel" junto a "Add person". Flujo: descargar la plantilla, rellenarla, subirla, ver una vista previa fila a fila (correcta o con error) e importar las correctas. Todo entra como Not invited. Las filas con error no se importan y se explica por qué (email repetido, rol que no existe, fecha mala…). De momento solo crea personas nuevas; no cambia las que ya existen.
- **Ejemplo real de Irene** (18/12/2026, `educadoras-limpio.xlsx`, 45 educadoras, una hoja "Educator Details Report"; los datos no se copian a ningún doc). Columnas: First Name, Surname, Residential Address Line 1, Residential Address Line 2 ("Suburb STATE postcode" en una sola celda, las 45 con ese formato), Mobile, Email, Registration Date, Date of Birth, Abn, Proda Id, WWCC Number, WWCC Expiry Date, CCS Person Id, CRN. Lo que enseña:
  - **No trae rol** (son todas educadoras), ni coordinadora, ni contacto de emergencia, ni qualification, ni días de cuidado.
  - Nombre y apellido **separados** (la app guarda un solo nombre completo).
  - ABN con espacios; el CCS Person Id empieza por cero (hay que tratarlo como texto, no como número); el CRN lleva una letra al final y faltan 17 de 45; faltan 2 móviles y 2 ABN. Las fechas vienen como fecha de Excel.
  - **Opción** de Claude, la importación entiende ese fichero tal cual: reconoce las columnas por su nombre de cabecera (sin importar mayúsculas), ignora las que no conoce, y lo que no trae lo pide en la pantalla de subida (por ejemplo, "Role of everyone in this file: Educator"). La plantilla vacía usa los mismos nombres de columna, para que se pueda copiar y pegar desde un informe como este.
  - "Registration Date" es el **start date** en el servicio (**Decidido**, Irene, 18/12/2026: "es cuando empezaron con nosotros").
- **Columnas de la plantilla**:
  - **El rol no es una columna** (**Decidido**, Irene, 18/12/2026: "cuando haga la carga masiva el admin va a seleccionar qué rol está importando"): al empezar, el admin elige el rol (Educator, Coordinator, Assistant…) y todo el fichero entra con ese rol. Un fichero, un rol. **Opción** de Claude: como el rol se elige primero, la plantilla y la ventana de la "i" se adaptan a él (las columnas de educadora —relief, días de cuidado, dirección de la casa, registros— solo salen con Educator; las secciones por rol del formulario ya funcionan así).
  - Fijas: first name, surname (el nombre completo se compone), email, mobile.
  - Las que salen de **la hoja Team Member Registration Form del propio servicio** (así no hay nada fijo, como pidió Irene el 04/12/2026): con el diseño de partida, start date, date of birth, qualification, Nominated Supervisor, Educational Leader, emergency contact (nombre, relación, teléfono), relief educator, days of care y hours of care. Las preguntas de tipo fichero, firma o dirección no entran.
  - Relaciones: "Coordinator" (email de la coordinadora; varias separadas por coma; vale para educadoras y assistants) y "Assistant of" (email de la educadora). Así el servicio entra sin avisos "No coordinator".
- **Dirección de la casa: sí va en el Excel** (Irene, 18/12/2026: "la dirección debería poderse meter directamente en My Home; los servicios pueden tener cientos de educadoras, no se va a meter luego"). **Opción** de Claude: como el ejemplo de Irene: "Residential Address Line 1" (calle) y "Residential Address Line 2" (suburb, state y postcode en una celda; la app lo separa), para cada educadora que no sea relief. La importación crea su My Home con la dirección. Al importar, la app busca cada dirección en Geoscape: si hay una coincidencia clara se guarda verificada; si no, se guarda tal como viene (como el "a mano" de hoy) y la vista previa la marca "Not matched". Una llamada a Geoscape por educadora (cuenta para su cuota); se hace por tandas. Los sitios de emergencia, el plano y el resto de My Home siguen siendo de la educadora.
- **Fuera de la plantilla**: los ficheros de los documentos (la tarjeta de la WWC, primeros auxilios: son del hilo Documents); la relief con fechas (se pone en "Her team"); los padres (van en Parents con sus hijos; el mismo importador se puede reutilizar allí).
- **Por comprobar al construir** (de memoria, sin probar): hoy `app_users.id` es el del login de Supabase, que se crea al invitar. Para dar de alta sin enviar hay que crear el login sin email y enviar la invitación después; hay que probar que Supabase deja invitar a un login ya creado. Si no, plan B: enviar nuestro propio email con Resend. También: el SMTP de Supabase limita los emails por hora (de memoria, 30 por defecto); habrá que subirlo para invitar a un equipo grande de una vez. Hace falta SQL (estado nuevo en `app_users`), que irá en el chat.
- **Campos nuevos en la hoja del equipo, como plantilla básica de cualquier servicio** (Irene, 18/12/2026: "ABN, PRODA ID, WWC number, WWC expiry date, CCS person ID, CRN"). **Opción** de Claude: sección nueva "Registrations" en el diseño de partida (`seed` de `TEAM_MEMBER` en `lib/forms/kinds.ts`), solo para el rol Educator: ABN, PRODA ID, CCS Person ID y CRN (texto corto). La WWC **no** va aquí (ver "WWC" abajo). Ninguno obligatorio (si lo fuera, una fila del Excel sin ese dato no se podría completar); lo que falta se avisa en la ficha. Salen solos en la plantilla del Excel.
  - **Cada servicio tiene el suyo** (Irene, 18/12/2026: "se tiene que añadir a la ficha template que yo pasaré a todos los servicios; cada servicio tiene el suyo"). Ciclo de `base-formularios.md`: Irene diseña la base en Platform → Forms → Duplicate for a service → la copia nace Assigned (Irene la adapta) → Publish → desde ahí la edita el Service Admin y ya **no recibe** los cambios de la base. Por eso los cuatro campos van en la base de Irene (y en el diseño de partida del código); un servicio que ya publicó su copia no los recibe solo: se añaden en su copia. La plantilla del Excel sale de la copia de cada servicio, así que si un servicio quita un campo, su Excel pierde esa columna.
  - **Decidido** (Irene, 18/12/2026: "para cada servicio yo puedo cambiar el form para el equipo… el que paso es el básico que tendré, y sobre el que trabajaré; y este va a ser el de Koolanga por ahora"): el diseño básico (con los cuatro campos nuevos) es el de Koolanga por ahora; Irene cambia el formulario de cada servicio cuando haga falta. **Decidido** (Irene, 18/12/2026: "sí, así"): la plantilla del Excel se genera sola desde el formulario del servicio, así que cambiar el formulario cambia la plantilla sin tocar el Excel a mano; Irene y Claude la revisan juntos cuando cambie un formulario.
  - **El seed solo vale** para un servicio sin diseño publicado (base de Irene o copia del servicio). Si ya hay uno publicado, los campos se añaden en Platform → Forms. **Pendiente**: ¿hay ya un diseño publicado de "The Team · team member"?
  - **WWC** (Irene, 18/12/2026: "se crea el documento con los datos menos el fichero, que se pediría luego"). Documents ya pide la WWC con su número y su fecha de caducidad, y To do y Calendar avisan con esa fecha; poner también la WWC en la hoja sería tener el mismo dato en dos sitios. **Opción** de Claude (cambia lo que propuso antes): la WWC vive **solo en Documents**. El Excel crea el documento WWC de cada persona con número y caducidad pero **sin fichero**, y la persona sube la tarjeta después ("File pending"). **Decidido** (Irene, 18/12/2026): "Card to upload" es **rojo**, no una marca suave. **Decidido** (Irene, 18/12/2026): de la WWC se guarda **quién la validó y cuándo**. Hoy Documents ya guarda quién confirmó y cuándo (`checkedByName`, `checkedAt`) y solo cuenta como válido un documento **confirmado**. **Decidido** (Irene, 18/12/2026: "no se puede confirmar all. Tienen que hacer el upload del fichero, ya sea la educadora o la coordinadora o quien sea. Hasta que no se vayan subiendo no hay nada que confirmar"; "es uno a uno"): **no hay "Confirm all"**. Lo importado entra como **File pending**: guarda el número y la caducidad del Excel pero **no está en To check** y no cuenta como válido. Sale en rojo "Card to upload" en To do de la persona (y en el resumen de la coordinadora y del Service Admin). Cuando alguien sube la tarjeta (la educadora, su coordinadora o el Service Admin, como hoy "subir un documento por la persona"), el documento pasa a **To check**, con el número y la caducidad ya puestos; quien revisa los comprueba en el registro oficial y pulsa Confirm, una a una: ahí se guardan quién y cuándo. Quien carga el Excel no figura como quien validó. **Construido** (18/12/2026) de otra forma, más segura que un documento sin fichero (ver "Construido el paso 3"). En la pantalla de importación se elige qué documento del servicio es la WWC; el servicio tiene que tenerlo creado en "What we ask for".
  - Son identificadores oficiales (ABN, CRN): los ven quien gestiona el equipo y la coordinadora de esa educadora, y salen en Print si se marca "Professional details". Hoy el motor no oculta un campo suelto.
- **Ayuda en el botón** (Irene, 18/12/2026): junto a "Import from Excel", un icono **i** que abre una ventana con la estructura del Excel (columna por columna: qué es, si es obligatoria, formato) y el botón **Download empty template**. **Opción** de Claude: la plantilla es un .xlsx (no CSV: el CSV pierde el cero inicial del CCS Person Id al abrirlo en Excel), con las columnas en texto, fechas con formato, desplegable de rol y de Yes/No, y una segunda hoja "How to fill it". Hace falta una librería de Excel en el servidor (por ejemplo `exceljs`, versión fija).
- **Tamaño** (cientos de educadoras): la importación va por tandas (unas 25 filas) con barra de progreso. Invitar a cientos de golpe choca con el límite de emails por hora de Supabase y con el plan de Resend (de memoria, el gratuito permite 100 al día): hay que subir los dos límites o enviar por tandas.
- **Pendiente de Irene**: confirmar las preguntas del chat (columnas que faltan en el ejemplo, diseño ya publicado de la hoja).
