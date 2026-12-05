# Daily Checklist

## Situación de partida (03/12/2026)
- En el código solo existe la entrada del menú `daily-checklist` (`lib/menus/definition.ts`). No hay pantalla, tablas ni migraciones.
- Irene pasó como muestra la hoja actual en papel/web: una tabla de 18 puntos × 7 días (Monday a Sunday), una casilla por día con "who?" en cada marca y "Completed By" al final.

## Pantalla de la educadora: boceto (03/12/2026)

**Estado: Opción** (propuesta de Claude; pendiente de Irene). Boceto: `docs/mockups/koolanga-educator-daily-checklist.html` (`#week` abre la semana y `#print` abre la hoja para imprimir).

- **Today** (vista por defecto): solo el día de hoy, con la fecha, una barra de progreso ("11 of 18 checked") y quién empezó la revisión y a qué hora.
- **Los 18 puntos se agrupan por zonas**: Inside the home, Bathroom and nappy area, Outside y General. Los textos son los de la muestra, porque la lista la pone el servicio.
- **Cada punto tiene dos botones grandes, OK y Not OK**, en vez de casillas pequeñas. Se guardan la hora y la persona, así que desaparece el "who?" de cada marca.
- **Not OK** abre debajo: "What is wrong?", una foto y dos salidas: "I fixed it now" o "Not fixed yet". Lo que no está arreglado sale en "Needs you" hasta que se marca "It's fixed now".
- **UV rating checked** se responde con el nivel (Low, Moderate, High, Very high o Extreme). Desde High sale el recordatorio de gorros, crema y sombra.
- **"Everything else OK" por zona**, para ir rápido. Riesgo: que se marque sin mirar. Si Irene prefiere obligar a mirar punto por punto, se quita.
- **Cierre**: "Checked by Sarah Jones", una casilla "I checked everything on this list before the children arrived" y el botón Finish, que solo se activa cuando están todos los puntos.
- **This week**: la tabla de la semana como la de papel, con ✓, la herramienta (estaba mal y se arregló) o ✕ (sin arreglar). Cada día lleva quién lo hizo y a qué hora; el día sin revisar sale en rojo ("Not done"); los días sin cuidado salen en gris ("No care").
- **Print / Download PDF**: la semana en papel ("Daily Safety Checklist"), con quién y hora de cada día y la lista de "What was wrong this week". Sirve para las inspecciones.
- **La lista la pone Koolanga** (admin): la educadora no la cambia. La misma pantalla, en solo lectura, sirve para la coordinadora (reutilizar, no repetir).

### Por decidir
- Si se quita "COVID-19 procedures followed", que parece antiguo.
- Si se reescriben los puntos en inglés más sencillo; por ejemplo, la frase de las puertas y las llaves es larga.
- Si un punto sin arreglar avisa a la coordinadora en el momento o solo sale en su lista.
- Qué días le tocan a cada educadora (sus días de cuidado), para saber cuándo un día "falta".
