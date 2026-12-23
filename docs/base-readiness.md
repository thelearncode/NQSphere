# Readiness: el cuadro de cumplimiento del servicio (menú Readiness, antes Analytics)

Creado: 21/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (propuesta de Claude, provisional) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: http://localhost:4317/nqsphere-readiness.html (partes `#admin`, `#coordinator`, `#drill`, `#people`, `#settings`). **Construida la primera versión el 21/12/2026** (ver "Construido"): el boceto tiene más de lo que hay hoy.

## Decidido (Irene, 21/12/2026, en el chat)
- **Se llama Readiness** ("ok al nombre de readiness") y se construye ("contruyelo").
- **Un plan que vence en menos de 30 días cuenta como completado** ("si, es completado"). Sale en naranja (Expiring).
- **Lo no completado ("pendiente") es** un niño nuevo que aún no tiene plan, o algo vencido ("dues"). Eso es Gap (rojo). In progress (azul) es lo que alguien ya está haciendo: borrador, con la coordinadora, esperando al padre.
- Las preguntas 3 a 6 (qué es crítico, tendencia, vista de la educadora, cualificación) **no las contestó**: se construyó con mis recomendaciones y siguen como **Opción**.

## Lo que pidió Irene (21/12/2026)
- Un cuadro como el "Compliance Dashboard" de la demo de NEST x PolicyPass (captura en el chat): un porcentaje general, una tarjeta con anillo por cada cosa que se exige ("12 of 14 complete"), una columna de alertas (Missing info, Expiring soon) y Export PDF.
- Con **otro nombre**, y dentro de **Analytics**.
- Que podamos **identificar nuestros parámetros**: los cursos obligatorios, los Medical Conditions completados ("no dues o pendientes"), y lo mismo con Individual Support, Parent Requirements, Court Order, Risk Assessments, Growth, etc. Pidió más ideas de parámetros, una lista y un boceto.

## Lo que hace distinto al nuestro (Opción de Claude)
La demo solo mira **personas** (el equipo: documentos y cursos). Nosotros tenemos cuatro "cosas que contar": **personas**, **niños**, **casas** (cada educadora) y **el servicio**. Por eso el cuadro tiene cuatro áreas, cada una con su propio "de cuántos":
- Medical Conditions se cuenta sobre los niños que necesitan uno, no sobre todos los niños.
- Los Risk Assessments, sobre las casas (6 tipos por casa).
- First aid, sobre las personas a las que se les pide.

## Decisiones de diseño que cambio respecto a la demo (dicho explícitamente, como pide CLAUDE.md)
1. **El % general no manda solo.** En la demo el 35% está arriba y grande, y es una media: con un 95% general puede haber un niño con anafilaxia sin plan. Propuesta: el % general se queda (da la foto), pero justo debajo hay una franja roja **Critical gaps** con los incumplimientos que importan aunque la media sea alta (WWCC caducado, niño con condición grave sin plan, Risk Assessment de agua caducado…). Las tarjetas "críticas" llevan una banderita. **Contra:** hay que decidir qué es crítico (pregunta 3).
2. **Cuatro colores, no dos.** La demo solo distingue hecho / no hecho. Aquí cada comprobación es **Valid**, **Expiring** (válida hoy, acaba en 30 días), **In progress** (alguien está en ello: borrador, con la coordinadora, esperando al padre) o **Gap** (falta o caducó). Así una coordinadora ve qué depende de ella (In progress) y qué es un agujero de verdad (Gap). Es lo que ya calculan los To do.
3. **Nada que configurar para cursos y documentos.** Lo obligatorio ya se dice en **Training > What we ask for** y **Documents > What we ask for** (por rol). El cuadro lo lee de ahí: una tarjeta por cada cosa que se pida, sin segunda lista que mantener. La pantalla `#settings` solo decide el resto (Required o Recommended, y si se sigue o no).
4. **Cada tarjeta abre la lista que ya existe**, filtrada (`#drill`: Medical Conditions). Ninguna pantalla nueva por tarjeta. Cumple `base-listas.md` (lista común con filtros en la cabecera) y `base-reports.md` (Export Excel y Print de la lista común).
5. **Un solo cuadro para todos los roles, con distinto alcance** (como Reports): la coordinadora ve solo sus educadoras (`team_links`), el FDC admin todo el servicio. Una tarjeta solo sale si la persona puede abrir ese menú y el servicio tiene el módulo (el mismo filtro que el motor de To do).

