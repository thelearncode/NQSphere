# base-training — Training y My Training (bloque People)

Última actualización: 08/12/2026 (construido). Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

Boceto: `docs/mockups/nqsphere-training.html` (http://localhost:4317/nqsphere-training.html; abajo a la derecha, selector de vistas).

## Decidido (Irene, 08/12/2026, en el chat)
- Una educadora puede **haber hecho ya un curso** cuando el servicio entra en NQSphere: le toca **en el futuro**, no ahora.
- En Training salen **todos los cursos que ha hecho la educadora**, no solo los de la plataforma. Uno de fuera puede estar **ligado a un curso interno** (por ejemplo Active Supervision) o ser cualquier otro.
- El **servicio dice qué cursos tiene que subir** la educadora de forma obligatoria; algunos, ligados a cursos internos.
- Si ya tiene un **certificado subido con fecha de caducidad**, ese curso **no se le asigna** hasta que toque.
- **First aid y los demás certificados de cursos van en Training.** Un servicio sin el módulo People puede añadir "First aid" como un documento más en Documents: es solo una lista de documentos a subir.
- **Lo obligatorio se dice en Training** (What we ask for); la rueda de People > Courses desaparece.
- La propuesta con boceto, aprobada ("me gusta, empieza a construir"):
  1. **Separar lo que se pide de la forma de cumplirlo**: el servicio pide un *training*; se cumple con **nuestro curso** o con un **certificado de fuera**, y la validez es del training venga de donde venga.
  2. **What we ask for**: nombre, **Our course** (opcional), **Also accept a certificate from outside**, quién lo hace (por rol: Not asked / Required / Optional), **Valid for** y **Ask again N days before**.
  3. **My Training**: una sola lista con lo hecho y lo que falta, obligatorios primero; **Start course**, **Upload certificate** y **Add training**.
  4. **Training** (admin y coordinadora): **To check**, **By person**, **All training** (con Assign a course; sustituye a Team progress) y **What we ask for**.
  5. **Courses** sigue siendo donde se hacen los cursos; uno cubierto por un certificado de fuera no sale pendiente y dice hasta cuándo vale.
  6. Mientras haya algo válido no se asigna nada. N días antes de caducar se asigna solo el curso ligado. Un certificado **por comprobar** cuenta; si se devuelve, vuelve a faltar. La primera vez no se asigna.
  7. Al entrar un servicio: en By person, pulsar el icono rojo y subir el certificado que ya tiene (cuenta como comprobado).
  8. **Mismas piezas que Documents**, sin repetir código; el estado se llama **To check**.

De antes (07/11/2026, `base-cursos.md`), sigue valiendo: lista de My Training con la fecha en que vence; lo que sube la persona lo comprueba quien la supervisa y mientras tanto cuenta como entregado; admin y coordinadora pueden subir por ella.

## Construido (08/12/2026)
**Estado: en el código. SQL de Training ejecutado por Irene (08/12/2026).** Falta probarlo con usuarios de verdad.

- **Un solo motor con Documents**: las mismas tablas con una columna `area` (`document` o `training`). Documents sigue en el módulo Basic y Training en People.
- **My Training** (`/people/my-training`) y **Training** (`/people/training`). Autorizaciones: `PEOPLE.MY_TRAINING` (equipo), `PEOPLE.TRAINING` (admin y coordinadora) y `PEOPLE.TRAINING.MANAGE` (admin).
- Un curso completado en la app cuenta como certificado del training que lo tiene.
- Al ejecutar el SQL, lo que se hubiera puesto en la rueda pasa solo a What we ask for.
- To do: lo pendiente de cada persona en My Training; "certificates to check" y quién tiene algo sin hacer o caducado en Training.

### Opción de Claude (construido, a confirmar)
- Con varios certificados de lo mismo **cuenta el que dura más**, no el último subido.
- Al subir un certificado, **Done on** es obligatorio; **Valid until** sale calculado y se puede cambiar si el certificado dice otra fecha. **Provider** es opcional.
- Si el training **no acepta certificado de fuera**, no sale el botón de subirlo.
- Un certificado de algo que ya no se le pide (training archivado o cambio de rol) **sigue saliendo** en su lista.
- En **Add training** solo se ofrece lo que se le pide a esa persona; lo demás es "Something else".
- La persona puede retirar (**Withdraw**) lo que aún no se ha comprobado.
- Un curso lo cubre **un solo training**.

### Probado
- `npm run typecheck` y `npm run lint` limpios.
- Con un guion, qué sale en la lista en cada caso (nada, certificados de antes, por comprobar, devuelto, curso hecho, renovación, asignado y vencido, training archivado).
- En el navegador, con datos de mentira (página temporal, ya borrada): My Training, Add training, All training, By person, Check y Ask for a training.

### No probado
- **Nada contra Supabase** (el SQL, subir, comprobar, permisos de cada rol, la renovación automática con certificados de fuera, To do) ni las dos páginas con un usuario que haya entrado.

## Pendiente
- Quitar de la lista de partida de Documents lo que pasa a Training (First aid y demás). Lo ya subido en Documents **no se mueve solo** a Training.

## Construido (08/12/2026, Irene: "termina todo lo pendiente de cursos"), Opción de Claude a confirmar
- **Lista de partida de NQSphere** para Training: Platform > Documents, segunda lista "Training". El servicio la copia desde Training > What we ask for. Un curso de NQSphere ligado solo viene si el servicio lo tiene.
- **Una persona concreta**: en Training > All training, botón **Ask one person** (también deshace un "Stop asking") y **Stop asking** en cada línea. Solo quien cambia What we ask for.
- **No probado** contra Supabase.
- Las caducidades de Training en **Calendar**.
- **Titulaciones** (Cert III, Diploma) y "Working towards" (aplazado en `base-the-team.md`): Claude propone mirarlo después.
- Confirmar que la **tarea de cada hora** (pg_cron, segundo bloque de SQL) está ejecutada.
