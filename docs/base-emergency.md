# Emergency Management (simulacros)

## Situación de partida (03/12/2026)
- En el código, Emergency Management (`emergency-management`) es una página vacía. No hay tablas de simulacros ni de quién participa (ver `base-ninos.md`).
- Irene pasó como muestra dos registros en papel/web: "Emergency Evacuation Rehearsal" y "Lockdown Rehearsal". Cada uno tiene:
  - Fecha, hora de inicio y de fin, niños presentes y escenario.
  - "How was it managed?", el texto sobre los niños con condición médica y "Any improvements?".
  - El recordatorio de la Regulation 97: escenarios distintos, como mínimo cada 3 meses (4 al año).
- **El folleto de escenarios de Koolanga** (Irene, 03/12/2026): "Emergency Scenarios 2026.pdf", versión de febrero de 2026, en la carpeta de SharePoint `KOOLANGA FDCS/Standard Operating Procedures/0 General Procedures/Emergency procedures/`.
  - **30 escenarios** en dos grupos:
    - **Group A**: Lockdown (13–19) y Shelter-in-place (20–30).
    - **Group B**: Evacuation (1–8) y Other (9–12).
  - **Regla de Koolanga: cada term, dos simulacros, uno de Group A y otro de Group B**, cambiando de escenario a lo largo del año. La educadora puede inventar sus propios escenarios si varía los tipos.
  - Cada escenario trae:
    - número, título, tipo y nivel de riesgo (Medium/High);
    - "Simulated situation" y "Steps to follow" (pasos numerados);
    - un **Optional challenge** médico (asma, anafilaxia, epilepsia, diabetes, ansiedad) con un consejo (Tip).
  - Normas del folleto: usar trainers, nunca medicación real; plantearlo como un juego; después rellenar el "Emergency Drill Report".
  - Erratas que hay que tener en cuenta al cargarlo:
    - el último escenario dice "SCENARIO 29", pero en el índice es el 30;
    - el título del reto dice "always complete and incident report".

## Pantalla de la educadora: boceto 2, con los escenarios (03/12/2026)

**Estado: Opción** (propuesta de Claude; pendiente de Irene). Sustituye al boceto 1, que tenía una lista corta de escenarios. Pedido de Irene: "could we do something around the idea the educators have different scenarios with more detail".

Boceto: `docs/mockups/koolanga-educator-emergency.html`. Enlaces: `#lib` (biblioteca), `#scenario` (escenario 5), `#run` (simulacro en marcha) y `#report` (un informe hecho).

- **Este term, arriba**: dos huecos, Group A y Group B.
  - Hecho: escenario, fecha, duración, niños, con quién se hizo el reto y el botón Report.
  - Pendiente: los días que quedan del term y **un escenario sugerido** ("Suggested for you"), elegido porque:
    - no se ha hecho este año;
    - su reto médico encaja con un niño que está hoy, por ejemplo el 5, con Jack (epilepsia).
  - Botones: "See the scenario" y "Choose another".
- **Needs you**: un niño nuevo sin simulacro y las mejoras pendientes de simulacros anteriores (con su botón Done).
- **"2026 by term"**: una tabla de 4 terms × Group A/B con el número y el nombre corto de cada escenario hecho, con el color de su tipo. Se ve si se cumple y si se repiten escenarios.
- **Biblioteca de escenarios** ("All scenarios" o "Start a drill"):
  - Una tarjeta por escenario: número con el color del tipo, título, tipo, riesgo, el reto médico y **a qué niño suyo le encaja** ("fits Noah"), y si ya lo hizo y cuándo.
  - Filtros: All / Group A / Group B, los 4 tipos, "Fits my children" y "Not done this year".
  - Al final, "Write my own scenario".
- **El escenario**:
  - Una cabecera del color del tipo, la situación simulada, los pasos numerados y el reto médico en morado, con el niño al que encaja y el Tip.
  - Botones: Print y **Start the drill**.
- **Simulacro en marcha** (nuevo):
  - Un cronómetro.
  - **Headcount**: un toque por niño; apunta cuándo están todos.
  - **Los pasos como lista para marcar**, cada uno con la hora a la que se marcó.
  - El reto, con la casilla "We practised the challenge".
  - "Finish and write the report".
- **Emergency Drill Report** (6 bandas): se rellena solo con lo que pasó en el simulacro.
  1. El escenario: fecha, inicio y fin.
  2. Quién estaba: niños, otros adultos y el headcount ("All 4 accounted for after 2 min 40 s").
  3. Los pasos: los no hechos salen marcados y piden "why?".
  4. El reto médico: una fila por cada niño con condición; la del niño del reto va destacada con "How did it go?".
  5. Cómo fue y qué mejorar. La mejora pasa a Needs you.
  6. Firma.
- **Lista de simulacros pasados**: fecha, escenario (número y nombre), tipo, niños, duración, reto (con qué niño) y la mejora.

### Por decidir
- **Quién mantiene los escenarios.** Propuesta: el admin, como lista del servicio (se carga el folleto y se actualiza con cada versión), igual para todas las educadoras. Los que escribe una educadora quedan para ella, o el admin los puede pasar a la lista.
- **Las fechas de los terms**: de dónde salen (ajustes del servicio) y si son los terms escolares de WA.
- **Qué pasa si un term acaba sin los dos simulacros**: aviso a la coordinadora.
- **Si el cronómetro y la lista de pasos se usan de verdad durante el simulacro** (con el móvil en la mano) o la educadora prefiere rellenarlo después. El informe sirve de las dos maneras.
- Si el aviso de vencimiento también lo ve la coordinadora, y si la mejora pendiente avisa a alguien más.
- Datos de la muestra: los registros de muestra llevan nombres reales y no se copiaron; el boceto usa los niños de ejemplo.

## Pendiente
- **Cargar los 30 escenarios del folleto** (Irene, 03/12/2026: "we have a document with lots of scenarios. it would be great to include those when we code that part"). **Estado: Pendiente**, se hará al programar Emergency. El documento ya está localizado (arriba). En el boceto solo están completos los escenarios 5, 13 y 29; el resto tiene título, tipo, riesgo y reto.
