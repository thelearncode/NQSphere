# base-marca — logo del servicio y formato del certificado

Última actualización: 08/12/2026. Estado de cada punto: **Decidido** (lo dijo Irene), **Opción** (lo propuso Claude) o **Pendiente**. Nada pasa a Decidido sin que Irene lo diga.

## Decidido (Irene, 08/12/2026, en el chat)
- El **logo del servicio** sale arriba a todo el mundo, en lugar de la letra con el nombre.
- Con logo sale **solo el logo, sin el nombre** al lado.
- Cada servicio puede tener **su formato de certificado** de curso; la master lo parametriza antes de que el servicio empiece.
- **Solo la master** cambia el logo y el certificado de un servicio (08/12/2026: "Solo la master"). El Service Admin no. Así está hecho: se editan en Platform > Services (permiso `PLATFORM.SERVICES.MANAGE`, comprobado también por las reglas de la base de datos).
- El certificado se construye como en el boceto `docs/mockups/nqsphere-certificate.html`: una plantilla común con unas pocas opciones (logo, color, firma con nombre y cargo, texto al pie) y vista previa, no un diseñador libre. Cada certificado conserva la firma del día en que se completó el curso.

## Logo: construido (08/12/2026)
**Estado: en el código y con su SQL ejecutado (Irene ya subió el logo de Koolanga).**
- Se sube en **Platform > Services > el servicio > Logo** (PNG, JPG o WebP); el navegador lo reduce antes de subirlo.
- Sale arriba en el menú de todo el servicio (ordenador y móvil) y en el certificado de curso. Sin logo: la inicial y el nombre.
- Se guarda en un almacén público (`logos`): un logo no es un secreto.
- La columna `services.logo_wide` ya no se usa; se borra con el SQL del certificado.
- **Logo centrado: Decidido** (Irene, 18/12/2026: "centra el logo"). En el menú y en la vista previa de Platform > Services el logo sale centrado, con el mismo espacio arriba y abajo. Sin logo, la inicial y el nombre siguen a la izquierda. Está en `components/app-shell/brand.tsx`. Sin probar en pantalla.

## Certificado: construido (08/12/2026, Irene: "sí, constrúyelo")
**Estado: en el código. El SQL se dio en el chat; falta que Irene lo ejecute.**
- Se configura en **Platform > Services > el servicio > Certificate**.
- **Opción de Claude, sobre quién firma**: se escribe a mano en cada servicio (nombre, cargo y foto de la firma). No se toma del rol Service Admin: puede haber varios, o firmar alguien sin usuario. Si se deja vacío, sale sin firma.
- Al completar un curso se guarda el formato de ese día (color, firma y pie). El logo es siempre el actual. Los certificados completados sin formato guardado usan el que haya ahora.

## Acabado del certificado: Decidido (Irene, 08/12/2026: "A, el clásico"), construido
Había pedido "algún detalle", sin recargarlo. Boceto con las tres opciones: `docs/mockups/nqsphere-certificate-styles.html`.
- Hoja A4 apaisada entera; marco doble fino con detalle en las esquinas; nombre en letra con serifa y adorno debajo; abajo la fecha, un sello redondo con el año y la firma.
- Marco, sello y título del curso en el color del servicio. Es el mismo acabado para todos los servicios.
- No necesita SQL: se ve ya, con o sin el SQL del certificado.
- **Probado**: en pantalla con nombre, curso, firmante y pie muy largos, y en pequeño; un PDF generado con Edge sin ventana sale en una sola hoja A4.

## Probado y no probado (08/12/2026)
- **Probado**: `npm run typecheck` y `npm run lint`; en el navegador, con datos inventados (página temporal, ya borrada): el menú con y sin logo y la pantalla del certificado (color, firma subida desde una foto, cargo y pie).
- **No probado**: guardar el formato (Supabase), que un curso completado conserve su firma, y la impresión desde tu navegador o en papel.

## Pendiente
- Que Irene ejecute el SQL del certificado.
- El logo en lo demás que se imprime (informes, formularios) y en los emails.
