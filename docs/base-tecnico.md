# Plan técnico de la herramienta nueva

Creado: 04/12/2026.

## Punto de partida (Claude, medido el 04/12/2026)
- Unas 169 tablas y 268 ficheros `migration_*.sql`, que no son el historial completo (parte se cambió directamente en Supabase): hoy la base no se puede reconstruir desde el código.
- Unas 200.000 líneas de código (`app/`, `components/`, `lib/`).
- A primera vista hay piezas repetidas: cinco motores de formularios (`forms`, `question-forms`, `record-forms`, `complex-forms`, `visit-forms`) y una decena de sistemas de avisos (`alerts`, `dashboard-alerts`, `expiry-alerts`, `educator-alerts`, `roster-alerts`, `medical-plan-alerts`…). Sin analizar a fondo.

## Datos
- **No hay datos reales todavía**: todo son datos de prueba (Irene, 04/12/2026). Una base nueva no necesita copiar datos; basta con la estructura y datos de prueba.

## Propuesta de Claude (04/12/2026)

**Estado: Opción.** Irene (04/12/2026): primero el boceto del menú de la coordinadora ("todo va relacionado") y "luego hacemos tu propuesta por pasos".

Idea: no empezar de cero, pero sí empezar limpio. Sin mantener piezas solo porque existen.
1. **Inventario**: cada módulo y cada tabla marcados como Se queda, Se rehace o Se borra. Se decide con Irene y se apunta aquí.
2. **Base de datos nueva y limpia**: se exporta de Supabase el esquema actual (solo estructura), se quita lo que se borra y se crea un proyecto de Supabase nuevo. Desde ahí, cada cambio en una migración numerada: la base siempre se puede reconstruir. El proyecto actual sigue igual hasta el cambio.
3. **Una sola capa de diseño**: el marco de la app (menú con desplegables, atajos, To do, barra de comunicación) y los componentes de los bocetos, hechos una vez para todos los módulos y roles.
4. **Módulo a módulo**:
   - Se queda, con limpieza visual: Care, Master Data, Calendar, Chats, Helpdesk, Noticeboard, Knowledge Base, Courses, Training y Growth.
   - Se rehace: Risk Assessments, los avisos (un único motor de To do), el menú y las autorizaciones.
   - Nuevo: Daily Checklist, Emergency, Incident, Child Safety Concern, Digital Devices, My Team y el inicio.
5. **Las autorizaciones primero**: una sola pieza de aprobación para todo (RA, aparatos, assistant, incidentes…), con una bandeja para la coordinadora. Irene tiene que pensarlas.

## Base de datos: proyecto nuevo o el mismo (04/12/2026)

Pregunta de Irene: "a nivel de tablas yo no sé si voy a poder ayudar mucho… dime si tengo que crear otra en Supabase y si tú podrías leer las dos".

**Un proyecto de Supabase nuevo.** Estado: **Decidido** (Irene, 04/12/2026: "Yes, new project").
- Opción 1, **proyecto nuevo** (propuesta):
  - Pros: nada se mezcla con lo antiguo; la app actual sigue funcionando igual para comparar; al final solo se cambian las claves de conexión, sin borrar tablas viejas; los nombres de las tablas pueden ser los buenos desde el principio.
  - Contras: hay que volver a configurar en el proyecto nuevo el email, los buckets de ficheros y los usuarios de prueba.
- Opción 2, **el mismo proyecto con tablas nuevas** (prefijo o esquema aparte) y borrar las antiguas al final:
  - Pros: mismos usuarios y la misma configuración.
  - Contras: conviven 169 tablas viejas con las nuevas; el código viejo puede tocar las nuevas; al final hay que borrar y renombrar, que es justo el trabajo delicado; un esquema aparte hay que exponerlo en la API de Supabase.
- **Qué hace Irene** (poco, y sin diseñar tablas): crear el proyecto en Supabase, poner ella las claves en la app (Claude no lee `.env.local`), ejecutar el SQL que Claude da en el chat y pegar en el chat el resultado de las consultas que Claude le pide.
- **Sin exportar todo de golpe** (Irene, 04/12/2026: "tendremos que hacerlo poco a poco cuando veamos si lo que tenemos nos vale, ¿no?"). Propuesta de Claude, **Opción**: módulo a módulo. Al empezar cada módulo, Irene ejecuta en el SQL Editor de Supabase una consulta de solo lectura que da Claude y pega el resultado: las tablas reales de ese módulo (los ficheros `migration_*.sql` no están completos). Sin comandos ni contraseñas.
  - Primero, las tablas comunes que usa todo: organización, servicios, usuarios y roles, niños y padres.
