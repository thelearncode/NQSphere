# Diseño: colores por portal

## Portal de padres: paleta "Natural & Warm" (09/11/2026)

**Estado: Opción** (Irene, 09/11/2026, pidió probarla en el portal de padres "al menos"). Aplicada, pendiente de que Irene la vea en pantalla. Pasa a Decidido cuando ella lo diga.

Paleta pedida: crema cálido `#F5F1E8`, salvia `#DCE5D8`, eucalipto `#A9B9A0`, terracota `#D9A188`, arena `#D8C7A8`. Idea: madera, naturaleza, luz natural, sensación de hogar y seguridad.

Cómo está hecho:
- `app/globals.css`: bloque `:root:has(.theme-parent)` que cambia las variables de color (`--background`, `--primary`, `--muted`, `--border`, etc.). Solo actúa mientras la página tenga un elemento con la clase `theme-parent`.
- `app/dashboard/parent/layout.tsx`: el contenedor del portal lleva la clase `theme-parent`.
- Se hizo con variables y no con clases por pantalla para que todos los componentes compartidos (listas, formularios, informes, modales) se vean con los colores del portal sin tocar ni duplicar código. Los modales salen del contenedor, por eso la clase se detecta desde `:root`.
- Resto de portales: sin cambios.

Decisiones de diseño (a confirmar):
- Fondo de página, tarjetas, modales y bloques del menú = blanco (Irene, 09/11/2026: "me gustan los tonos pero prefiero más blanco"). Antes era crema `#F5F1E8`; la crema queda solo en la paleta como referencia. Los tonos (salvia en cabeceras y selección, eucalipto en botones, terracota, arena) se mantienen.
- Botones principales y anillo de foco = eucalipto oscuro (`hsl(100 17% 34%)`), NO el pastel `#A9B9A0`: con texto claro encima el pastel no da contraste suficiente.
- Hover y selección del menú = salvia. Bordes = arena muy clara. Terracota y arena en los gráficos.
- Rojo de errores: sin cambios.
- Menú lateral (Irene, 09/11/2026: "incluyendo menus"): los 15 colores de bloque (`NAV_TONES`, que siguen igual para los demás roles) caen en 4 familias de la paleta mediante `PARENT_NAV_TONES` en `components/nav-tones.ts`. Salvia = verdes, eucalipto = azules y morados, terracota = rojos, rosas, naranjas y magenta, arena = amarillos. Las claves y el color que cada bloque tiene en `menu_items` no cambian, solo las clases. Solo lo usa `components/parent-sidebar.tsx` (prop `palette="parent"` en `NavIcon` y `NavDivider`).
- Inconveniente: con 4 colores en vez de 15, bloques vecinos pueden compartir color; se distinguen por nombre e icono.
- No incluido: colores de bloque fuera del lateral (columna Area del dashboard, pestañas, cabeceras de listas, pastillas de Helpdesk), que siguen con los colores comunes.

## Pendiente

- Verlo en pantalla con un usuario padre (no se pudo comprobar sin sesión de padre).
- Muchos componentes tienen `bg-white` escrito a mano (unos 500 usos en 227 ficheros): se quedan blancos sobre el fondo crema. Es válido, pero si Irene los quiere cremas hay que cambiarlos a `bg-card`.
- Si gusta, decidir si el resto de portales también la usan.
