# Alta de un servicio nuevo, paso a paso

**Estado: Opción** (Claude, 19/12/2026, a petición de Irene: "quiero una guía detallada"). Nada de esto es "Decidido" hasta que Irene lo diga. Está sacado de los documentos `base-*` y del código; **no se ha probado entero en pantalla**. Donde algo no está comprobado, se dice.

## La idea en una frase
Irene prepara en Platform todo lo que es de NQSphere y de ese servicio. El Service Admin prepara lo que es del servicio. **La única invitación que sale al principio es la del Service Admin**; las del equipo salen al final, cuando todo está listo (Irene, 18/12/2026: "si se envía ahora aún no ha dado tiempo a configurar nada").

## Quién hace qué (por qué el orden importa)
- **Platform (Irene)**: servicio, módulos, logo, certificado, formularios base y sus copias, lista de documentos de NQSphere, roles y autorizaciones, excepciones de cada persona, policies y procedimientos del servicio.
- **Service Admin**: la lista de documentos **de su servicio** (la copia de la de NQSphere), su equipo (alta e importación), a quién invita y cuándo. **No puede** cambiar los paquetes de autorizaciones de los roles ni las excepciones de una persona: eso es de Irene (`lib/people/access.ts`).
- **Irene no puede importar un Excel** de un servicio: la importación es solo del Service Admin del servicio (Irene lo acompaña).

---

## Fase 0. Lo que se hace una sola vez, para todos los servicios
Si ya está hecho para el servicio anterior, solo se revisa.

1. **SQL ejecutado** en Supabase: estado "Not invited" en `app_users` y la tabla `team_document_pending` (la WWC del Excel). Sin el segundo, la WWC del Excel no se guarda.
2. **Roles y autorizaciones** (Platform → Roles). Comprobar los cinco roles del equipo y sus cadenas:
   - **Service Admin**: gestionar The Team (`MASTER_DATA.THE_TEAM.MANAGE`), gestionar Documents (`MASTER_DATA.DOCUMENTS.MANAGE`) y ver todos los datos del servicio (`SERVICE.ALL_DATA`), además de lo de su menú.
   - **Coordinator, Educator, Assistant, Relief**: lo que abre cada uno.
   - Las cadenas son **globales**: lo que cambias en un rol vale para todos los servicios. Una cadena solo abre pantalla si el servicio tiene contratado el módulo que la lleva (columna "Opens" en Modules).
3. **Lista de documentos de NQSphere** (Platform → Documents). Para cada documento: a qué roles se pide, si es obligatorio u opcional por rol, si pide número, y cómo es la caducidad. **La WWC**: pedida al rol Educator (y a quien más toque), obligatoria, con número y con fecha de caducidad escrita a mano. Si no pide número, la tarjeta no mostrará el campo.
   - **Lista de partida cargada el 19/12/2026** (SQL dado a Irene, copiada de los documentos de la app vieja, sin los de training): Application Form, Membership Agreement, Fee Schedule, Bank Details, WWC, Police Check Educator, Public Liability, Safety glass evidence, Evacuation Floor Plan, Rental Authority, HLTAID012, CPR, ECE Qualification, Membership Certificate, Home Business Approval - Council, Kitchen Approval - Council, Drivers Licence, Vehicle Registration, Emergency Bushfire Plan y Home Assessment. Los roles, si es obligatorio y la caducidad de cada uno son una **Opción** de Claude (la captura solo traía los nombres): Irene los revisa en Platform → Documents. Quedaron fuera "WWC Adult 1" y "Police Check Adult 1" (son de Other Adults) y los de training. **Training** (SQL del 19/12/2026, Irene: "ponme en training el first aid, el CPR y…"): CPR y First Aid (HLTAID012) pasan a la lista de Training de NQSphere, junto con Mandatory Reporter Training, Geccko Child Safety Training 1 & 2, Geccko Advanced Training 3 & 4, Supervision Training (Annual), Food Handling, Sun Smart y Safe Sleeping. Caducidades: solo CPR y Supervision Training con 1 año; el resto sin caducidad hasta que Irene diga otra cosa (**Pendiente**).
4. **Lista de formación y cursos** (Platform → Courses y la lista de training), si el servicio va a usar Training.
5. **Formularios**: no hay que publicar nada. Los formularios que hemos ido creando (The Team · team member con "Registrations", My Home, Animals, Digital devices, Child, Contact, Weekly menu, Medication…) viven en el código como diseño **Standard** y **todos los servicios lo usan solo** (en Platform → Forms sale "Not started · services use the Standard design"). Solo hay que revisar que **ningún formulario tenga una base publicada antigua** (ver Fase 2).
6. **Correo**: plantillas de invitación y de contraseña de Supabase (bocetos en `docs/mockups/nqsphere-email-supabase-invite.html` y `-reset.html`), SMTP con Resend, remitente verificado. Mirar el límite de correos por hora (de memoria 30; sin comprobar) y el plan de Resend (de memoria 100 al día en el gratis; sin comprobar).
7. **Buscador de direcciones** (Geoscape): la clave puesta, si no las direcciones del Excel quedan como "manual".

## Fase 1. Crear el servicio (Irene, Platform → Services)
8. "New service": nombre, código, zona horaria. Después: dirección (Geoscape), teléfono, email, **estado Active** (hasta que no está Active no se puede añadir a su Service Admin).
9. **Módulos** del contrato: "Add" con fecha de inicio **de hoy o anterior** (con fecha futura todavía no abre nada). Mirar la columna "Opens" para ver qué bloques del menú tendrá. Basic es obligatorio.
10. **Logo** y **certificado** (se ven en la cabecera, en los documentos y en los correos).
11. **Growth Plan flow** y **temas de policies** del servicio, si los usa.
12. **Policies**: subirlas y asignar al servicio las que tocan; asignar en el master del servicio las policies concretas de cada curso.
13. **Procedimientos** (Services → el servicio → Procedures): publicar los del servicio.

