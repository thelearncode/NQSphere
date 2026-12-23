# base-copias — copias de seguridad

Última actualización: 23/12/2026. **Estado: Pendiente** (aparcado; fichero preparado, nada montado en AWS).

## Decidido (Irene, 23/12/2026)
- **Aparcado:** "por ahora no voy a hacer las copias. Déjalo pendiente". Mientras tanto, los ficheros de la app no tienen ninguna copia.
- Después de la facturación y de Shared Files: "una forma de hacer copias de seguridad de esos ficheros".
- Cuenta de AWS: "por ahora lo pongo gratis, y luego la cambio a pago". **Pasarla a pago antes del 23/06/2027** (seis meses; si se crea otro día, contar desde ese día). La cuenta gratuita se cierra entonces, o antes si se acaban los créditos, y las copias se paran; AWS guarda el contenido 90 días y después lo borra. No está confirmado que el plan gratuito permita todos los servicios que usa la plantilla (S3 sí).

## Lo que hay hoy (leído en supabase.com el 23/12/2026)
- Plan Pro: Supabase copia la base de datos cada día y guarda 7 días.
- Esas copias **no incluyen los ficheros** de Storage.
- Si se borra el proyecto de Supabase, sus copias se borran con él.

## Preparado (Claude, 23/12/2026): `infra/backup-aws.yaml`
**Opción.** Irene: "Hecho, sigue" (se le preguntaba si preparar la copia hacia S3 en Sídney con 90 días). Es una plantilla de AWS CloudFormation: se sube una vez y monta todo en Sídney.
- **Qué:** la base de datos entera (estructura y datos, usuarios incluidos, y aparte las reglas de acceso a los ficheros) y los ficheros de todos los buckets de Supabase, no solo los de Shared Files.
- **Dónde:** un bucket privado y cifrado de AWS S3, región de Sídney.
- **Cuándo:** cada noche a las 16:30 UTC (entre las 00:30 y las 03:30 en Australia), con AWS CodeBuild. Cambia respecto a la primera propuesta: no es GitHub Actions, porque las máquinas de GitHub están en EE. UU. y los datos pasarían por allí.
- **Recuperar lo borrado:** lo borrado o cambiado se guarda 90 días. La base de datos se guarda cada noche, así que se puede volver a cualquier día de los últimos 90.
- **Protección:** la tarea no puede destruir las versiones anteriores. Si una noche tuviera que borrar más de 500 ficheros de un bucket, para. Si falla la base de datos, los ficheros se copian igual, y al revés. Borrar la pila de CloudFormation no borra las copias.
- **Avisos:** email si una noche falla y si pasan dos días sin una copia buena.
- **Claves:** en AWS Secrets Manager; las escribe Irene al crear la pila. No están en el código.
- **Coste aproximado (sin confirmar para Sídney):** 2 o 3 dólares de EE. UU. al mes, más unos 0,025 por GB guardado.

## Montarlo (Irene, una vez)
1. Cuenta de AWS, por ahora con el plan gratuito (ver "Decidido"). Activar la verificación en dos pasos (MFA).
2. Supabase: comprobar que el proyecto es plan Pro y está en Sídney. En los ajustes de Storage, apartado S3: activar la conexión, crear una clave y tener a mano el endpoint y la región.
3. Supabase > Connect > "Session pooler": copiar la dirección y escribir en ella la contraseña de la base de datos. Si no se sabe, restablecerla (solo letras y números; la app no la usa).
4. AWS, región Sydney: CloudFormation > Create stack > Upload a template file > `infra/backup-aws.yaml`. Nombre `nqsphere-backup`, rellenar, marcar la casilla de IAM y Submit.
5. Confirmar el email de AWS ("Confirm subscription"). El primer día puede llegar un aviso de que no hay copia: se quita con la primera buena.
6. CodeBuild > `nqsphere-backup-nightly` > Start build, y pasar a Claude el resultado.

## Recuperar un fichero (hasta 90 días después)
En AWS, región Sydney, abrir CloudShell. El nombre del bucket está en la pila, pestaña Outputs. `NOMBRE` es un trozo del nombre con el que se subió (espacios y símbolos son `_`; distingue mayúsculas).

```
aws s3api list-object-versions --bucket BUCKET --prefix files/ --query "Versions[?contains(Key,'NOMBRE')].[Key,VersionId,LastModified]" --output table
```

```
aws s3api get-object --bucket BUCKET --key "CLAVE" --version-id "VERSION" recuperado
```

Después: Actions > Download file > `recuperado`, ponerle su nombre y subirlo otra vez en la app.

## Recuperar todo (si se pierde el proyecto de Supabase)
1. Proyecto nuevo de Supabase en Sídney.
2. De `database/database.tar.gz` (la última versión, o la del día que se quiera) salen `roles.sql`, `schema.sql`, `data.sql` y `auth-storage.sql`.
3. Restaurar con `psql`, como dice la guía de Supabase:

```
psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command 'SET session_replication_role = replica' --file data.sql --dbname "DIRECCION_DEL_PROYECTO_NUEVO"
```

4. Reglas de acceso a los ficheros: copiar de `auth-storage.sql` los `CREATE POLICY` de `storage.objects` y ejecutarlos en el SQL Editor.
5. Devolver los ficheros: `rclone copy` de `files/<bucket>` al bucket del mismo nombre del proyecto nuevo (se prepara en ese momento).
6. A mano, porque no va en la copia: ajustes de Auth (direcciones y emails) y las claves nuevas en la app.

## Prueba cada 3 meses
Recuperar un fichero y abrir la copia de la base de datos. Anotar aquí la fecha.

## Probado y no probado (Claude, 23/12/2026)
- Probado: la plantilla se lee como YAML y sus referencias cuadran; los scripts pasan la revisión de sintaxis; ejecutados con programas de mentira en una noche normal y en seis casos de fallo.
- **No probado:** nada en AWS ni contra Supabase. La primera copia (paso 6 de "Montarlo") es la prueba de verdad.

## Otras opciones (descartadas en la propuesta)
- **Backblaze B2:** más barato (US$6,95 por TB y mes), sin región en Australia.
- **Cloudflare R2:** sin coste de descarga; no garantiza que los datos estén en Australia.
- **Otro bucket en Supabase:** no vale como copia (mismo proveedor; se pierde con el proyecto).

## Pendiente (Irene)
- Retomar las copias (conviene antes de guardar documentos reales): confirmar S3 en Sídney y los 90 días, y seguir "Montarlo". Se quedó en el paso de crear la cuenta de AWS.
- Si la cuenta de AWS gratuita llegó a crearse, al retomarlo mirar que siga abierta (dura seis meses desde el alta).
