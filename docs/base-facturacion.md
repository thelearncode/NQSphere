# Facturación al servicio

Lo que NQSphere cobra a cada servicio. La compra de cursos ya existía (`base-cursos.md`, "Comprar un curso"); aquí se añade la cuota mensual y el espacio extra, sobre la misma tabla.

**Estado: en el código. Irene ejecutó el SQL el 23/12/2026. Falta probarlo.**

## Decidido (Irene, 23/12/2026)
- **Orden:** primero la facturación al servicio; después Shared Files (`base-knowledge-base.md`); en tercer lugar, una forma de hacer copias de seguridad de esos ficheros.
- El servicio paga **una mensualidad fija por la app**.
- Puede **comprar más espacio** (mensual, se cambia de un mes a otro).
- El admin puede **comprar para su equipo los cursos que crea Irene**.
- **Irene factura en su propio sistema de contabilidad** (por ahora serán pocas). NQSphere **prepara** lo que hay que facturar, **no envía nada**, y ella **marca cada una como hecha, con el día** en que la hizo.

## Opción (propuesta de Claude, construida el 23/12/2026; a confirmar)
- **Platform > Invoices:** una fila por factura que hacer (cuota, espacio y cursos), con "View" (datos del cliente, líneas, GST y total), "Mark as done" (día y, si quiere, el número de su factura), "Undo" y "Cancel". Se exporta a Excel con los datos del cliente. Sustituye a "Mark paid / Not paid" y a "Invoice details".
- **Lo que ve la app ya no es una factura:** no dice "Tax invoice" ni tiene número de factura, solo una referencia (NQS-0001). Así no hay dos facturas de lo mismo.
- **El admin del servicio** tiene el menú **Billing** (`BILLING.MANAGE`): su mensualidad, su espacio y "Charges" (lo que se le ha cargado, sin estados ni documento). Sale de la tienda la lista "Our invoices".
- **Precios** (Platform > Invoices > Prices), sin GST: mensualidad estándar, espacio incluido (10 GB) y precio por GB extra y mes. Cada servicio puede tener su mensualidad (Plans; vacío = la estándar).
- **La mensualidad no se cobra hasta que** haya precio y, en ese servicio, **"Charged from"** (Plans). No puede ser anterior al mes pasado. Los cursos y el espacio extra se cargan al comprarlos, con o sin esa fecha.
- **Cada mes:** la cuota **del mes que empieza** (por adelantado) y el espacio extra **del mes anterior** (cada día se paga lo máximo que hubo). El primer mes, si no empieza el día 1, por días. Los cursos, al comprarlos.
- Las filas del mes las crea una tarea diaria (pg_cron) y también se crean al abrir Platform > Invoices. Nunca salen dos veces; una anulada no vuelve a salir.
- **Espacio extra:** tramos +10, +50 y +100 GB; lo cambia el admin en Billing. Al bajar se mantiene el precio acordado; al subir, el vigente. Con precio 0 no se vende. No se puede bajar por debajo de lo que ocupan los ficheros (se activa con el SQL de Shared Files).
- A la semana sin marcarla, sale en rojo en el To do.

## Pendiente
- Precio de la mensualidad y del GB extra (Irene). **No poner precio del GB hasta que Shared Files esté probado.**
- Cuota por adelantado (como está) o a mes vencido (Irene).
- En las reglas del proyecto pone "facturación **por módulos**"; la mensualidad fija la sustituye por ahora (Irene, confirmar). La fila ya admite varias líneas: más adelante puede ser una por módulo.