## Dónde va y cómo se llama
- **Opción**: primera página de **Analytics** (la entrada `analytics` del menú, cadena `ANALYTICS.VIEW`, que ya tienen coordinadora y admin). Más adelante Analytics puede tener más pestañas (gráficos de tendencias); Readiness es la primera.
- **Nombre**: no usar "Compliance" ni "Dashboard": chocan con **Compliance Visits** (Safety) y con **Dashboards** (los avisos). Opciones:
  - **Readiness** (mi recomendación): responde a "¿estamos listos para una visita hoy?". Corto, no choca con ningún menú.
  - **Service Health**: más suave, pero suena a salud/medicina en un servicio de cuidado infantil.
  - **Compliance Pulse**: vuelve a usar "Compliance".
  - **Scorecard**: suena a nota, y la nota se discute ("¿por qué un 82?").
- Diferencia con lo que ya existe: **To do** = lo que ella tiene que hacer; **Service overview** (Home) = lista de cosas que seguir; **Reports** = listas para exportar; **Readiness** = el porcentaje y dónde está el agujero. Cada fila de Service overview y cada tarjeta de Readiness leen lo mismo (los providers de `lib/todo/providers/*`), no se calcula dos veces con reglas distintas.

## Qué cuenta como "completado" (Opción, con una pregunta abierta)
- **Valid** = hecho, firmado y dentro de fecha.
- **Expiring** = sigue válido hoy pero acaba en 30 días (la misma ventana que To do). **Cuenta como válido** y sale en naranja.
- **In progress** = en marcha (Draft, With coordinator, Waiting for the parent, To check). **No cuenta todavía.**
- **Gap** = falta o caducó. No cuenta.
- % de una tarjeta = (Valid + Expiring) / total.
- **Pregunta 1 abierta**: Irene dijo "completados (no dues o pendientes)". ¿Un plan que vence en 20 días cuenta como completado? Mi recomendación: sí (legalmente vale hoy y es lo que mira una inspección), pero en naranja. Alternativa: que **no** cuente hasta renovarlo; pro: el % baja antes y obliga a renovar con margen; contra: un 100% real nunca se ve porque siempre habrá algo a punto de caducar.

## La lista de parámetros (Opción de Claude)

"Existe hoy" = el dato ya está en NQSphere (lo he mirado en `app/(app)` y en los docs base el 21/12/2026). **Con lo que existe hoy se pueden calcular 20 de las 29 tarjetas**; las demás llegan el día que exista su menú (Safety, Quality y Child Learning no están construidos todavía).

### Personas (se cuenta sobre las personas a las que se les pide)
| # | Parámetro | Es válido cuando | De dónde sale | Existe hoy |
|---|---|---|---|---|
| 1 | Working with Children Check | Documento en fecha y comprobado | Documents > What we ask for | Sí |
| 2 | **Cada documento obligatorio por rol** (police check, ID, seguro, etc.) | Subido, comprobado, en fecha | Documents > What we ask for | Sí (una tarjeta por documento) |
| 3 | **Cada training obligatorio** (First aid, CPR, Anaphylaxis & asthma, Child protection, Safe sleep…) | Certificado o curso en fecha | Training > What we ask for | Sí (una tarjeta por training) |
| 4 | Cualificación mínima (Cert III o más) | Título en el expediente | The Team (campo nuevo) | **No** (Pendiente: pregunta 6) |
| 5 | Policies leídas (versión actual) | Leída la versión vigente de cada política | Governance > Policies | Sí |
| 6 | Growth Plan al día | Plan firmado y check-ins a tiempo | People > Growth Plan | Sí |
| 7 | Digital devices aprobados | Todos los aparatos aprobados | Master Data > Digital Devices | Sí |
| 8 | Compliance visit en los últimos 12 meses | Visita firmada | Safety > Compliance Visits | No |
| 9 | Onboarding terminado | Todos los pasos hechos | People > Onboarding | No |

