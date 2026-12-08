# Crédito de IA

Creado: 09/12/2026. Boceto: `docs/mockups/nqsphere-ai-credit.html`.

## Pedido
**Decidido** (Irene, 09/12/2026): todos los usuarios pueden tener crédito de IA en su perfil, como la gestión de créditos que había en `riskcare`. El cálculo de lo que se descuenta tiene que ser seguro y cobrar bastante más que el coste, para que Irene no pague de su bolsillo el uso de otros.

## Cómo estaba en `riskcare` (leído en el código por Claude, 09/12/2026)
- Saldo por persona, en dólares australianos, pagado por adelantado. Cada movimiento queda guardado y no se puede cambiar ni borrar. Solo el servidor puede escribir.
- Antes de usar la IA se enseñaba el precio máximo y se comprobaba el saldo; después se descontaba el coste real.
- Precio = coste del proveedor × cambio USD→AUD × **1,1** (recargo del 10 %).
- **No había pago online**: el crédito solo se podía añadir desde la base de datos ("Adding credit online is not available yet").
- La administradora del servicio no pagaba (estaba en pruebas).
- Dos peticiones a la vez podían pasar las dos la comprobación del saldo; lo que faltaba no se cobraba.
- Solo lo podían usar educator, coordinator y admin.

## Propuesta de Claude (09/12/2026)
**Estado: Opción.**
- Caja "AI credit" en **My profile**, la misma para todos los perfiles: saldo, movimientos (lista común) y "Add credit".
- Una sola pieza de cobro para cualquier función de IA que venga: antes de llamar a la IA **se aparta** el precio máximo del saldo y al terminar se devuelve lo que sobra. Sin saldo no hay llamada, aunque lleguen varias a la vez.
- Nadie usa la IA gratis.

## Pendiente (Irene)
- Cómo se paga el crédito.
- Cuánto se cobra sobre el coste. Con el 10 % de `riskcare` se perdería dinero: entre el GST, la comisión de la tarjeta y el cambio de moneda se va más del 10 %.