- **Qué puede leer Claude**: no se conecta a Supabase directamente, ni a la base vieja ni a la nueva. Lee el código y lo que Irene exporta o pega (la estructura exportada, el resultado de una consulta). Con eso basta para diseñar las tablas.

- **Hecho** (Irene, 04/12/2026): el proyecto nuevo ya está creado en Supabase.

## Código: cómo separar lo antiguo de lo nuevo (04/12/2026)

Pregunta de Irene: "necesitamos codificar desde el principio. Antes yo lo veía en Visual Studio, pero ahora ¿cómo separamos antiguo de nuevo?".

**Propuesta de Claude: una carpeta nueva con una app nueva.** Estado: **Opción**.
- Opción 1, **carpeta nueva** (propuesta), por ejemplo `C:\Users\Irene\fdc-one`, con su propio git y, cuando Irene quiera, su propio repositorio en GitHub:
  - Pros: lo nuevo empieza limpio, sin las 169 tablas ni las 200.000 líneas; las dos apps se pueden abrir a la vez en Visual Studio (dos ventanas) y arrancar a la vez (puertos distintos) para comparar; `riskcare` no se toca y sigue conectada al proyecto viejo de Supabase; lo que se queda (por ejemplo, Care) se copia a propósito, limpio, módulo a módulo.
  - Contras: durante un tiempo hay dos carpetas; lo que se queda hay que copiarlo y adaptarlo, no viene solo; Claude trabaja en una sesión abierta en la carpeta nueva y hay que darle acceso a `riskcare` para que lea lo viejo.
- Opción 2, **la misma carpeta en otra rama de git**: menos que preparar, pero solo se ve una de las dos a la vez, cambiar de rama mezcla ficheros sin guardar y lo viejo estorba en cada búsqueda.
- **Qué lleva la app nueva al empezar**: las mismas versiones que hoy (Next.js 16.3.1, React 19, Supabase, Tailwind, shadcn); la conexión a Supabase y el login; el marco de los bocetos (menú lateral con bloques, atajos, To do, barra de comunicación); y las reglas (`CLAUDE.md`) y los documentos `base-*.md` y los bocetos, copiados.
- **Qué hace Irene**: poner las claves del proyecto nuevo en el `.env.local` de la carpeta nueva (Claude deja un ejemplo sin claves) y, si quiere, crear el repositorio en GitHub.

