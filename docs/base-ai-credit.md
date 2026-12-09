# Crédito de IA

Creado: 09/12/2026. Boceto: `docs/mockups/nqsphere-ai-credit.html`.

## Pedido
**Decidido** (Irene, 09/12/2026): todos los usuarios pueden tener crédito de IA en su perfil, como la gestión de créditos que había en `riskcare`. El cálculo de lo que se descuenta tiene que ser seguro y cobrar bastante más que el coste, para que Irene no pague de su bolsillo el uso de otros.

## Cómo estaba en `riskcare` (leído en el código por Claude, 09/12/2026)
- Saldo por persona, en dólares australianos, pagado por adelantado. Cada movimiento quedaba guardado y no se podía cambiar ni borrar. Solo el servidor podía escribir.
- Antes de usar la IA se enseñaba el precio máximo y se comprobaba el saldo; después se descontaba el coste real.
- Precio = coste del proveedor × cambio USD→AUD × **1,1** (recargo del 10 %).
- **No había pago online**: el crédito solo se podía añadir desde la base de datos.
- La administradora del servicio no pagaba (estaba en pruebas).
- Dos peticiones a la vez podían pasar las dos la comprobación del saldo; lo que faltaba no se cobraba.
- Solo lo podían usar educator, coordinator y admin.

## Decisiones
- **Cómo se paga: Decidido** (Irene, 09/12/2026): ahora el crédito lo añade NQSphere a mano; la tarjeta (Stripe), antes de producción.
- **Cuánto se cobra: Decidido** (Irene, 09/12/2026): **un 30 % más** de lo que cuesta la IA. Sustituye a "el doble", del mismo día: no se quiere ganar dinero, solo no perderlo.
- **Moneda: Decidido** (Irene, 09/12/2026): por ahora solo Australia, siempre en dólares australianos; quien paga, paga esos dólares (con una tarjeta extranjera, la conversión la hace su banco).
- **El cambio de dólar no es fijo: Decidido** (Irene, 09/12/2026). Solo se usa para calcular el precio: Anthropic cobra a NQSphere en dólares estadounidenses.
- **Movimientos plegados: Decidido** (Irene, 09/12/2026). Se ve el saldo y una línea "Movements (n)" cerrada; al pulsarla, la lista. Igual en My profile y en la ficha de la persona.

## Cómo está construido (Claude, 09/12/2026)
**Estado: Opción** (hasta que Irene lo pruebe).
- Caja "AI credit" en **My profile**, para todos los perfiles: saldo y movimientos. Cada persona ve solo lo suyo.
- La misma caja en **Platform → Users → la persona**, con **Add credit** (importe y nota; un importe negativo quita crédito). Solo con `PLATFORM.BILLING.MANAGE`, el mismo permiso de Invoices. Hasta A$1.000 cada vez.
- Dinero en céntimos enteros. Cada uso se redondea hacia arriba: cuesta al menos 1 céntimo.
- El cambio USD→AUD es el del día (Frankfurter, tipos del Banco Central Europeo, gratis y sin clave; `lib/ai-credit/fx.ts`). Si no contesta, vale el último hasta 7 días; sin ninguno, no se usa la IA. El recargo y los precios de los modelos están en `lib/ai-credit/price.ts`.
- Una sola puerta a la IA, `runWithAiCredit` (`lib/ai-credit/spend.ts`): **aparta** el precio máximo del saldo, llama a la IA, cobra el real y devuelve el resto. Sin saldo no hay llamada, aunque lleguen varias a la vez. Nadie la usa gratis.
- Si la IA no contesta, no se cobra. Si al cerrar el cobro falla la base de datos, queda cobrado el máximo ("AI use in progress"); se corrige con Add credit.
- La primera función que usa IA: la **revisión de una policy** (09/12/2026, `base-policies.md`). Necesita `ANTHROPIC_API_KEY` en `.env.local`. El precio suma las búsquedas en la web (US$10 por 1.000). Piezas comunes para las siguientes: botón y ventana (`components/ai/`), las dos opciones (`lib/ai/depth.ts`) y la llamada con fuentes (`lib/ai/ask.ts`).
- Tablas `ai_credit_balances` y `ai_credit_movements` y funciones `ai_credit_add`, `ai_credit_hold`, `ai_credit_settle`: SQL dado en el chat.