### Niños (se cuenta sobre los niños a los que les toca)
| # | Parámetro | Es válido cuando | De dónde sale | Existe hoy |
|---|---|---|---|---|
| 10 | Registro y emergency contacts | Formulario completo, un emergency contact y quién puede recogerlo | Master Data > Children | Sí |
| 11 | Immunisation record | Documento en fecha y comprobado | Master Data > Children (documents it needs) | Sí |
| 12 | **Medical Conditions plan** | Plan **Active** y firmado (sobre los niños con condición médica) | Care > Medical Conditions | Sí |
| 13 | **Support Plans** | Plan Active y firmado (sobre los niños con necesidad de apoyo) | Care > Support Plans | Sí |
| 14 | **Parent Requirements** | Todo lo pedido firmado por los padres y en fecha | Care > Parent Requirements | Sí |
| 15 | **Court Order** | Orden registrada, en fecha y leída por la educadora (sobre los niños que tienen una) | Care > Court Order | Sí |
| 16 | Medication authorisations | Autorización firmada y en fecha (sobre los niños con medicación) | Care > Medication | Sí |
| 17 | ~~Daily Routine (menores de 2 años)~~ | **Descartado** (Irene, 21/12/2026: "daily routine no me interesa"; no es obligatorio) | Care > Daily Routine | — |
| 18 | Planning cycle al día | Ciclo hecho a tiempo | Child Learning > Planning Cycle | No |

### Casas (cada educadora; se cuenta sobre las casas)
| # | Parámetro | Es válido cuando | De dónde sale | Existe hoy |
|---|---|---|---|---|
| 19 | **Risk Assessments de la casa** (los 6 tipos: Residence, Water hazard, Sleep and rest, Digital devices, Animals, Transport) | Approved y en fecha | Safety > Risk Assessments | No |
| 20 | Excursiones con todos los padres firmados | Todas las firmas | Safety > Risk Assessments | No |
| 21 | Daily Checklist (últimos 7 días) | Hecha cada día trabajado | Safety > Daily Checklist | No |
| 22 | Emergency: simulacro en 12 meses | Un simulacro registrado | Safety > Emergency | No |
| 23 | Home assessment de este año | Hecha este año natural | Safety > Home Assessments | No |
| 24 | Non-compliance puntos resueltos a tiempo | Resueltos antes de su fecha | Safety > Non-compliance | No |
| 25 | ~~Vehículos y mascotas~~ **Descartado** (Irene, 21/12/2026: "transport y animales no me interesa"). Otros adultos (checks) queda sin conectar | Documentos en fecha | Master Data > Other Adults | Sí |

### Servicio
| # | Parámetro | Es válido cuando | De dónde sale | Existe hoy |
|---|---|---|---|---|
| 26 | Policies revisadas en fecha | Revisada antes de su fecha de revisión | Governance > Policies | Sí |
| 27 | Procedures al día | Publicado y vigente | Governance > Procedures | Sí |
| 28 | Acciones de reuniones a tiempo | Hechas antes de su fecha | Governance > Meetings and Decisions | Sí |
| 29 | Worker Register completo | Cada persona registrada con lo pedido | Governance > Worker Register | No |
| 30 | Self-Assessment (7 áreas) escrita y QIP/RAP a tiempo | Cada área con su autoevaluación; acciones a tiempo | Quality y Reconciliation | No |
| 31 | Complaints respondidas a tiempo | Dentro del plazo del servicio | Governance > Complaints | No |

