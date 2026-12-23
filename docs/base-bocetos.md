# Bocetos (mockups) del portal de la educadora

Creado: 04/12/2026, a petición de Irene: un solo sitio con todos los bocetos para trabajar con ellos a partir de ahora.

Este documento es **el índice**. Lo que se decide de cada pantalla sigue en su documento de tema (columna "Documento"). Cuando se haga o cambie un boceto, se añade o actualiza aquí su fila.

## Cómo verlos
- Están en `docs/mockups/`. Son HTML estáticos: no tocan la app ni la base de datos.
- Se ven con el servidor "mockups" de `.claude/launch.json` (`docs/mockups/serve.js`, puerto 4317). Si no abren, el servidor está parado: arrancarlo desde el panel del navegador o pedírselo a Claude.
- http://localhost:4317/ abre el inicio con el menú completo.
- **Capturas para PowerPoint**: abrir el enlace en Chrome o Edge, pulsar F11 (pantalla completa) y capturar la pantalla entera. Así ocupan toda la diapositiva 16:9.
- Claude los comprueba a 1536 × 864, que es lo que ve la pantalla de Irene a pantalla completa.
- Los enlaces con `#` abren directamente una parte del boceto (una ventana, otra vista).

## Estado
Todos están en **Opción** (propuestas de Claude) mientras Irene no diga otra cosa en el documento de cada tema. Nada está programado todavía.

## Inicio y calendario

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| **Inicio, menú completo (el actual)** | http://localhost:4317/ | `#all` (todos los bloques del menú abiertos) | `base-menu-basico.md` |
| **Coordinadora: inicio y menú** (nuevo, 04/12/2026) | http://localhost:4317/koolanga-coordinator-home.html | `#all` (todo abierto), `#diff` (marca en amarillo lo que la educadora no tiene) | `base-menu-basico.md` |
| **Ficha de la educadora: plegar y enlaces** (nuevo, 16/12/2026; Opción) | http://localhost:4317/nqsphere-team-file.html | `#docs` (Documents abierto) | `base-the-team.md` |
| Calendario | http://localhost:4317/koolanga-educator-calendar.html | `#week`, `#event`, `#due`, `#new` | `base-calendario.md` |
| Inicio con To do (versión anterior, menú básico) | http://localhost:4317/koolanga-educator-home-todo.html | | `base-menu-basico.md` |
| Inicio, primera versión (3 salidas) | http://localhost:4317/koolanga-educator-home.html | | `base-menu-basico.md` |
| Inicio con 10 salidas | http://localhost:4317/koolanga-educator-home-10.html | | `base-menu-basico.md` |
| Inicio con 4 medical needs | http://localhost:4317/koolanga-educator-home-med4.html | | `base-menu-basico.md` |

## Care

**NQSphere** (nuevos, 10/12/2026; Opción): un hilo por menú, lo común en `base-care.md`.

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| Medical Conditions | http://localhost:4317/nqsphere-care-medical-conditions.html | `#educator`, `#read`, `#coordinator`, `#new`, `#prepare`, `#suggestion`, `#history`, `#parent`, `#parent-sign`, `#design`, `#design-plan` | `base-medical-condition.md` |
| Support Plans | http://localhost:4317/nqsphere-care-support-plans.html | `#educator`, `#read`, `#ask`, `#assistant`, `#coordinator`, `#new`, `#prepare`, `#parent`, `#design`, `#design-plan` | `base-individual-support.md` |
| Parent Requirements | http://localhost:4317/nqsphere-care-parent-requirements.html | `#list`, `#child`, `#sign`, `#signed`, `#changed`, `#new`, `#renew`, `#todo`, `#coordinator`, `#coordinator-new`, `#parent`, `#parent-sign`, `#parent-new`, `#design` | `base-parent-requirements.md` |
| Court Order | http://localhost:4317/nqsphere-care-court-order.html | `#list`, `#new`, `#write`, `#history`, `#opened`, `#educator`, `#sign`, `#relief`, `#parent`, `#other-parent`, `#design`, `#design-parenting` | `base-court-order.md` |
| Medication | http://localhost:4317/nqsphere-care-medication.html | `#list`, `#due`, `#todo`, `#form`, `#new`, `#dose`, `#receive`, `#verbal`, `#child`, `#emergency`, `#archived`, `#coordinator`, `#todo-coordinator`, `#parent`, `#sign`, `#todo-parent`, `#design` | `base-medication.md` |
| Daily Routine | http://localhost:4317/nqsphere-care-daily-routine.html | `#educator`, `#here`, `#meals`, `#sleep`, `#check`, `#theirday`, `#calendar`, `#past`, `#edit`, `#coordinator`, `#coordinator-day`, `#parent`, `#design`, `#design-sleep` | `base-daily-routine.md` |
| Weekly Menu | http://localhost:4317/nqsphere-care-weekly-menu.html | `#educator`, `#copy`, `#publish`, `#print`, `#todo`, `#coordinator`, `#coordinator-week`, `#parent`, `#design` | `base-weekly-menu.md` |

