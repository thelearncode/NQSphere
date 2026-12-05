# Dashboards: una sola pantalla en lugar de pestañas

## Una lista de avisos con columna Area (08/11/2026)

**Estado: Decidido** (Irene, 08/11/2026: propuso el cambio y respondió "Sí, adelante" a la propuesta con mis dos recomendaciones). Implementado y probado por Irene con todos los roles.

Qué había (leído en `lib/dashboards.ts` y `components/dashboards/own-dashboards.tsx`):
- Staff (educator, assistant, coordinator, admin): 10 pestañas. La familia ya tenía una sola lista.
- Casi todas eran una tabla de avisos; Overview juntaba los urgentes (rojos). Care, Knowledge Base, Quality y Reconciliation no tenían avisos definidos.

Cómo queda (`own-dashboards.tsx`, `alerts-table.tsx`):
- Una pantalla "Dashboards" para los cinco roles, con el mismo diseño que Helpdesk: título, barra y nombres de columna fijos; botón redondo de Analytics (`AnalyticsRoundLink`).
- Una sola lista de avisos, ordenada por urgencia (morado, rojo, naranja, amarillo). Se abre con todos los avisos (decisión: no hay selector "Urgent / All").
- Columna "Area" con el color del bloque del menú (lo que antes era la pestaña). Se filtra desde Filter. Las áreas sin avisos no aparecen. La familia ve sus tres áreas (Health and Safety, Master data, Governance).
- Se respeta el contrato por módulos: no se cargan los avisos de bloques no contratados (antes Overview los cargaba todos).
- Direcciones antiguas: `?tab=<área>` (menú, enlaces) abre la lista con el filtro "Area: ..." que se quita con una cruz; el botón de Analytics abre el módulo de esa área. Las pestañas antiguas de la familia abren su lista sin filtro.
- ~~"High risk Risk Assessments" de la educadora: segunda lista bajo los avisos.~~ **Quitado del dashboard (Decidido, Irene, 08/11/2026: "no es buena opción de diseño, si tiene muchas alertas no lo verá. Por ahora bórralo y ya veremos").** Ver "Pendiente".
- Si falla la carga de un área, sale un aviso con el nombre del área y el resto de la lista se ve.
- Desaparecen las bolitas con números de cada pestaña.

## Pendiente

- Probado por Irene en pantalla con todos los roles: correcto (08/11/2026).
- Borrado (Irene, 08/11/2026: "Sí, bórralo"): `components/dashboards/dashboard-frame.tsx`, `components/dashboards/tab-counters.tsx`, las funciones `dashboardTabs` y `hrefOfTab` de `lib/dashboards.ts` y los textos del (i) de cada pestaña antigua en `lib/tab-info-data/dashboards.ts` (queda `dashboards/list`). **No** se borró `lib/parent-portal/tab-counts.ts`: lo sigue usando `app/dashboard/parent/layout.tsx`.
- Pendiente (08/11/2026): decidir dónde van los "High risk Risk Assessments" de la educadora, ahora que no están en el dashboard. Se conservan sin usar: `HighRiskPanel` en `components/educator-dashboard-view.tsx`, `components/ra-instance/high-risk-table.tsx`, `lib/ra-instance/high-risk*.ts`; la lista de Risk Assessments sigue mostrando los mismos motivos (`components/ra-instance/pages.tsx`).
- Opción: convertir "High risk Risk Assessments" en avisos del área Safety.
- Opción: mostrar el número de avisos de cada área dentro del filtro Area.