(En el boceto, las filas 8, 9, 18, 25, 30 y 31 salen como "Later", apagadas, en `#settings`. La 25 sale así porque sus datos existen pero falta cablearlos al cuadro.)

### Contadores (sin porcentaje: no hay "de cuántos")
Salen en una fila aparte, "Things to keep an eye on": incidents esperando firma de un padre, Child Safety Concerns abiertos, complaints abiertas, Changes at the Residence sin comunicar.

## Otras ideas de parámetros (por si faltan)
- **Padres en la app**: familias invitadas que ya entraron (para avisos y firmas).
- **Noticeboard**: updates que había que confirmar y no se han confirmado.
- **Documentos de la casa**: seguro de responsabilidad, registro del servicio.
- **Ratios y roster**: educadoras con más niños de los permitidos (cuando exista Roster).
- **Care Exceptions** abiertas (Governance).
- **Tiempo de respuesta**: días que tarda de media una coordinadora en aprobar (útil para el servicio, no es "cumplimiento").
- **Pendiente de Irene**: qué otros documentos o formularios del servicio cuentan como "obligatorios" y no están en esta lista.

## Qué se ve en el boceto
- **`#admin`**: cabecera (anillo con el % general y cuatro cifras: Valid, Expiring, In progress, Gaps), leyenda de colores, franja **Critical gaps**, cuatro áreas con sus tarjetas (anillo de cuatro colores, "11 of 12 valid", Required o Recommended, banderita si es crítica), "Things to keep an eye on", y a la derecha **Needs attention** (Gaps, Expiring, Waiting) y Team qualifications. Botones What counts y Export PDF.
- **`#coordinator`**: el mismo cuadro, solo con sus educadoras.
- **`#drill`**: la tarjeta de Medical Conditions abre la lista, con filtros por colores (All, Valid, Expiring, In progress, Gap), columna "Who has it now", Export (Excel) y Print.
- **`#people`**: una fila por persona y una columna por cosa pedida, con cuadraditos de color. Es la vista que la demo no tiene y la que más ayuda a una coordinadora ("mira los rojos").
- **`#settings`**: qué se sigue y Required o Recommended (lo de cursos y documentos solo se lee, viene de What we ask for).

## Cómo se calcula (Opción, mismo criterio que To do)
- **Se calcula al abrir, no se guarda** (Irene, 04/12/2026, para To do: "me gusta más al momento"). Pro: nunca está desfasado. Contra: una consulta por módulo; si un día va lento, ese módulo pasa a una tabla de resumen.
- Cada módulo aporta una función "mis comprobaciones" que devuelve, por cada tarjeta, los cuatro números (valid, expiring, in progress, gap) y la lista de filas para el `#drill`. Se apuntan en **un solo fichero** como los providers de To do.
- Ya hay trabajo hecho que se reutiliza: To do y Service overview ya distinguen "mío / seguimiento", las fechas de 30 días y los estados de cada plan.

## Lo que no está en esta primera propuesta (Pendiente)
- **Tendencia** (el % de hace 4, 8, 12 semanas). Necesita guardar una foto diaria del cuadro (una tabla). Pro: es lo que enseña a un regulador que el servicio mejora. Contra: una tabla más y un proceso diario. Recomiendo hacerlo en una segunda fase.
- **Vista de la educadora** ("My readiness", solo lo suyo). Se reutiliza el mismo componente con alcance "solo yo". Hoy la educadora no tiene Analytics.
- **Export PDF** del cuadro (mismas reglas que la hoja impresa de Reports: sin cabecera ni pie del navegador).