## Probado (Claude, 09/12/2026)
- Cálculo del precio, el cambio del día (contestó 1,5202) y qué pasa si el servicio falla, `npm run typecheck` y `npm run lint`.
- En el navegador, con una página temporal sin login (ya borrada): la caja, la lista, la ventana Add credit y que sin sesión no deja añadir.
- La lista plegada y su apertura, con una página temporal (ya borrada).
- Irene ejecutó el SQL: un crédito añadido se ve en My profile (captura suya, 09/12/2026).
- **Sin probar:** quitar crédito, intentar dejar el saldo por debajo de cero, y un uso de IA de principio a fin.

## Control de lo cobrado y de lo que cuesta (09/12/2026)
Boceto: `docs/mockups/nqsphere-ai-usage.html` (http://localhost:4317/nqsphere-ai-usage.html). Personas e importes inventados. **Programado** (09/12/2026), sin probar con datos reales.

**Decidido** (Irene, 09/12/2026):
- La master quiere ver **lo que se ha cobrado** y **lo que le han cobrado a ella**, y **en rojo cualquier línea que le haga perder dinero**.
- **No se quiere ganar dinero con la IA: solo no perderlo.** Recargo del **30 %**.
- Programar la pantalla del boceto.

**Opción** (construido por Claude, pendiente de que Irene lo pruebe):
- **Platform → AI usage**, con `PLATFORM.BILLING.MANAGE`. Una fila por uso: fecha, persona, servicio, qué fue, cobrado, GST, lo de Anthropic y lo que queda. Arriba, los totales **de las filas que se ven**: filtrando Date por un mes salen los de ese mes. Se puede exportar a Excel.
- Roja cuando lo cobrado, sin GST, no paga lo de Anthropic.
- De 130 cobrados sobre 100 de coste, quitando GST (≈12), tarjeta (≈6) y cambio del banco (≈3), quedan unos 9 de colchón para las revisiones que fallen (comisiones aproximadas).
- El coste, las búsquedas y el cambio del día de cada uso se guardan en la tabla `ai_use_costs`, que nadie ve salvo esta pantalla (SQL dado en el chat).
- Lo de Anthropic se calcula con lo que informa cada respuesta; no es su factura. Si una revisión se corta, se guarda lo usado hasta ese momento y puede haber costado más.
- **Probado (Claude, 09/12/2026):** typecheck y lint; la lista, las líneas rojas y los totales por mes con datos inventados (página temporal ya borrada); que se cuenta lo usado en una respuesta normal y en una cortada, contra un servidor falso. **Sin probar:** con la base de datos y con una revisión real.

## Cobro por encima del máximo (09/12/2026)
- **Visto por Irene:** una In-depth anunciada como "up to A$3.11" cobró **A$6.17**. Error de Claude: se calculó corto lo que la IA lee en la web y la base de datos dejaba cobrar más de lo apartado.
- **Corregido** (Opción hasta que Irene lo pruebe): **nunca se cobra más que el máximo enseñado**; lo que pase de ahí lo paga NQSphere y sale en rojo en AI usage. El texto guardado en caché de Anthropic se calcula a su precio (más barato).
- **Pendiente:** con los números reales de esa revisión (consumo y consola de Anthropic), recortar lo que lee la In-depth o subir su máximo. Hasta entonces puede hacer perder dinero.

## Pendiente
- ¿NQSphere está dada de alta en el **GST**? La pantalla lo da por hecho (un onceavo de lo cobrado). Si no, se quita esa columna.
- Irene: probar quitar más crédito del que hay (no debe dejar).
- Antes de producción: pago con tarjeta, su factura y el GST de la recarga.
- Aviso: si Irene prueba la IA, también necesita ponerse crédito.