- **Hecho** (Irene, 04/12/2026): creó la carpeta nueva `C:\Users\Irene\NQSphere`, vacía. Se sigue la opción 1.
- **Variables del `.env.local` nuevo** (los nombres salen del código de `riskcare`; Claude no lee el fichero): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` y `NEXT_PUBLIC_SITE_URL` desde el principio. Más adelante: `ANTHROPIC_API_KEY` (sugerencias con IA).
- **Servicios desde el principio** (Irene, 04/12/2026: "necesitamos resend, github, geoscape"):
  - **Resend** (emails): `RESEND_API_KEY` y `EMAIL_FROM`. En `riskcare` el remitente es `RiskCare <noreply@mail.thelearncode.com>` (Irene, 06/10/2026). Propuesta de Claude, **Opción**: una clave nueva de Resend para la app nueva (se puede anular sin tocar la vieja), el mismo dominio y el nombre del remitente según el nombre de la app. Sin las dos variables, el envío falla con un mensaje (no se simula).
  - **Geoscape** (buscador de direcciones de Australia): `ADDRESS_PROVIDER=geoscape` y `GEOSCAPE_API_KEY` (la Consumer Key de la app en Geoscape Hub). Sirve la misma clave que en `riskcare`. Sin clave, el formulario de dirección funciona a mano.
  - **GitHub**: un repositorio nuevo y privado para `NQSphere`, aparte de `thelearncode/riskcare`. Lo crea Irene vacío (sin README); Claude prepara git en la carpeta y lo conecta. Los commits y el push los hace Irene.
- **Documentos**: se copian a `NQSphere/docs` y desde entonces solo se editan allí. **Decidido** (Irene, 04/12/2026: "Desde ahora, los documentos se editan solo aquí").
- **Nombre de la app: NQSphere** (Irene, 04/12/2026: "no le llames fdc one, es NQSphere"). **Decidido.**

## Estructura básica de NQSphere (hecha el 04/12/2026)

**Estado: Decidido** (pedido de Irene, 04/12/2026).
- `CLAUDE.md` propio: las reglas de `riskcare` más dos nuevas: el SQL solo en el chat (nunca en ficheros `.sql`) y el mensaje de commit es la fecha AAAAMMDD (" v2", " v3"… el mismo día). Commit y push, siempre Irene.
- Copiados a `docs/`: todos los `base-*.md` y `mockups/` (con `serve.js`).
- App Next.js con las mismas versiones que `riskcare`, ahora fijas (sin `^`): Next.js 16.3.1, React 19.2.8, TypeScript 5.9.3, Supabase (`@supabase/ssr` 0.12.4, `@supabase/supabase-js` 2.112.3), Tailwind 3.4.19, shadcn/ui, lucide-react 0.511.0.
  - Un cambio a propósito: `eslint-config-next` 16.3.1 (en `riskcare` es la 15.3.1, de otra versión de Next) con la configuración plana que pide Next 16.
- Copiado limpio de `riskcare`: `lib/supabase` (client, server, proxy, admin), `proxy.ts`, el login (más "Forgot your password?", nueva contraseña, la entrada de los enlaces de email y la página de error), `lib/email/resend.ts` y `lib/address-lookup` (Geoscape). Sin registro de sign-in, sin los avisos que salían al entrar y sin la página "Sign up": las personas entran invitadas.
- La página de inicio es provisional: solo dice quién ha entrado y tiene "Log out". La sustituye el marco de los bocetos.
- Puerto **3001** (la vieja sigue en el 3000). `.claude/launch.json`: "dev" y "mockups" (4317).
- `.env.example` sin claves; `.env*.local` fuera de git.
- Sin tablas todavía.

- **Hecho** (04/12/2026): git conectado a `https://github.com/thelearncode/NQSphere` (rama `main`). `.env.local` creado por Irene. Primer usuario: el de Irene, creado a mano en Supabase (Authentication → Users), sin rol todavía; será el master admin cuando existan las tablas de usuarios y roles. Login probado por Irene: entra y sale bien.

## Entrar y salir: recargar la página entera (05/12/2026)

**Arreglado por Claude** (Irene, 05/12/2026: "ya me ha pasado varias veces que no puedo hacer el logoff").
- **Causa.** Con `cacheComponents`, Next 16 no destruye las páginas al navegar: guarda hasta 3, escondidas y con su estado (`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`). El logout se hacía desde el navegador (`signOut` y `router.push`). Si se quedaba a medias, o si se volvía a entrar sin recargar, el menú del avatar volvía con el estado de antes ("Logging out...", desactivado) y la opción no aparecía. Además, el `signOut` del navegador espera un bloqueo que pueden tener otras pestañas.
- **Arreglo.**
  - "Log out" envía un formulario a `app/auth/logout/route.ts`. El servidor cierra la sesión solo en este navegador (`scope: "local"`), borra las cookies `sb-*` aunque Supabase dé error y devuelve el login cargado de cero.
  - El login entra con `window.location.assign("/")`.
  - Así nunca queda nada del usuario anterior en la memoria del navegador.
- **Regla para lo nuevo:** cuando cambia la persona (entrar, salir), se recarga la página entera; nunca `router.push`.
- Probado por Claude: logout desde el menú; después, `/platform/users` lleva al login y la flecha atrás no enseña la página anterior. Sin probar: entrar de nuevo (necesita la contraseña de Irene).

## Plan del hilo GENERAL: esqueleto y piezas comunes (04/12/2026)

**Estado: Opción** (propuesta de Claude; Irene pidió los pasos antes de empezar menú a menú).