## Preguntas para Irene (en lenguaje sencillo)
1. **¿Un plan que vence en menos de 30 días cuenta como completado?** Mi recomendación: sí, en naranja. Alternativa: no.
2. **¿Te gusta "Readiness"?** O prefieres otro de la lista de arriba.
3. **¿Qué es crítico?** Mi propuesta (lleva banderita y sale en la franja roja aunque el % sea alto): Working with Children Check, Medical Conditions, Court Order, Medication, y los Risk Assessments de agua cuando existan. ¿Quitas o añades alguno?
4. **¿Dejamos la tendencia para una segunda fase?** (recomendado)
5. **¿Va solo para coordinadora y admin por ahora?** (recomendado; la educadora después, con el mismo componente)
6. **Cualificación mínima**: ¿se pide como un documento más en Documents (el título, con "Required" para Educator) o como un campo "Highest qualification" en The Team? Documento: no hay nada que construir y caduca/se comprueba como el resto. Campo: permite contar Cert III / Diploma / Bachelor (el panel Education de la demo).

## Risk Assessments en Readiness (23/12/2026)

Boceto: http://localhost:4317/nqsphere-ra.html#analytics (el cuadro) y `#analytics-ra` (el detalle). **Sin programar.**

**Decidido** (Irene, 23/12/2026):
- Los ratios de RA van **en la sección Analytics que ya existe**.
- **Dos ratios** sobre los RA que el servicio marca como obligatorios: los que **no están creados** y los que **no están firmados**. Sustituye a la fila 19 de la lista de parámetros (6 tipos fijos).
- Las excursiones **no son obligatorias**, pero se ve **cuántos niños no han firmado** (fila 20, sin porcentaje).

**Opción** (Claude):
- En el área Safety, dos tarjetas ("Mandatory risk assessments created" y "… signed") y un contador de niños sin firmar una excursión.
- **Dónde va el detalle** (Irene preguntó cuál es el mejor sitio): en la página que abren esas tarjetas, como las demás (`/analytics/<tarjeta>`), con las vistas By educator, Not created, Not signed y Excursions. Es lo que Claude recomienda; una segunda pestaña en Analytics repetiría las cifras.
- Un obligatorio de agua sin crear sale en la franja roja.

**Segunda ronda** (Irene, 23/12/2026):
- **Decidido**: las firmas de excursiones son **un parámetro más**: sobre las excursiones creadas y enviadas, qué porcentaje está firmado y cuántas faltan. Sustituye al contador de "children still to sign".
- **Decidido**: el menú **Analytics pasa a llamarse Readiness**. **Hecho en la app** (`lib/menu/definition.ts`; la dirección `/analytics` y el permiso no cambian).
- **Opción** (Claude): tarjeta "Excursion forms signed" en Safety, marcada "Not mandatory". Se cuenta **por autorización enviada** (un niño en una excursión) y no por excursión entera, porque un solo niño sin firmar la dejaría en 0. **No suma en el % general**, porque no es obligatoria. Al abrirla, una fila por excursión con "10 of 11", quién falta y Remind.

## Las cuatro palabras (23/12/2026)

**Decidido** (Irene, 23/12/2026, "Sí, cámbialo"): Readiness usa las mismas cuatro palabras que la leyenda de Risk Assessments: **All good** (antes Valid), **Renewal soon** (antes Expiring), **In progress** y **Action needed** (antes Gap). **Hecho en la app** (las palabras están en `lib/readiness/types.ts`). Donde este documento dice Valid, Expiring o Gap, son los nombres de dentro del código.

**Opción** (Claude):
- "Valid today", "x of y valid" y "% valid" se quedan: son el porcentaje, que suma All good y Renewal soon. "All good today" parecería que solo cuenta los verdes.
- La franja roja se llama **Critical actions needed**.
- En "Needs attention" el número va **encima** de la palabra: las tres no cabían en una línea.

**Probado**: eslint y tipos de los ficheros de Readiness; las tres pestañas, medidas en el navegador. **No probado**: la pantalla con datos (la app pedía iniciar sesión).

