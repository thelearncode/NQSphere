# base-procedimientos — Governance > Procedures

Creado: 09/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude o idea sin confirmar) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: `docs/mockups/nqsphere-procedures.html` (http://localhost:4317/nqsphere-procedures.html). **Nada programado.**

## Decidido (Irene, 09/12/2026)
- Hace falta una herramienta como la de `riskcare` que escriba los procedimientos a partir del workflow y del código.
- Para que alguien nuevo lea los pasos y entienda lo que hace el servicio.
- Sale del código y del workflow, porque puede cambiar según el servicio, y tiene que estar siempre actualizada.
- Por ahora: el flujo de Growth, la gestión de policies (crear, añadir una nota, revisar…) y la gestión de decisiones.

## Cómo estaba en `riskcare` (leído en el código el 09/12/2026, sin ejecutarlo)
- El texto de cada paso estaba **escrito a mano en el código** (un catálogo junto al flujo). Un generador lo juntaba con el flujo del servicio (pasos apagados, nombres, turnos). Solo los avisos se tomaban solos de su catálogo.
- El resultado se **guardaba** en Governance > Procedures con código PRC, versiones, un botón Generate / Update y un diagrama.
- Solo se generaban Growth, los planes médicos y las visitas. Lo demás se escribía a mano.

## Versiones y aviso al admin (Opción; Irene, 09/12/2026: "creo que quiero…", a confirmar con el boceto)
- Lo que dijo Irene: dar al servicio una versión antes de que empiecen; si algo cambia, avisar al admin, que ve el cambio y decide si lo aplica.
- Sustituye a la primera propuesta de Claude (calcular la página al abrirla, sin guardar nada).

### Cómo lo propone Claude (Opción)
1. **Irene** (Platform > Services > el servicio > Procedures): elige qué procedimientos recibe, los lee y da la **versión 1**.
2. El equipo lee siempre la **versión publicada**, nunca el cálculo del momento.
3. La app compara lo que escribiría hoy con lo publicado. Si difiere: **"Change waiting"** en la lista y una tarea en el To do del Service Admin.
4. El Service Admin ve **antes y ahora**, solo de los pasos que cambian, y pulsa **Publish version N** o **Not yet**.
5. Se guardan todas las versiones: quién, cuándo y qué pasos cambiaron. Se leen e imprimen.

- **No hay "rechazar"**: cuando sale el aviso, la app ya funciona de la forma nueva (por un cambio de código o de configuración). El admin decide cuándo cambia el texto, no la app. Mientras no publica, el equipo ve en ese paso "This step has changed in the app".
- Técnico: una tabla (servicio, procedimiento, versión, contenido, quién, cuándo). El SQL, al construir.

### El texto y cómo no se queda viejo
- Un fichero de guía por módulo, junto a su código (`lib/growth/guide.ts`, `lib/policies/guide.ts`, `lib/meetings/guide.ts`). Lo escribe Claude leyendo el código; Irene lo revisa en pantalla.
- Los números y límites se toman de las constantes del código, no se copian.
- Cada paso o tarea dice qué acciones del servidor explica. Una comprobación (`npm run check:guides`) falla si hay una acción nueva sin explicar o una explicada que ya no existe.
- Regla en `CLAUDE.md`: quien cambia un módulo cambia su guía en el mismo hilo.
- Límite: la comprobación no detecta que cambie una regla **dentro** de una acción que ya existía; eso depende de la regla anterior.

### Qué cambia hoy por servicio
- Growth: pasos encendidos, nombres, orden de los dos primeros, frecuencia del check-in y mensaje a las familias.
- Policies y Decisions: no tienen flujo configurable; sus tareas son iguales en todos los servicios (cambian las secciones de las policies y los tipos de reunión).
- Quién: los paquetes de los roles son **comunes a todos los servicios**; solo hay excepciones por persona. La página diría roles, no nombres.

## Cuántos procedimientos se pueden escribir hoy (Claude, 09/12/2026)
Mirando qué pantallas existen en el código; no se han abierto en la app.
- **Diez, con proceso de verdad:** Growth Plan, Policies, Meetings and Decisions, Joining the team, Team documents, Children and parents, Digital Devices, Other Adults, Noticeboard, Courses and training.
- Fichas sueltas, que no merecen uno propio: Animals, Transport, My Home, Calendar, Helpdesk.
- **Todavía no:** Child Learning, Care, Safety, Knowledge Base, Quality y Reconciliation no tienen pantallas.
- **Opción:** empezar por los tres que pidió Irene.

## Fuera de la primera versión (Opción)
- Notas propias del servicio, diagrama y botón para generar con IA dentro de la app.
- IA que lea el código en cada servicio: descartada (coste, puede inventar y el texto cambiaría solo).

## Pendiente (Irene)
1. Confirmar las versiones con el boceto, y que no haya "rechazar".
2. ¿El servicio necesita añadir sus propias notas en un paso ("esto lo hace Helen los lunes")?
3. El nombre: las policies ya tienen una sección "Procedures" (el procedimiento legal). Dos cosas distintas con el mismo nombre. Claude propone llamar este menú **How we work**.
4. Quién lo ve. Propuesta: todo el equipo, cada persona solo los procesos de los menús que tiene.
