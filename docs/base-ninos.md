# base-ninos — la pantalla del niño (barra de botones)

Creado: 30/11/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

> **NQSphere (05/12/2026)**: este documento es de `riskcare` y sirve solo de referencia. La propuesta nueva de niños y padres está en `base-ninos-padres.md`.

## Decidido (Irene, 30/11/2026, en el chat)
- **Orden de los botones del niño = orden del menú**: All About Me; luego Care (Medical Conditions, Individual Support, Parent Requirements, Court Order, Medications, Daily Routine); luego Safety (Risk Assessments, Emergency Management, Incidents).
- **Emergency Management sí es botón del niño** y enseñará **los simulacros en los que ha participado ese niño**.
- **Weekly Menu no es botón del niño** (es del servicio entero).

## Hecho (30/11/2026; sin probar en pantalla)
- Orden cambiado en `components/children/child-strip-links.tsx` (`CHILD_BUTTONS`).
- El botón Emergency Management abre `/m/emergency-management?child=<id>`: de momento la **página vacía** del menú, con la barra del niño encima.

## Pendiente
- **La lista de simulacros por niño no existe**: Emergency Management es hoy una página vacía y no hay ninguna tabla de simulacros ni de quién participa en cada uno. Hay que decidir cómo se registra un simulacro (quién lo crea, cómo se marca a los niños presentes) antes de poder filtrar por niño.

## Pantalla de la educadora: rediseño de usabilidad (03/12/2026, menú básico de Koolanga)

**Estado: Opción** (boceto de Claude, pendiente de que Irene lo apruebe). Boceto: `docs/mockups/koolanga-educator-children.html` (http://localhost:4317/koolanga-educator-children.html, arrancando "mockups"; `#child` abre la página del niño y `#edit` la hoja).
- **Lista en tarjetas** con foto, edad, padres, "Here today", etiquetas de sus planes (rojo si es grave) y una línea con lo pendiente ("Farm excursion: waiting for Anna to sign") o "All up to date". Interruptores All / Here today y Active / Archived. Aviso: los niños nuevos los añade la coordinadora.
- **La página del niño sustituye a la barra de botones**: arriba foto, edad, días, Edit details y Request withdrawal; un recuadro rojo con lo que hay que saber en una emergencia (alergia, dónde está el EpiPen, qué hacer); después **Care** y **Safety** como filas con el estado de cada menú (mismo orden que el menú, decidido el 30/11/2026) y un enlace Open. **Cambio**: All About Me pasa a la columna de la derecha (resumen de lo que escribieron los padres) en vez de ser el primer botón; a la derecha también los padres con teléfono y email.
- **Hoja "Child Registration Form"** (decidido el 30/11/2026) con las marcas de planes como Yes / No. **Nuevo (Opción)**: "Days in care" (qué días viene), que serviría para proponer la asistencia del día.
- **Request withdrawal** (decidido) con un campo nuevo **Last day** (Opción).
- Por comprobar: qué datos de los que enseña cada fila existen ya (por ejemplo, simulacros por niño no existe todavía, ver Pendiente).