**riskcare** (03/12/2026, rediseño de usabilidad; referencia):

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| Medical Conditions | http://localhost:4317/koolanga-educator-medical.html | `#plan` | `base-medical-condition.md` |
| Support Plans | http://localhost:4317/koolanga-educator-support.html | `#plan` | `base-individual-support.md` |
| Parent Requirements | http://localhost:4317/koolanga-educator-parent-requirements.html | `#doc`, `#new` | `base-parent-requirements.md` |
| Court Order | http://localhost:4317/koolanga-educator-court-order.html | `#plan` | `base-court-order.md` |
| Medication | http://localhost:4317/koolanga-educator-medication.html | `#doc`, `#dose`, `#receive` | `base-medication.md` |
| Daily Routine | http://localhost:4317/koolanga-educator-daily-routine.html | | `base-daily-routine.md` |
| Weekly Menu | http://localhost:4317/koolanga-educator-weekly-menu.html | `#publish`, `#parents` | `base-weekly-menu.md` |

## Safety

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| Daily Checklist | http://localhost:4317/koolanga-educator-daily-checklist.html | `#week`, `#print` | `base-daily-checklist.md` |
| Risk Assessments (lista) | http://localhost:4317/koolanga-educator-risk-assessments.html | `#library` | `base-risk-assessments.md` |
| Risk Assessment (personalizar una) | http://localhost:4317/koolanga-educator-ra.html | `#renew` | `base-risk-assessments.md` |
| Emergency | http://localhost:4317/koolanga-educator-emergency.html | `#lib`, `#scenario`, `#run`, `#report` | `base-emergency.md` |
| Incident | http://localhost:4317/koolanga-educator-incident.html | `#new`, `#draft`, `#returned` | `base-incident.md` |
| **Risk Assessments en NQSphere: inicio, cuadrícula por niño, lista, biblioteca, Readiness y settings** (nuevo, 23/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-ra.html | `#home`, `#careready`, `#mine`, `#new` (ventana New con buscador de sitios, 23/12), `#library`, `#analytics`, `#analytics-ra`, `#settings` | `base-risk-assessments.md`, `base-safe-care.md` |
| **El Risk Assessment por dentro, el formulario del padre y la biblioteca del admin** (nuevo, 23/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-ra-editor.html | `#editor`, `#parent`, `#admin-library` | `base-risk-assessments.md` |

## Knowledge Base

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| **Shared Files: explorador para gestionar, vista sencilla para educadoras y padres, permisos y espacio** (nuevo, 23/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-shared-files.html | Gestión: `#home`, `#folder`, `#icons`, `#details`, `#search`, `#empty`, `#context`, `#newfolder`, `#upload`, `#link`, `#move`, `#delete`, `#bin`, `#share`, `#props`, `#fileshare`, `#conflict`, `#viewas`, `#storage`, `#warn`, `#full`, `#traffic`, `#buy`, `#reduce`, `#ask`. Vista sencilla: `#educator`, `#e-folder`, `#e-search`, `#e-none`, `#parent`, `#phone`. Lectura obligatoria: `#mustread`, `#read`, `#read-done`, `#readlog`, `#newversion`, `#reread`. Master: `#platform` | `base-knowledge-base.md` |

## Plataforma

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| **Forms: motor de campos por servicio** (nuevo, 04/12/2026) | http://localhost:4317/nqsphere-forms-engine.html | `#list`, `#design`, `#preview` | `base-formularios.md` |
| **Listas: ordenar y filtrar desde la cabecera** (nuevo, 05/12/2026; vale para todas las listas) | http://localhost:4317/nqsphere-lists.html | `#list`, `#filter`, `#active`, `#dates` (versión 2: todas las columnas igual) | `base-listas.md` |
| **Reports: lista de informes por autorización** (nuevo, 05/12/2026; Opción) | http://localhost:4317/nqsphere-reports.html | `#list` (FDC admin), `#coordinator`, `#report` (Digital devices), `#report-coordinator` | `base-reports.md` |
| **Readiness: cuadro de cumplimiento dentro de Analytics** (nuevo, 21/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-readiness.html | `#admin`, `#coordinator`, `#drill` (Medical Conditions), `#people` (por persona), `#settings` (qué cuenta) | `base-readiness.md` |
| **Aspecto: antes y después de tres retoques comunes** (nuevo, 21/12/2026; aprobado por Irene y programado el mismo día, sin probar en pantalla) | http://localhost:4317/nqsphere-look.html | `#side` (uno al lado del otro), `#admin` (modo Admin en violeta); cada retoque se activa o desactiva con su casilla | `base-diseno.md` |
| **Color por área: cabecera, menú y tablas con grupos** (nuevo, 21/12/2026; cabecera B y menú A aprobados y programados el mismo día, sin probar en la app real; tablas con grupos, Opción) | http://localhost:4317/nqsphere-colour.html | `#care`, `#safety`, `#governance`, `#people`, `#learning`, `#master`, `#knowledge` (el área elegida cambia todo el boceto) | `base-diseno.md` |
| **Color por área, segunda parte: nombres de bloque del menú, tablas con grupos, Reports/Analytics y Admin** (nuevo, 21/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-colour-2.html | `#blocks`, `#tables`, `#reports`, `#admin` | `base-diseno.md` |
| **AI credit: en My profile y en la ficha de la persona** (nuevo, 09/12/2026) | http://localhost:4317/nqsphere-ai-credit.html | | `base-ai-credit.md` |

## Master Data

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| **Padre: lo que tiene que hacer en los planes de cuidado** (nuevo, 22/12/2026; Opción) | http://localhost:4317/nqsphere-parent-plans.html | — | `base-medical-condition.md` |
| **Children and Parents, diseño desde cero** (nuevo, 05/12/2026; Opción) | http://localhost:4317/nqsphere-children.html | `#list`, `#child`, `#child-today`, `#add`, `#person`, `#sheet`, `#educator`, `#educator-child`, `#assistant`, `#assistant-child`, `#parents`, `#parent`, `#todo` | `base-ninos-padres.md` |
| Children (riskcare, 03/12/2026; sustituido por el de arriba) | http://localhost:4317/koolanga-educator-children.html | `#child`, `#edit` | `base-ninos.md` |
| Parents (riskcare, 03/12/2026; sustituido por "Children and Parents") | http://localhost:4317/koolanga-educator-parents.html | `#list`, `#edit` | `base-padres.md` |
| Animals | http://localhost:4317/koolanga-educator-animals.html | `#edit` | `base-animals.md` |
| Transport (03/12/2026; sustituido por el de abajo) | http://localhost:4317/koolanga-educator-transport.html | `#car`, `#seat` | `base-hojas-pdf.md` |
| **Transport con el motor de formularios** (nuevo, 05/12/2026) | http://localhost:4317/nqsphere-transport.html | `#list`, `#dots`, `#archived`, `#vehicle`, `#vehicle-edit`, `#seat`, `#paper`, `#todo`, `#design`, `#file`, `#her`, `#assistant`, `#relief`, `#print`, `#no-licence`, `#licence-rule`, `#licence-skipped` | `base-transport.md` |
| Digital Devices (04/12/2026; sustituido por el de abajo) | http://localhost:4317/koolanga-educator-digital-devices.html | `#device` | `base-risk-assessments.md` |
| **Digital Devices con el motor de formularios y aprobación** (nuevo, 05/12/2026; ley de WA desde el 01/11/2026: solo aparatos autorizados o del servicio) | http://localhost:4317/nqsphere-digital-devices.html | `#list`, `#add`, `#sheet`, `#changes`, `#archived`, `#archive`, `#todo`, `#file`, `#her`, `#review`, `#inbox`, `#assistant`, `#relief`, `#print`, `#paper` | `base-digital-devices.md` |
| Other Adults (03/12/2026; sustituido por el de abajo) | http://localhost:4317/koolanga-educator-other-adults.html | `#edit` | `base-hojas-pdf.md` |
| **Other Adults con el motor de formularios** (nuevo, 05/12/2026) | http://localhost:4317/nqsphere-other-adults.html | `#list`, `#add`, `#edit`, `#file`, `#coordinator`, `#check`, `#print`, `#assistant`, `#relief`, `#todo`, `#design` | `base-other-adults.md` |
| **The Team, ficha por rol y Documents** (nuevo, 04/12/2026) | http://localhost:4317/koolanga-the-team.html | `#list`, `#educator`, `#relief`, `#coordinator`, `#assistant`, `#edit`, `#documents`, `#my-documents` | `base-the-team.md` |
| **Animals con el motor de formularios** (nuevo, 05/12/2026) | http://localhost:4317/nqsphere-animals.html | `#list`, `#dots`, `#archived`, `#sheet`, `#edit`, `#paper`, `#file`, `#her`, `#assistant`, `#print`, `#relief` | `base-animals.md` |
| **Plan rules: quién empieza, aprueba y firma cada plan** (nuevo, 19/12/2026; aprobado por Irene, programado el 19/12/2026: reglas, aprobación y aprobar y firmar; sin probar en pantalla) | http://localhost:4317/nqsphere-plan-rules.html | `#list` (Service Admin), `#educator`, `#approve` (aprueba y firma), `#approve-plain` (el servicio no firma), `#todo` | `base-reglas-planes.md` |
| **Dos modos para quien tiene dos roles: Coordinator y Admin** (nuevo, 20/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-modes.html | `#coordinator`, `#admin`, `#dark` (Admin con menú oscuro), `#avatar` (el cambio dentro del menú de la foto), `#jump` (un aviso del otro modo), `#single` (una sola función) | `base-usuarios-autorizaciones.md` |
| **Documents y My Documents** (nuevo, 04/12/2026; sustituye `#documents` y `#my-documents` de The Team) | http://localhost:4317/nqsphere-documents.html | `#check`, `#check-one`, `#people`, `#what`, `#ask`, `#ask-edit`, `#coordinator`, `#coordinator-people`, `#my`, `#upload`, `#todo` | `base-documentos.md` |

## Communications

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| **Noticeboard (Updates), diseño desde cero** (nuevo, 05/12/2026; Opción) | http://localhost:4317/nqsphere-noticeboard.html | `#feed`, `#feed-done`, `#parent`, `#admin`, `#new`, `#new-educator`, `#sent`, `#readers`, `#approve`, `#todo`, `#inbox` (opción B) | `base-updates.md` |
| **Notas y comunicaciones sobre la educadora: botón Log, ficha y "Before you go in"** (nuevo, 19/12/2026; Opción, sin programar) | http://localhost:4317/nqsphere-educator-log.html | `#quick`, `#situation`, `#task`, `#email`, `#call`, `#meeting`, `#file`, `#file-notes`, `#file-contacts`, `#file-todo`, `#headsup`, `#assessment`, `#todo`, `#educator`, `#educator-todo` | `base-notas-educadora.md` |

## Governance

| Pantalla | Enlace | Partes (#) | Documento |
|---|---|---|---|
| **Policies, diseño desde cero** (nuevo, 08/12/2026; Opción) | http://localhost:4317/nqsphere-policies.html | `#list`, `#policy`, `#edit`, `#publish`, `#review`, `#opening`, `#read` (educadora), `#skeleton` y `#load` (carga inicial) | `base-policies.md` |
| **Policies: revisión con IA** (09/12/2026; programado, Opción) | http://localhost:4317/nqsphere-policy-ai.html | `#review` (la revisión) | `base-policies.md` |
| **Platform: uso de la IA** (09/12/2026; programado, Opción) | http://localhost:4317/nqsphere-ai-usage.html | | `base-ai-credit.md` |
| **Meetings and Decisions** (nuevo, 08/12/2026; Opción) | http://localhost:4317/nqsphere-meetings.html | `#decisions`, `#search`, `#record` (por teléfono), `#email`, `#decision`, `#meetings`, `#agenda`, `#minutes`, `#actions`, `#educator` | `base-reuniones.md` |
| **Procedures** (nuevo, 09/12/2026; Opción) | http://localhost:4317/nqsphere-procedures.html | `#master` (Irene envía), `#first` (el admin edita y publica), `#view`, `#list`, `#new` (a mano), `#review` (un cambio), `#history`, `#read` (educadora), `#ours`, `#policies` | `base-procedimientos.md` |

## Menús sin boceto todavía
Del menú completo de la educadora (`base-menu-basico.md`), estos no tienen boceto:
- **Child Learning**: Planning Cycle, The Voice of the Child, Reporting, Resources Library.
- **Safety**: Child Safety Concern (nuevo, 04/12/2026), Visitor Records, Display, Change at the Residence, Home Assessments, Compliance Visits, Non-compliance.
- **Knowledge Base**: Guidelines, FAQs, Community.
- **Governance**: Roles and Responsibilities, Reflective Practice.
- **Quality**: Vision, QIP. **Reconciliation**: Vision, RAP.
- **People**: My Team (nuevo, 04/12/2026: su assistant y su relief educator), Growth Plan, My Training, Courses, Collaboration, Strengths.
- **Comunicación**: Chats, Helpdesk, Got a Good Idea? (Noticeboard ya tiene boceto, 05/12/2026)
- **Otros roles**: coordinadora (revisar RA, incidentes, propuestas de Medical Conditions) y padres (firmar incidentes, aviso de renovación). El repositorio de plantillas de RA del admin y el authority form del padre ya tienen boceto (`nqsphere-ra-editor.html`, 23/12/2026).

## Reglas comunes de los bocetos
- Texto visible en inglés; los documentos, en español.
- Mismo aspecto en todos: menú lateral blanco, fuente Inter, iconos Tabler, rojo y naranja solo para avisos.
- Niños de ejemplo: Leo Brown (anafilaxia), Mia Chen (diabetes tipo 1), Noah Reid (asma), Jack Taylor (epilepsia), Ava Smith y Emma White (nueva). Educadora: Sarah Jones. "Hoy" es el jueves 03/12/2026.
- Nunca se copian datos reales de las muestras (PDF) a los bocetos.
