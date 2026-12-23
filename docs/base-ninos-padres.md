# base-ninos-padres — Master Data > Children y Parents (NQSphere, desde cero)

Creado: 05/12/2026, hilo "Master Data – The Team". Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Pedido de Irene (05/12/2026): "antes de hacer comunicaciones vamos a hacer padres e hijos, porque algunos de comunicaciones incluyen a padres. Dame la mejor propuesta que se te ocurra. Los niños tendrán muchos enlaces a otros menús que aún no están (medical condition, court order, dietary…), pero hay que tenerlo preparado. Mira lo que estaba hecho antes. Dame una propuesta visual". Y: "puede que lo hecho en riskcare no esté bien diseñado"; "tienes que pensar como un ingeniero en desarrollo, experto en usabilidad y experto en family day care".

Boceto: `docs/mockups/nqsphere-children.html` (http://localhost:4317/nqsphere-children.html, arrancando "mockups"). Vistas: `#list`, `#child`, `#child-today`, `#add`, `#person`, `#sheet`, `#educator`, `#educator-child`, `#assistant`, `#assistant-child`, `#parents`, `#parent` y `#todo`. Mismo diseño gráfico que los bocetos de NQSphere (Other Adults, Digital Devices).

`base-ninos.md` y `base-padres.md` son de `riskcare`: sirven solo de referencia.

## Qué había en riskcare y qué falla (revisado el 05/12/2026)
- Niños y padres se duplicaban por educadora y luego se juntaron con un script. El padre no tenía servicio propio.
- La unión padre–niño era solo una línea: sin quién recoge, sin contacto de emergencia y sin quién puede autorizar. La ley lo pide (Reg 160) y no existía.
- Niño–educadora sin días, sin horas y sin fechas. "Days in care" era solo una idea.
- Cuatro casillas en el niño ("tiene plan médico", "court order"…) que repetían lo que ya dicen los planes y se desajustaban. **Corregido** (Irene, 06/12/2026): las casillas sí hacen falta, porque sirven para perseguir los documentos que faltan; ver "Cuatro casillas: documentos que el niño necesita".
- La ficha del niño era una barra de botones. La baja dependía de un tipo de ticket de Helpdesk que había que crear a mano.

## Propuesta (Opción, 05/12/2026)

### 1. Dos entradas de menú, un solo sitio para los datos
- **Children** es la entrada principal. **Parents** es la otra puerta a las mismas personas: para buscar a alguien, ver sus niños e invitarle a la app.
- Una persona se añade **desde el niño**, porque es ahí donde se dice qué puede hacer con ese niño. En Parents no hay "Add".
- Pro: no se duplica nada y cada cosa tiene un sitio. Contra: para añadir a un padre hay que pasar por un niño. Es lo normal, porque no hay padres sin niño.

### 2. Las personas del niño (Reg 160)
- Una fila por adulto y niño: la relación (Mother, Father, Guardian, Grandparent, Other), si vive con el niño, y seis casillas que pide la ley:
  - Parent or guardian (responsabilidad parental: firma por el niño);
  - Emergency contact;
  - Can collect (authorised nominee);
  - Can consent to medical treatment;
  - Can authorise medication;
  - Can authorise outings.
- Además, **"Must not collect"** en rojo: una petición del padre o una orden judicial, cuyo detalle va en Court Order.
- **Un adulto es una sola persona** aunque tenga dos niños. Al añadir a alguien, la app busca por nombre, teléfono y email para no duplicar ("Already in Koolanga: grandmother of Ruby"). Al añadirla a un niño, ofrece "the same for Ruby" para los hermanos.
- Los hermanos se ven solos: son los niños que comparten un padre.
- Padres separados: cada uno es una persona con sus casillas. No hace falta el concepto de "familia", que no encaja cuando hay dos casas.
- Solo quien tiene email y es parent or guardian se invita a la app. La abuela que solo recoge no necesita app.

### 3. El niño con su educadora: "Cared for by"
- Una o más filas: educadora, días, horas, desde y hasta (sin fin = siempre). Un niño puede estar con dos educadoras (por ejemplo, los viernes con otra).
- Sirve para:
  - quién ve al niño;
  - la asistencia propuesta del día (Daily Routine, el inicio);
  - en el futuro, el ratio (Reg 124).
- El estado sale de las fechas, sin marcarlo a mano: Starting (empieza en una fecha futura), Active, Leaving (tiene último día) y Left.

### 4. La ficha del niño: un centro con un hueco para cada menú
- **Arriba**: foto, edad, educadora y días.
- **"What you need to know"**: un recuadro rojo con lo que hay que saber en una emergencia (alergia, dónde está el EpiPen, qué hacer). Lo escribe cada menú (Medical Conditions, Court Order) y la pregunta de dieta. No hay casillas a mano: si el plan existe, sale.
- **Child Registration Form**: con el motor de Forms, cada servicio pone sus preguntas. Preguntas del sistema, con candado: nombre, fecha de nacimiento y dirección. ~~Dietary requirements~~: **quitado** (Irene, 06/12/2026: "eso es un documento aparte"), igual que Medicare number y el documento de inmunización.
- **People**: la tabla del punto 2.
- ~~"Leo's menus": una fila por menú del niño~~. Sustituido (Irene, 05/12/2026) por los botones de abajo.
- **Los botones del niño** (Irene, 05/12/2026: "lo único que quiero que recuperes son todos los botones que el niño tenía en su maestro y que daban información de todo lo que tenía que ver con él"). **Opción** de cómo, con boceto (`#child`, `#child-medical`, `#child-today`):
  - Debajo del nombre, una barra con los botones de `riskcare`, en el mismo orden (el del menú, Irene, 30/11/2026). Antes de ellos va **Leo's file**, que es la ficha. Los botones son All About Me, Medical Conditions, Individual Support, Parent Requirements, Court Order, Medication, Daily Routine, Risk Assessments, Emergency e Incidents.
  - Cada botón abre ese menú **filtrado por el niño, con la misma barra arriba**, como en `riskcare`. Así se pasa de Medical Conditions a Medication sin volver atrás.
  - Cada botón lleva un número: en rojo si tiene un plan, en naranja si algo espera a alguien ("1 waiting").
  - **Preparado para lo que no existe**: la lista de botones está en el código. Un menú sin construir sale con borde discontinuo y "Not built yet". Al construirlo, su botón funciona y añade su número y, si quiere, su aviso para "What you need to know". La ficha no se toca.
  - La assistant y la relief ven solo los botones de lo que les toca (la ficha, Medical Conditions y Medication).
  - Weekly Menu no es botón del niño (decidido en `riskcare`, 30/11/2026). Child Learning y Documents no estaban en `riskcare`: se añaden como botón cuando se construyan, si Irene quiere.
- **A la derecha**: Cared for by, Brothers and sisters, y Started and left.

### 5. Quién ve y quién cambia
- **Service Admin**: todo. Crea niños, añade personas y pone las educadoras.
- **Coordinadora**: los niños de sus educadoras; los cambia igual que el Service Admin. **Decidido** (Irene, 05/12/2026): también crea niños para sus educadoras.
- **Educadora**: sus niños. **Decidido** (Irene, 05/12/2026): no cambia el Child Registration Form (lo ve), ni las personas ni los días (ya decidido en `riskcare`: lo hace la coordinadora). Tiene el botón **"Leo is leaving"** (último día y motivo), que avisa a la coordinadora por To do o Approvals, sin Helpdesk.
- **Assistant y relief** (Irene, 05/12/2026: "como mucho verá padres e hijos"). **Decidido** (Irene, 05/12/2026: "sí, esto está bien"): ven los niños de las educadoras con las que trabajan, y de cada niño solo lo que hace falta para cuidarlo:
  - lo que hay que saber;
  - a quién llamar y quién puede recoger (también quién no);
  - los planes médicos y la medicación.

  No ven el Registration Form, los detalles de Court Order, los incidentes ni el aprendizaje. Usa `works_with` (cualquier relación), que se dejó para esto.
- **Padre**: sus niños, en el portal. Va en su propio hilo: qué ve, qué firma y qué cambia.

### 6. To do (Opción)
- Niño sin emergency contact (rojo), niño sin parent or guardian (rojo) y niño sin días con una educadora (naranja).
- Padres sin invitar a la app (naranja): una sola fila con el número.
- Un niño que se va: su último día.

### 7. Datos (Opción, para cuando se construya)
- `children`: servicio, nombre, foto, fecha de nacimiento y respuestas del motor.
- `contacts` (los adultos): servicio, nombre, teléfono, email, respuestas del motor y `user_id` si tiene app (rol PARENT). Uno por servicio: los datos no se comparten entre servicios.
- `child_contacts`: niño, adulto, relación, vive con él, las seis casillas y "must not collect". Única por niño y adulto.
- `child_care`: niño, educadora, días, horas, desde y hasta.
- Funciones de la base de datos:
  - `can_see_child`: Service Admin, `SERVICE.ALL_DATA`, la coordinadora de la educadora (`works_with(educadora, true)`), la educadora con una fila de `child_care`, la assistant o la relief (`works_with`) y el padre.
  - `child_access`: devuelve `edit`, `view`, `care` (lo de la assistant) o nada.
- `visible_educators()` ya no vale para la assistant (cambio del 05/12/2026): estos menús usan `child_care` y `works_with`.

### 8. Cómo construirlo
- **Decidido** (Irene, 05/12/2026): **un solo hilo**, "Master Data – Children and Parents", no dos.
  - Motivo: comparten tablas, la tabla People y los permisos. Dos hilos a la vez se pisarían.
  - Por orden: (1) tablas, permisos y To do; (2) Children: lista, ficha, Add y Cared for by; (3) People y Parents; (4) invitar a la app.
- El **portal del padre** (qué ve el padre) va después, en su hilo. Communications lo necesita para enviar a los padres.

## Respuestas de Irene (05/12/2026): Decidido
1. Children como centro y Parents como otra puerta, sin "Add": **sí**. Las personas se añaden desde el niño.
2. Las seis casillas de la ley en cada persona, y la fila roja "Must not collect": **sí**.
3. La coordinadora crea niños para sus educadoras: **sí**.
4. La educadora cambia el Child Registration Form de sus niños: **no**. Lo ve, pero no lo cambia; tampoco las personas ni los días. Le queda "Leo is leaving".
5. La assistant y la relief ven lo propuesto en el punto 5: **sí** ("esto está bien").
6. Un solo hilo para construirlo: **sí**, "Master Data – Children and Parents". Después, el portal del padre en otro hilo.

El resto de la propuesta sigue como Opción hasta que Irene lo vea construido: To do (punto 6), datos (punto 7) y los números de los botones.

## Construcción, paso 1: tablas (propuesta de Claude, 05/12/2026; **Decidido**, Irene, 05/12/2026: "Sí, adelante")
Hilo "Master Data – Children and Parents". Antes de escribir el SQL, en palabras sencillas, para que Irene diga sí o no. Afina el punto 7. Irene dijo sí a todo el apartado, también a los dos puntos que estaban como Opción (qué pasa con Left y "Leo is leaving" por Approvals).

**Seis tablas:**
- `children`: el niño. Servicio, nombre, apellido y fecha de nacimiento (para la lista y la edad), y quién lo creó.
- `child_forms`: el **Child Registration Form** (respuestas del motor), una fila por niño, como `team_profiles`. Va aparte porque la assistant y la relief no lo ven: así la base de datos se lo cierra entero, sin trucos.
  - Nombre, apellido, fecha de nacimiento y dirección son preguntas del sistema (con candado; dietary se quitó el 06/12/2026). Al guardar el formulario, la base de datos copia nombre y fecha de nacimiento a `children`. Se escriben en un solo sitio (el formulario); la copia es solo para las listas.
  - ~~Dietary llega a la assistant por una función que da solo esa respuesta~~: quitado el 06/12/2026 (la función `children_dietary` ya no se usa; hay SQL en el chat para borrarla).
- `contacts`: los adultos. Servicio, nombre, apellido, teléfono, email y `user_id` cuando tiene app (rol PARENT). Uno por persona, aunque tenga varios niños.
- `contact_forms`: el **Parent Registration Form** (dirección, trabajo, idioma…), aparte por la misma razón que `child_forms`.
- `child_contacts`: una fila por niño y adulto: relación, vive con él, las seis casillas y "Must not collect" con una nota ("Kate asked on 03/03/2026"). Con "Must not collect" no se puede marcar Can collect.
- `child_care` (Cared for by): niño, educadora, días (lun–dom), hora de entrada y de salida, desde (obligatorio) y hasta (opcional). Varias filas por niño.

**Quién ve qué (funciones de la base de datos):**
- `child_access(niño)` da `edit`, `view`, `care`, `parent` o nada:
  - `edit`: quien tiene la cadena nueva `MASTER_DATA.CHILDREN.MANAGE` (Service Admin), o la coordinadora de una educadora del niño (`works_with(educadora, true)`), como en The Team, sin cadena.
  - `view`: la educadora con una fila de `child_care` que no ha terminado (también si empieza más adelante), o quien tiene `SERVICE.ALL_DATA`.
  - `care`: la assistant o la relief de una de esas educadoras (`works_with`, cualquier relación).
  - `parent`: el adulto con app que es parent or guardian del niño. El portal del padre decidirá qué ve; aquí solo se prepara.
- `can_see_child(niño)` = tiene alguno de los cuatro.
- **Decidido** (05/12/2026): cuando el niño se va (Left), la educadora y la assistant dejan de verlo; la coordinadora y el Service Admin lo siguen viendo en la pestaña Left.
- Un adulto lo ve quien ve a alguno de sus niños. El formulario del adulto y el del niño, solo `edit` y `view`.

**Buscar antes de crear un adulto (para no duplicar):** una función busca en todo el servicio, pero a una persona que no es de tus niños solo la encuentra si escribes su teléfono o su email exactos (ya los sabes). Por nombre, solo entre los adultos que ya ves.

**Add a child:** una función crea a la vez el niño, su formulario y su primera fila de Cared for by (educadora, días, primer día). Así no queda nunca un niño sin educadora a medias. La coordinadora solo puede elegir a sus educadoras.

**"Leo is leaving" (Decidido, 05/12/2026):** usa Approvals, la bandeja que ya existe. La educadora pone el último día y el motivo; le llega a su coordinadora (y al Service Admin). Al aprobar, la base de datos pone ese último día en sus filas de Cared for by y el niño pasa a Leaving. Si lo hace la coordinadora o el Service Admin, se aplica al momento.

**Borrar un niño:** solo el Service Admin, para errores. Un niño que se va no se borra: pasa a Left.

**Sin tabla nueva:** To do (se calcula de estas tablas), los botones del niño (lista en el código) y la invitación (la de siempre, con rol PARENT).

**Para más adelante:** la foto del niño (como la foto de perfil, falta decidir dónde se guardan las fotos y quién las ve). Mientras, iniciales.

## Construcción, pasos 1 a 4: lo hecho (Claude, 05/12/2026)
Estado: construido en el código. SQL ejecutado por Irene en Supabase, sin errores (05/12/2026). **Falta probarlo en pantalla con cada rol.**

**SQL (paso 1):**
- Las seis tablas del apartado anterior, con guardas y RLS.
- `children` lleva además el "is leaving" (último día, motivo y estado de la aprobación).
- Funciones de acceso: `child_access`, `can_see_child`, `children_access` (varios niños de una vez), `contact_access` y `children_today` (el hoy del servicio).
- Funciones de trabajo: `add_child`, `add_child_contact`, `find_contacts`, ~~`children_dietary`~~, `child_leaving` (con su trigger en `approval_requests`) y `link_contact_login`.
- Tres lecturas con nombres, porque `app_users` no lo puede leer todo el mundo: `children_care`, `children_educators` y `contacts_login`.
- La cadena `MASTER_DATA.CHILDREN.MANAGE` (Service Admin), y los menús: Children para Service Admin, coordinadora, educadora y assistant; Parents para Service Admin, coordinadora y educadora.
- **Opción** (de Claude): el padre con app (`parent`) solo lee la fila del niño. Las personas, Cared for by y los formularios no los ve hasta que lo decida el hilo del portal: en familias separadas, el teléfono del otro padre puede ser delicado.

**Código:**
- Children:
  - Lista con Current, Starting y Left, y la ventana "Add a child".
  - Ficha con la barra de botones del niño. Los botones están en `lib/children/buttons.ts`; todos menos la ficha salen como "Not built yet".
  - En la ficha: "What you need to know" ("Must not collect"; dietary se quitó el 06/12/2026), el Child Registration Form (motor de Forms, tipo `child`) y People.
  - Columna derecha: Cared for by (añadir, cambiar, borrar), Brothers and sisters y Started and left (con "Delete this child" solo para el Service Admin).
  - Botón "<Nombre> is leaving".
- People:
  - Añadir: busca antes de crear, y "Yes, the same for <hermano>".
  - Cambiar: casillas, relación, vive con él y "Must not collect" con su nota. También "Remove from <niño>".
- Parents:
  - Lista con Parents and guardians, Other contacts y Everybody, y "Invite the N not in the app".
  - Ficha: sus niños con las casillas, el Parent Registration Form (motor de Forms, tipo `contact`) y The app (Invite to the app o Resend invitation).
- Approvals: tipo `child_leaving`.
- To do (`lib/todo/providers/children.ts`):
  - Rojo: niño sin emergency contact y niño sin parent or guardian.
  - Naranja: niño sin educadora, "<Nombre> is leaving" con su último día, y una sola fila "N parents are not in the app".
- Cambio pequeño en lo que ya existía: el To do "Invitation not accepted" de The Team ya no muestra a los padres invitados.

**Probado:** `npm run typecheck` y `npm run lint`, sin errores; el SQL se ejecutó sin errores (Irene, 05/12/2026). **No probado:** nada en pantalla todavía.

## Cuatro casillas: documentos que el niño necesita (Irene, 06/12/2026)
Pedido: "en riskcare en los niños teníamos unos checks para indicar si hay medical condition plan, individual support plan, parent requirement or court order. Esto nos permite perseguir que esos documentos se hagan. Aquí no veo nada de eso." Y: "bórrame de los forms el medicare number, immunisation document y dietary requirement (ya que eso es un documento aparte)".

- **Decidido** (Irene, 06/12/2026): vuelven las cuatro casillas: Medical condition plan, Individual support plan, Parent requirements y Court order or parenting plan. Marcar una **no crea el documento**: dice que el niño lo necesita. Cada documento se hace en su menú, y el niño que lo necesita y no lo tiene es lo que se persigue. (Es lo mismo que decidía `riskcare`, 23/11/2026.)
- **Decidido** (Irene, 06/12/2026): se quitan del Child Registration Form Medicare number, Immunisation history statement y Dietary requirements (y con ellos dietary sale de "What you need to know" y de la lista). Un servicio que ya tenga guardado su diseño con esas preguntas las sigue teniendo hasta que las borre en Forms.
- **Construido** (SQL ejecutado por Irene el 06/12/2026; sin probar en pantalla): tabla `child_needs` (una fila abierta por niño y documento, con desde cuándo; al desmarcar se cierra con la fecha y el motivo, no se pierde nada), función `set_child_need`, el panel "Documents it needs" en la ficha, la columna "Documents it needs" en la lista de Children y, en el report Children, esa columna, "Needed since" (solo Excel) y la cifra "needing a document".
- **Decidido** (Irene, 06/12/2026: "Sí, así"): quien las marca es quien cambia al niño (Service Admin y coordinadora). La educadora las ve, pero pide el cambio. Al desmarcar, el motivo es obligatorio, como en `riskcare`.
- **Opción** (de Claude): **todavía no avisa en To do**. Para decir "lo necesita y no lo tiene" hace falta saber si el documento existe, y esos menús no están construidos. Cuando se construya cada menú (Medical Conditions, Individual Support, Parent Requirements, Court Order), engancha ahí "este niño tiene su documento" y entonces el niño que lo necesita y no lo tiene sale en rojo en To do. Mientras, se persigue con la columna de la lista y el report.
- **Pendiente**: si hay que poder marcarlas al dar de alta al niño (hoy se marcan en su ficha, que se abre sola al añadirlo), y los avisos de Safe Control cuando exista.

## Email obligatorio para un parent or guardian (Irene, 19/12/2026)
Pedido: "cuando doy de alta un padre el email debería ser obligatorio porque debe poder entrar en la app o recibir avisos".

- **Decidido** (Irene, 19/12/2026): un parent or guardian no se puede dar de alta sin email.
- **Decidido** (Irene, 19/12/2026: "Sí, solo ellos"): solo se pide a quien tiene marcada "Parent or guardian". Los demás (la abuela que solo recoge, un contacto de emergencia) no lo necesitan para la app y a veces no lo tienen. Alternativa: pedirlo a todas las personas, pero obliga a inventar un email a quien no lo tiene.
- **Construido** (sin probar en pantalla):
  - Al añadir una persona nueva con "Parent or guardian" marcada, el email es obligatorio (la etiqueta lo dice). Si se elige una persona que ya existe y no tiene email, avisa de que se lo añadan primero en su ficha.
  - Al marcar "Parent or guardian" a alguien que no la tenía y no tiene email, pasa lo mismo.
  - La base de datos lo comprueba también (triggers `child_contacts_parent_email` y `contacts_parent_email`): tampoco se puede vaciar el email de un parent or guardian desde su formulario.
- **Pendiente**: los parents o guardians que ya estén dados de alta sin email siguen como están (el SQL del chat los lista para completarlos).

## Historial del niño (Irene, 19/12/2026)
Pedido: "estoy viendo un niño que he creado, pero no veo el historial. O sea, quién lo creó, por ejemplo, y cuándo".

- **Decidido** (Irene, 19/12/2026, entre "historial completo" y "solo quién y cuándo se creó"): **historial completo**.
- **Construido** (sin probar en pantalla): tabla común `record_log` (servicio, tipo de ficha, ficha, quién, cuándo, qué tabla, qué operación, fila antes y después). La rellenan triggers de la base de datos, así que no se puede olvidar ni saltar.
  - Qué se apunta: el niño añadido y su "is leaving"; Cared for by (añadir, cambiar, quitar); las personas (añadir, cambiar casillas, quitar); los documentos que necesita (marcar, desmarcar con su motivo); y el Child Registration Form.
  - Del formulario se apunta **qué preguntas cambiaron, nunca su respuesta**: el historial no es una segunda copia de datos personales. De la persona no se guarda la nota de "Must not collect".
  - Se ve en la ficha, abajo a la izquierda, en "History" (la lista común: When, What, By). Lo ven quienes ven el formulario (Service Admin, coordinadora y educadora del niño); la assistant y el padre, no.
  - Un niño creado antes del historial sale con una sola línea, "Child added", con la fecha y sin nombre.
- **Opción** (de Claude): `record_log` lleva una columna `scope` ("child") para que Parents y los demás menús (animales, aparatos…) usen la misma tabla y el mismo patrón. Hoy solo se usa para niños. Lo mismo para la ficha del adulto (Parents) queda **pendiente**.

## El número del menú: dónde se ve lo que cuenta (Irene, 19/12/2026)
Pedido: "me confunde el 2 en la bola. Eso es que faltan dos cosas, hay dos mensajes. ¿Dónde veo esos mensajes? Entro y no veo nada".

- Lo que cuenta ese número es el To do de Children (`lib/todo/providers/children.ts`), que hasta ahora solo se veía en Home, en la campana y en /todo, no en la pantalla del menú.
- **Decidido** (Irene, 19/12/2026, al pedirlo): la pantalla de un menú enseña su propio To do arriba, con las mismas filas.
- **Construido** (sin probar en pantalla): pieza común `components/todo/entry-todo.tsx` ("To do here"; sirve para cualquier menú: se le da la clave de la entrada). Puesta en la lista de Children y, en la ficha del niño, con solo lo de ese niño ("To do for Alicia"). No sale si no hay nada.
- **Pendiente**: ponerla en Parents (hoy "N parents are not in the app" cuenta en Children) y que otros menús (Documents, Care…) la usen: es una línea en cada pantalla.

## Archivar, y el selector común (Irene, 22/12/2026)
Pedido: "se deben poder archivar y que el toggler sea como de costumbre".

- **Decidido** (Irene, 22/12/2026): los niños y los adultos se pueden archivar, y las listas usan el selector común Active / Archived (ver `base-diseno.md` y `base-listas.md`).
- **Opción** (de Claude, sin confirmar):
  - Desaparecen las pestañas Current / Starting / Left de Children: Starting, Leaving y Left se ven y se filtran en la columna Status. Sustituye a lo decidido el 05/12/2026 sobre la pestaña Left.
  - En Parents desaparecen Parents and guardians / Other contacts / Everybody: ahora es la columna Type.
  - Archivar es a mano (un niño que se ha ido no se archiva solo). Archiva quien puede cambiar la ficha (Service Admin y coordinadora). No borra nada y se puede restaurar.
  - Un niño archivado sale del To do; un adulto archivado sigue en People de sus niños.
- **Construido** (sin probar en pantalla; necesita el SQL): botón Archive / Restore en las dos listas y las dos fichas, "Child archived / restored" en el historial y la columna "Archived" (solo Excel) en los dos reports.
- **Pendiente**: que las listas de niños de otros menús (Care, Daily Routine…) escondan también a los archivados.

**Reports** (Irene, 05/12/2026: "uno para los padres y otro para los niños"): Children y Parents and contacts, en el menú Reports. Ver `base-reports.md`.

**Abierto:**
- Un padre cuyo email ya tiene usuario en NQSphere (por ejemplo, una educadora que también es madre) no se puede invitar: sale un aviso. Falta decidir cómo se junta.
- Cuando cambia el email en el Parent Registration Form de alguien que ya tiene app, su login no cambia.
- Los números de los botones y los avisos de cada menú llegan cuando se construya cada menú.
- La foto del niño.

## Lo que puede hacer un adulto, también desde Parents (16/12/2026)
**Decidido** (Irene, 16/12/2026: "no tiene sentido que no se abra desde el menú Parents también"). Los seis checks, la relación, "lives with" y "must not collect" se cambian desde la ficha del niño (People) **y** desde la ficha del adulto en Parents: un lápiz en cada fila de sus niños abre la misma ventana y usa la misma acción (`updatePersonLink`), así que valen las mismas reglas de quién puede cambiar a qué niño. **Sustituye** a "se cambia desde la ficha del niño". Código: `components/children/edit-link-button.tsx`, `parent-file.tsx`, `EditLinkForm` exportado de `people-panel.tsx`. Tipos y lint limpios; sin probar en pantalla. **Pendiente**: la tabla de la ficha del adulto no usa `DataList` (regla de listas); no se cambió aquí.

## Una orden puede quitar el acceso a la información del niño (16/12/2026, hilo "Care – Court Order")
**Decidido** (Irene, 16/12/2026: "Sí, hazlo"). Al marcar **"Must not collect"** a un padre o tutor, la app pregunta "Can they still see information about <niño> in the app?". Con **No**, ese niño desaparece de su app: la ficha, Daily Routine, los planes, Medication, el menú semanal, el tablón, los chats con sus educadoras y los emails sobre él. Sus otros niños no cambian. Al desmarcar "Must not collect", vuelve el acceso.
- Se guarda en `child_contacts.sees_child` y lo aplica la base de datos (`child_access` y las funciones que miran a los padres). **Toda función nueva que mire a los padres por `child_contacts` tiene que exigir `sees_child`.**
- **Opción** (de Claude): la respuesta es obligatoria (sin valor de partida) al marcar "Must not collect"; a quien ya estaba marcado no se le cambia nada.
- **Opción**: lo que ya se habló en su propio chat lo sigue leyendo.
- Construido: solo `tsc` y eslint; sin probar en pantalla ni contra Supabase. **Pendiente**: ejecutar el SQL (en el chat).

**Decidido** (Irene, 22/12/2026: "cuando se añade un padre o una madre, por defecto esa casilla debe estar marcada, al igual que el resto"): al añadir un adulto como Mother o Father salen marcadas todas las casillas de lo que puede hacer (menos "Must not collect"). **Opción** de Claude: Guardian, Grandparent y Other empiezan sin marcar; las personas ya añadidas no cambian.
