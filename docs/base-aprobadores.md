# Ventana Assign (cadenas de aprobación)

## "Myself" y "Same as Master" son un interruptor (08/11/2026)

**Estado: Decidido** (Irene, 08/11/2026: "cuando está pulsado Myself no me deja pulsar Same as Master; tengo que desmarcar Myself y entonces se activa Master. Es una u otra, como un switch. Para todos los roles igual"). Implementado; falta probar.

- En cada cadena de la ventana Assign, marcar una casilla desmarca la otra: con "Myself" marcado, pulsar "Same as Master" pasa a seguir al Master (y quita "Myself") sin desmarcar antes. Al revés ya funcionaba.
- Una sola ventana para todos los roles (`components/assign-approvers-dialog.tsx`; los envoltorios para educadoras y para coordinadoras y asistentes solo le pasan datos), así que el cambio vale para todos.
- "Same as Master" sigue desactivada mientras el Master no esté definido.
- Los textos del (i) de las dos casillas lo dicen.

## Pendiente

- **Pendiente (Irene, 08/11/2026: "está bien por ahora"):** "Myself" en la cadena del Noticeboard se guarda pero el Noticeboard no la lee: quien tiene el ajuste "With approval" y la cadena vacía (o solo "Myself") no puede enviar su publicación, y nadie aprueba su propia publicación. Opción: que "Myself" haga que publique directo. No decidido.