**Decidido** (Irene, 04/12/2026): orden 1 → 3 → 2 → 6. **Hechos y probados por Irene** (04/12/2026): 1, 2, 3 y 6. Irene solo crea, desde Services, el usuario admin de cada servicio (el "FDC admin"); ahí prueba la ficha de la persona (punto 2) y My profile. Después el servicio crea sus maestros (su equipo, niños, padres…), y eso ya va en otro hilo. Claude construye 1, 3, 2 y 6 seguidos y pasa una lista detallada de pruebas.

Hecho: estructura, login, emails de Supabase con Resend (probados por Irene), marco común (menú por cadenas, inicio, avatar), tablas de usuarios, roles y autorizaciones con el catálogo y los paquetes, y la pantalla Users con la invitación (sin probar).

Por hacer, en este orden:
1. **Roles and Authorizations** (`/platform/roles`): lista de roles; cada rol con sus cadenas marcadas por bloque del menú; crear y renombrar roles; historial de cambios.
2. **La ficha de una persona** (desde Users): editar nombre, servicio y roles; excepciones (dar o quitar una cadena, con fechas y motivo); archivar y reactivar. Misma pieza que el punto 1.
3. **Services** (`/platform/services`): datos de Koolanga (dirección con Geoscape, zona horaria, logo, teléfono, email) y módulos contratados con fechas.
4. **Irene decide** los paquetes de Service Admin, Assistant y Parent, y confirma la zona horaria de Koolanga.
5. **Usuarios de prueba**, uno por rol, invitados desde la app (`irene+coordinator@…`); se prueba invitación, activación y el menú de cada rol.
6. **My profile** (desde el avatar): nombre, teléfono, foto, formato de fecha y cambiar la contraseña. Igual para todos los roles.
7. **To do y Approvals**: un único motor de tareas pendientes (inicio y campana) y una sola pieza de aprobación con su bandeja. Primero se piensa con Irene; después se construye. Pensado con Irene y construido por Claude (04/12/2026), pendiente de probar: `base-todo-aprobaciones.md`.
8. Después, **menú a menú**, cada uno en su hilo ("Bloque – Menú"). Las piezas de listas y formularios se sacan con el primer menú que las use, no antes.

## Copias de seguridad (09/12/2026)

Pregunta de Irene: "si este ordenador se me rompe, ¿está todo copiado y seguro?" y "¿puedes hacer tú esto cada mañana? o al menos recordármelo".

- **Aviso con el primer mensaje del día: Decidido** (Irene, 09/12/2026: "Sí, al conectarme"). Un hook de Claude Code (`C:\Users\Irene\.claude\hooks\aviso-github.js`, activado en `C:\Users\Irene\.claude\settings.json`) mira `NQSphere` y `riskcare` y, si queda algo sin subir, avisa y da las órdenes. No cambia nada. Está fuera del repositorio: en otro ordenador habría que volver a montarlo.
  - Sustituye al recordatorio a las 9:00 ("Recordatorio: subir a GitHub", apartado Scheduled), que queda **pausado**.
- **Claude solo avisa; el commit y el push los hace Irene: Decidido** (Irene, 09/12/2026: "No, solo avisar"). Descartado que los haga Claude, ni solo ni cuando ella lo diga.
- **Hecho** (09/12/2026): los dos proyectos subidos a GitHub (comprobado por Claude).
- **Pendiente (Irene):** comprobar que los dos repositorios son privados; guardar las claves de `.env.local` en un gestor de contraseñas; mirar en Supabase → Database → Backups qué copias hay (no incluyen los ficheros subidos).

## Pendiente
- Irene: comprobar la Site URL y las Redirect URLs en Supabase; claves de Resend y Geoscape en `.env.local` (las mismas que en `riskcare`; clave propia de Resend para NQSphere, **Opción**, antes de usarla con gente real).
- ~~Emails de Supabase con Resend~~: **hecho** por Irene (04/12/2026), con una API key propia para Supabase; el email de contraseña olvidada llega y su enlace abre la app.
- Usuarios de prueba por rol, cuando existan los roles (con email del tipo `nombre+educator@…`).
- Siguiente paso propuesto por Claude (**Opción**): el marco de los bocetos (menú lateral con bloques, To do, barra de comunicación), sin datos reales.
- Las tablas comunes (organización, servicios, usuarios y roles, niños y padres), con el SQL en el chat.
- Hacer el plan por pasos con Irene.
