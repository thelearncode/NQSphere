# base-padres — Master Data > Parents (la ficha del padre)

Creado: 28/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

> **NQSphere (05/12/2026)**: este documento es de `riskcare` y sirve solo de referencia. La propuesta nueva de niños y padres está en `base-ninos-padres.md`.

## Decidido (Irene, 28/11/2026, en el chat)
- **En la ficha del padre se elige quién es**: Mother, Father, Guardian o Carer ("en el master data de los padres quiero que se seleccione quien es").

## Hecho (28/11/2026; solo tipos; sin probar en pantalla ni contra Supabase)
- Campo nuevo `parents.relationship` (texto, con comprobación de los cuatro valores, vacío permitido para los padres que ya existen). SQL: `migration_parent_relationship.sql` (**pendiente de ejecutar por Irene**).
- Lista única de valores en `lib/parent-relationship.ts` (`PARENT_RELATIONSHIPS`, `readParentRelationship`). La usan el formulario del padre y la tabla de contactos del plan médico (antes tenía la lista escrita a mano).
- El desplegable "Relationship" está en `components/parent-form-fields.tsx`, que ahora sirve **también para editar**: los tres modales de edición (educadora, coordinadora, admin) dejaron de repetir sus campos y usan ese componente. Alta (admin y coordinadora) y edición (los tres) guardan el campo; está en el log de auditoría.
- La lista de padres (`components/lists/parents-list.tsx`, la misma para todos los roles) tiene la columna **Relationship** con filtro y la busca el buscador.

## Decidido (Irene, 30/11/2026, en el chat)
- **La educadora NO asigna niños a los padres** (ni padres a niños). Lo hace la coordinadora o la FDC admin ("fdc master").
- **La educadora sí podrá pedir la baja de un niño** porque ya no va a venir más: en el niño habrá una opción para escribir un mensaje.
- **El mensaje llega como ticket de Helpdesk** (Irene, 30/11/2026, eligió esa opción entre tres). Va a su coordinadora o, si no tiene, a la FDC admin (las reglas normales de Helpdesk para tickets de educadora).

## Hecho (30/11/2026; solo tipos; sin probar en pantalla)
- Quitado del portal de la educadora: "Assign Parent" (lista de niños y botones de la pantalla del niño), "Assign Child" (lista de padres), los botones de quitar (x) en las etiquetas de padres/niños, y las acciones del servidor `assignParentToChild`, `unassignParentFromChild` y `assignChildToParent` de `app/dashboard/educator/`. Se borraron los cuatro componentes que solo usaba ella. En la ventana "Edit child" los padres se ven pero ya no se pueden quitar; si no hay padre dice "Ask your coordinator to assign one".
- **Request withdrawal** (educadora): botón en la pantalla del niño (barra de la derecha) y en el menú de tres puntos de la fila. Abre una ventana con un mensaje obligatorio y crea un ticket "Withdrawal request: <niño>" (`requestChildWithdrawal` en `app/dashboard/educator/children/actions.ts`, ventana `components/request-withdrawal-modal.tsx`). Usa `createTicket` de Helpdesk (auditoría y avisos normales). **Necesita que el FDC admin cree en Organisation settings > Helpdesk un tipo de ticket llamado exactamente "Child withdrawal"**; si no existe, la educadora ve ese aviso. El niño no queda marcado como "baja solicitada" y la coordinadora lo archiva a mano.
- `ChildrenKit` y `ParentsKit` (las listas comunes) tienen ahora asignar/desasignar como opcionales: quien no los pase no ve nada. Coordinadora y admin no cambian.
- **No se ha tocado la base de datos**: la política de seguridad de `parents_children` sigue permitiendo a la educadora escribir en esa tabla si llamara a Supabase a mano. Cerrarlo exige SQL (pendiente de que Irene lo decida).

## Opción de Claude (provisional)
- **Obligatorio** al crear y al editar (también para los padres antiguos: la primera vez que se edite uno, hay que elegirlo).
- La lista de cuatro valores está en el código (no en Master Data > Values): es una lista cerrada y la usan las comprobaciones de la base de datos.
- El alta rápida desde la ficha del niño ("Create and assign", solo nombre y correo) **no pregunta** la relación: el padre queda sin ella hasta que se edite.

## Pendiente
- **Solicitud de baja** (30/11/2026): crear el tipo de ticket "Child withdrawal" en cada servicio (y en la lista Master de tipos para servicios nuevos); decidir si el niño debe mostrar "baja solicitada" (necesitaría tabla propia). No probado en pantalla.
- Ejecutar `migration_parent_relationship.sql`.
- Decidir si la relación se rellena sola en la tabla "Parents / guardians" del plan médico (hoy ahí se escribe a mano; `lib/medical-plan/server.ts`, al crear el plan, deja `relationship: ''`).
- Decidir si el padre ve su propia relación en su perfil (no se ha tocado).

## Pantalla de la educadora: rediseño de usabilidad (03/12/2026, menú básico de Koolanga)

**Estado: Opción** (boceto de Claude, pendiente de que Irene lo apruebe). Boceto: `docs/mockups/koolanga-educator-parents.html` (http://localhost:4317/koolanga-educator-parents.html, arrancando "mockups"; `#edit` abre la hoja y `#list` la lista).
- **Needs you**: padres que no están en la app (**Invite**, ya existe `inviteParentToPortal`) y padres sin relación (**Complete**; la relación es obligatoria al editar, decidido el 28/11/2026).
- **Vista "Families" por defecto**: una tarjeta por niño con sus padres, relación, si están en la app y botones de llamar, email y editar. Motivo: la educadora busca "¿a quién llamo por Leo?". **La lista de siempre** (decidida para todos los roles) queda como segunda vista, "List".
- **Hoja "Parent Registration Form"** (decidido el 30/11/2026), con la relación como cuatro botones y resaltada si falta. Los niños de un padre se ven pero no se cambian (decidido: lo hace la coordinadora).
- Por comprobar: el estado "Invited 2 days ago" (si la app guarda cuándo se invitó).
