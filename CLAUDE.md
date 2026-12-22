# Reglas del proyecto

## Documentación
- La documentación anterior al 7 de noviembre de 2026 está obsoleta. No leer, no buscar y no citar nada de docs/_obsoletos/ (en `riskcare`), salvo que pida un fichero concreto por su nombre.
- Al empezar una tarea, leer los documentos nuevos cuyo nombre empieza por "base-" (en `docs/`). Son la única fuente, junto con lo que yo diga en el chat. Si no existe ninguno, trabajar solo con lo que yo diga.
- Cada decisión nueva se escribe en el momento en un documento base-<tema>.md, con estado (Decidido, Opción o Pendiente) y fecha. Nada pasa a "Decidido" sin que yo lo diga. Leer el documento entero antes de reescribirlo.
- Los documentos `base-*.md` y los bocetos se editan solo aquí, en `NQSphere/docs`. Las copias de `riskcare/docs` ya no se tocan.

## Reglas fijas
- Español de España. Texto visible de la app en inglés.
- Nunca adjuntar ficheros: el texto va en el chat.
- El SQL siempre en el chat, dentro de un bloque de código. Nunca en ficheros `.sql`. Lo ejecuto yo en Supabase.
- No hacer commit ni push. Los hago yo. El mensaje es solo la fecha AAAAMMDD (" v2", " v3"… si hay más de uno el mismo día).
- No ejecutar next build.
- Decir siempre qué se probó y qué no.

## Diseño y roles
- Si una decisión de diseño no es la mejor, decírmelo explícitamente antes de aplicarla.
- Reutilizar todo lo posible para todos los roles (formularios, informes). No repetir pantallas ni código por rol.
- Actuar como consultor senior. Priorizar rapidez, reusabilidad y sencillez. Si dudas del planteamiento, preguntarme antes, en lenguaje sencillo, con pros y contras.
- Toda lista (una fila por cosa, con columnas), también las pequeñas dentro de una ficha, usa el componente común `components/list/data-list.tsx`, que permite ordenar y filtrar cada columna desde la cabecera y buscar en todas. Solo quedan fuera las cuadrículas de casillas. Ver `docs/base-listas.md` (Irene, 05/12/2026).
- Un solo selector de vistas en toda la app (Active / Archived, Open / Resolved…): `components/app-shell/segmented.tsx` o `segmented-links.tsx`, en la fila del buscador y a la misma altura que los botones. Nunca hecho a mano. Ver `docs/base-diseno.md` (Irene, 22/12/2026).

---

# NQSphere

App nueva, hecha desde cero (empezada el 04/12/2026). Sustituye a la app vieja de la carpeta `C:\Users\Irene\riskcare`, que **solo se lee, nunca se edita**: sirve para consultar cómo se hizo algo y copiar, limpio y a propósito, lo que se queda. El plan está en `docs/base-tecnico.md`.

## Reglas adicionales
- El SQL lo ejecuta Irene en Supabase. Claude no se conecta a Supabase: lee el código y lo que Irene pega en el chat.
- Producto modular: la facturación será por módulos. Los datos sensibles no se comparten entre servicios.
- Si Irene escribe RESUMEN!: lista sencilla de lo cambiado en el hilo, lo pendiente de Claude y lo pendiente de Irene.
- Un hilo = bloque + menú. Nombre de la sesión: "Bloque – Menú". Lo que no tenga bloque: "GENERAL".
- No copiar de `riskcare` nada que no se necesite: cada pieza se trae limpia, sin arrastrar dependencias de otros módulos.

## Stack (package.json, 04/12/2026)
- Next.js 16.3.1 (App Router, `cacheComponents: true`, Turbopack), React 19.2.8, TypeScript 5.9.3 (strict).
- Supabase: `@supabase/ssr` 0.12.4 y `@supabase/supabase-js` 2.112.3. Proyecto de Supabase **nuevo** (no el de `riskcare`).
- Tailwind 3.4.19, shadcn/ui (estilo new-york, Radix), lucide-react.
- ESLint 9 con configuración plana (`eslint.config.mjs`, `eslint-config-next` 16.3.1). `next lint` ya no existe en Next 16.
- Alias `@/*` apunta a la raíz.
- Las versiones van fijas (sin `^`): se suben a propósito, no solas.

## Estructura
- `app/`: rutas. `app/auth/*`: login, contraseña olvidada, nueva contraseña, confirmación por email y error.
- `components/ui/`: componentes de shadcn. `components/`: componentes propios.
- `lib/supabase/`: `client.ts` (navegador), `server.ts` (servidor), `proxy.ts` (refresca la sesión en cada petición), `admin.ts` (clave de servicio: solo en servidor).
- `proxy.ts` (raíz): en Next 16 el antiguo `middleware` se llama `proxy`. Sin sesión, todo redirige a `/auth/login` salvo `/auth/*`.
- `lib/email/resend.ts`: envío de emails con Resend. `lib/address-lookup/`: buscador de direcciones de Australia (Geoscape).
- `docs/`: documentos `base-*.md` y bocetos (`docs/mockups/`, HTML estáticos).
- Tablas: todavía ninguna. El SQL va en el chat, nunca en ficheros.

## Comandos
- Arrancar: `npm run dev` (puerto **3001**, para tener la vieja en el 3000 a la vez).
- Bocetos: servidor "mockups" de `.claude/launch.json` (`node docs/mockups/serve.js`, puerto 4317).
- Lint: `npm run lint`.
- Comprobar tipos: `npm run typecheck`.

## Variables de entorno
- `.env.example` lista los nombres, sin claves. El `.env.local` lo crea Irene con sus claves.
- `.env.local` contiene claves: no leerlo, no copiarlo, no pegarlo en el chat.
- Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADDRESS_PROVIDER`, `GEOSCAPE_API_KEY`.

## Cuidado
- Los comentarios del código citan decisiones con "Irene, fecha". Respetarlos y mantenerlos.
- No leer los PDF de muestra: tienen datos reales.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