## Fase 2. Formularios (Irene, Platform → Forms)
**Estado: Decidido** (Irene, 19/12/2026: "estos forms deben estar publicados para todos los servicios; no me hagas tener que publicarlos yo; luego duplicaré para un servicio si no le gusta"). Cómo funciona, por orden: la **copia propia del servicio** (publicada) → la **base publicada** de Irene → el diseño **Standard** del código. Sin hacer nada, todos usan el Standard, incluidos los campos nuevos (ABN, PRODA ID, CCS Person ID, CRN).
14. **No publicar nada** para un servicio nuevo. **Decidido** (Irene, 19/12/2026: "todos son templates míos como master, quiero que estén todos en estado publicado"): en Platform → Forms, el botón **"Publish all Standard designs (N)"** crea y publica de una vez la base de todos los formularios que no la tienen, tal como está hoy el Standard. Se pulsa una vez. Aviso (ya dado a Irene): una base publicada ya no recibe lo que se añada después al Standard en el código; cada campo nuevo en un formulario publicado hay que añadirlo con el diseñador o con SQL.
15. **Comprobar una sola vez** la lista de Platform → Forms: cualquier formulario que no ponga "Not started" tiene una **base publicada**, y esa base **tapa el Standard**: los campos nuevos del código no le llegan. Si es el caso de The Team · team member, o se añaden a mano los cuatro campos a esa base, o se borra la base para volver al Standard.
16. **Si un servicio quiere el suyo propio**: "Duplicate for a service" (nace Assigned, el servicio sigue usando lo de antes hasta que se publica), adaptarlo y Publish. Desde ahí ese servicio no recibe los cambios del Standard ni de la base.
17. Hacerlo **antes de importar al equipo**: el Excel se genera con los campos del formulario que use el servicio; si cambia después, hay que bajar la plantilla otra vez.

## Fase 3. Alta del Service Admin (Irene)
18. En la página del servicio, "Add service admin": nombre y email. Queda en **Not invited**.
19. Ficha de la persona (Platform → Users): comprobar roles y, si hace falta, excepciones; mirar "What they can open today" para ver sus menús antes de invitar. Esto es lo que contesta tu pregunta de las autorizaciones: aquí se ajusta **antes** de enviar nada.
20. **Enviar la invitación** (desde la ficha o la lista). La persona abre el correo, pone contraseña y pasa a Active.

## Fase 4. Primeros pasos del Service Admin (con Irene al lado)
21. **Documentos del servicio** (Master Data → Documents → What we ask for): "Copy from the NQSphere list" y marcar los que pide el servicio, la WWC la primera. Este paso es **del servicio**: Irene no puede hacerlo por él (la copia se hace con la sesión de quien gestiona los documentos de su servicio). Ver "Propuesta de mejora" al final.
22. Comprobar en My Documents del propio admin que salen los documentos correctos.
23. **Coordinadoras**: "Add person" con rol Coordinator, o Excel. Sin invitar.
24. **Educadoras** con carga masiva: botón **i** para bajar la plantilla; columna "Coordinator" con el email de su coordinadora; vista previa (Ready, Added check, Not added); elegir "Which document is the WWC?"; importar. Quedan en Not invited.
25. **Asistentes** ("Assistant of": la educadora) y **relief**: después de las educadoras.
26. **Vínculos** que falten, en "Who works with whom".

## Fase 5. Revisión antes de invitar
27. Lista de The Team filtrada por Not invited: está toda la gente y con el rol correcto.
28. Dos o tres fichas al azar: datos, dirección en My Home, ABN/PRODA/CCS/CRN, WWC en rojo "Card to upload".
29. Excepciones de autorizaciones de cada persona que las necesite (**Irene**, Platform → Users).
30. To do del Service Admin: "N people not invited yet".

## Fase 6. Invitar
31. **Una persona primero** (desde su ficha): comprobar que llega el correo, que el enlace abre y que entra. Es la comprobación de que Supabase deja invitar a un login creado sin confirmar (**sin comprobar todavía**).
32. "Send to all shown": el resto, de 10 en 10. Si Supabase dice "too many emails", se para y los que quedan siguen en Not invited; se envían más tarde.

## Fase 7. Después
33. Cada educadora entra y sube su tarjeta WWC (My Documents): número y fecha vienen escritos; pasa a To check.
34. Su coordinadora o el Service Admin la confirma **una a una**; se guarda quién y cuándo.
35. Vigilar To do: "Invitation not accepted" (a los 7 días, rojo a los 30) y los documentos que falten o caduquen.

---

## Propuesta de mejora (Opción, sin construir)
**Que Irene pueda cargar la lista de documentos en el servicio desde Platform**, antes de invitar al admin. Hoy el paso 21 solo lo puede hacer el Service Admin una vez dentro.
- A favor: el servicio entra "con todo", que era la idea de partida (Irene, 18/12/2026); el admin no tiene que acordarse de copiar la WWC antes de importar.
- En contra: un botón y un permiso más en Platform; la lista del servicio ya no la crea quien la mantiene.
- La lista de documentos es configuración, no datos sensibles de personas, así que no choca con "los datos sensibles no se comparten entre servicios".

## Cosas que no he podido comprobar
- Dónde se asignan exactamente las policies a los cursos y cómo se publican los procedimientos: lo he escrito como lo hiciste tú; revisar los nombres.
- Si Supabase deja invitar a un login creado sin confirmar (paso 31).
- Los límites reales de correos por hora de Supabase y de Resend.