## Construido (21/12/2026, primera versión)
Sin SQL nuevo: lee lo que ya existe, con la sesión de quien mira (RLS) y los mismos filtros de menú que To do.
- **Pantallas** (`ANALYTICS.VIEW`, el menú Analytics ya existía y ahora abre esto en vez de "not built yet"):
  - `/analytics` (`app/(app)/analytics/page.tsx`): anillo con el % de "valid today", cuatro cifras, leyenda, franja **Critical gaps**, tarjetas por área y panel **Needs attention** (Gaps, Expiring, In progress).
  - `/analytics/<tarjeta>` (`app/(app)/analytics/[key]/page.tsx`): la lista de esa tarjeta con la lista común (ordenar, filtrar, buscar, Export to Excel y Print), una fila por persona o niño, con Readiness, dónde está, hasta cuándo vale y quién tiene el siguiente paso. Cada fila abre la ficha o el plan.
  - `/analytics/people`: una fila por persona y una columna por cada cosa que se pide (cuadraditos de color), con % válido y nº de gaps.
- **Código**: `lib/readiness/types.ts` (los cuatro estados y las sumas, puro), `lib/readiness/sources.ts` (qué cuenta cada menú), `lib/readiness/engine.ts` (`getReadiness`, una vez por petición, se calcula al abrir, nada se guarda), `components/readiness/*`.
- **Qué cuenta hoy** (cada fuente va atada a su menú, como los providers de To do, y se apunta en `READINESS_SOURCES`):
  - **People**: una tarjeta por cada **documento** obligatorio (Documents > What we ask for) y por cada **training** obligatorio (Training > What we ask for), según el rol de cada persona. Solo cuenta lo obligatorio para esa persona.
  - **Children**: **Medical Conditions, Support Plans, Parent Requirements y Court Order**. Cuenta los niños con esa necesidad marcada en su ficha, o que ya tienen un plan. Un niño con dos planes vale lo que el peor. Un niño sin plan = Gap ("No plan"). Se cuenta con los mismos días que To do (Renewal due a 30 días, Review overdue después, y las fechas que caducan dentro del plan).
  - **Alcance**: el Service Admin ve todo el servicio; una coordinadora, lo que sus menús le dejan leer (`peopleICheck` y la RLS de los planes), como Documents y Reports.
- **Segunda tanda (21/12/2026, Irene: "conecta Medication, Daily Routine, Policies, Growth Plan, Digital Devices, Transport y Animals")**. Ficheros: `lib/readiness/sources-care.ts`, `sources-team.ts` y `sources-governance.ts`; la lista sigue en `READINESS_SOURCES`. Las reglas son las del To do de cada menú. Todo lo que sigue son **Opción** mía hasta que Irene lo confirme. **Daily Routine, Transport y Animals se conectaron y se quitaron el mismo día** (Decidido, Irene, 21/12/2026: "transport y animales no me interesa. daily routine no me interesa"): no están en el cuadro ni se calculan.
  - **Medication** (Children, tres tarjetas, un hecho por niño; si tiene dos medicinas cuenta la peor):
    - *Medication authorisations signed*: firmada = valid; solo verbal = In progress; sin firmar y con la fecha de inicio ya pasada = Gap; sin firmar y aún sin empezar = In progress. **Crítica**.
    - *Medication received and in date*: caja sin recibir y ya empezada = Gap; caja caducada = Gap; caduca en 30 días = Expiring; en fecha = valid. **Crítica**.
    - *Doses recorded*: solo medicinas con días fijos; un día de las dos últimas semanas sin su dosis anotada = Gap. No es crítica (en To do también es naranja).
  - **Policies read (current version)** (People): por persona, usando `policy_pending_reads_of` como el To do. Pendiente de una política ya vigente = Gap; pendiente de una que aún no entra en vigor = In progress; nada pendiente = valid.
  - **Policies reviewed on time** (Governance, solo quien gestiona las políticas): una fila por política publicada y página de apertura. Revisión vencida o sin fecha = Gap; a 30 días = Expiring; el resto valid. Los borradores no cuentan.
  - **Growth Plan up to date** (People): un hecho por educadora con un plan **abierto** (solo las de la coordinadora o las que ve el admin; no el suyo propio, como en To do). Autoevaluación sin escribir, metas sin enviar, devuelto, esperando a la coordinadora o cierre a medias = In progress; check-in tarde = Gap; check-in a 30 días = Expiring; al día = valid. Una educadora **sin plan no cuenta**: nada dice que todas deban tener uno.
  - **Digital Devices approved** (People): un hecho por persona con aparatos; vale lo que el peor de ellos. Aprobado = valid, esperando o con cambios pedidos = In progress, rechazado o sin enviar = Gap; más las fechas que caducan. Lee desde el menú **The Team** (la coordinadora no abre las pantallas de la educadora; es lo que ya hace el To do del equipo) y respeta la RLS de quien mira.
  - **Car seats in date** (People; **Decidido**, Irene, 23/12/2026: "Sí, añádelos"): un hecho por educadora con alguna silla; vale la peor. Caducada = Gap; a 30 días = Expiring; en fecha = valid. Solo las sillas: vehículos y animales siguen fuera (21/12/2026).
- **Crítico** (Opción): los gaps de **Working with Children Check** (por el nombre del documento), **Medical Conditions** y **Court Order** salen en la franja roja. El Working with Children Check se reconoce por el **nombre** del documento (`/working with children|wwcc/`): si el servicio lo llama de otra forma, no sale como crítico. Pendiente: una marca "crítico" en el tipo de documento.
- **Probado**: `npm run typecheck` y `eslint` de los ficheros nuevos, limpios. En pantalla, con el servidor de desarrollo y los datos reales del servicio, como Irene en modo Coordinator (que ve "The whole service"): `/analytics`, la lista de Medical Conditions y `/analytics/people` cargan sin errores de consola y dan cifras coherentes con lo que hay (casi todo son gaps: aún no se han subido documentos).
- **Probado de la segunda tanda**: typecheck y eslint limpios. En pantalla, `/analytics` carga sin fuentes caídas con las nuevas: salen **Policies read** (45 de 45, nadie tiene nada pendiente) y **Policies reviewed on time** (55 de 61; el listado de esa tarjeta carga y oculta la columna que no aplica). Medication, Growth Plans y Digital Devices no tienen datos en este servicio de prueba, así que **no salen tarjetas**.
- **No probado de la segunda tanda**: las reglas de Medication, Growth Plan y Digital Devices **con datos reales** (ni una fila los ejercita hoy); la tarjeta de Policies read con alguien que tenga algo pendiente; el aspecto de las tarjetas nuevas; la carga con muchos datos (Policies read hace una llamada por persona: 45 hoy).
- **No probado**: el alcance de una coordinadora que solo ve sus educadoras (la sesión de prueba ve todo el servicio); un servicio con datos "completos" (colores valid y expiring con datos reales); Export a Excel y Print de estas listas; el aspecto en pantalla grande (el panel era estrecho) y en iPad. La primera carga en desarrollo tarda unos segundos (compila la ruta y lee todos los menús); con datos reales conviene medirla.

## Todavía no incluido (Pendiente)
- **Tarjetas sin menú construido** (7 de Safety, cualificación, Worker Register, Quality, Complaints...): llegan cuando exista su menú; basta añadir una fuente en `lib/readiness/sources.ts`.
- **Con datos pero sin conectar**: registro de los niños e immunisation, Procedures, acciones de reuniones y Other Adults (es poco código con el lector genérico de `sources-team.ts`; no se añadió porque no estaba en el encargo).
- **What counts** (`#settings` del boceto: Required o Recommended, seguir o no). Hoy todo lo que sale es Required por lo que dice What we ask for y las reglas de Care.
- **Export PDF** del cuadro, **tendencia**, **vista de la educadora**, **"Things to keep an eye on"** (contadores) y el panel de cualificaciones.