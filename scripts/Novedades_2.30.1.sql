-- NestoApp#177: novedades de NestoApp en la tabla dbo.Novedades (Nesto#372).
-- Ejecutar a mano en la base de datos al publicar la versión (la app las lee de
-- GET api/Novedades?ambito=NestoApp, NestoApp#186).
-- REGLA DE ORO: lenguaje de usuario, nunca técnico. Solo cambios que el usuario percibe.
--
-- 2.30.1 (10/12/2026): patch (ninguna pantalla ni menú nuevo; retoques a lo que ya había).
-- #309 regalo de bienvenida (NestoAPI#912), #305 borrar pedido (sugerencia 1283), #306 pendientes de autorización en la
-- lista (sugerencia 1523), #300 cambio de forma fiscal (NestoAPI#876), #301 datos de transferencia (NestoAPI#887),
-- #307 de dónde sale el descuento, #296 pedido modificado por otro, #303 estado de cada dirección (sugerencia 1516),
-- #294 autorizar por grupo (NestoAPI#909), #295 modo 6 en tienda, #308 devueltos (sugerencia 1552), #297 cupón adelantado
-- (NestoAPI#910), #302 descuentos al modificar (incidencia 1504), #304 portes (pedido 932043), #299 doble pulsación,
-- #298 nota de entrega (sugerencia 1459). Y lo de Nesto del 01 al 10/12/26 que faltaba en la app: cupones sin gastar en
-- Rapports (1539), alta desde el buscador de clientes (1538), eventos pasados (1617), buscar en los pedidos ya servidos
-- (1557), autorización posiblemente duplicada (1556), buscar rapports de todos sus clientes (1628) y el color del stock.
-- La 1459 es la única que nace de una sugerencia de ámbito NestoApp: va por UPDATE. Las demás sugerencias citadas son de
-- ámbito Nesto (las lleva su script): aquí van como INSERT.
-- Sin novedad (no se nota o es interno): el enlace de pago manda su pedido (NestoAPI#849).
-- Requisitos en la API (si faltan, la app no enseña nada o enseña el mensaje de la API, nunca falla): publicada con #876,
-- #887, #909, #910, #912, el motivo del descuento (MotivoDescuento) y api/Cupones/Resumen y Pendientes.
-- Se puede ejecutar al publicar en Master: quien aún no la tiene la ve marcada como
-- «Aún no ha llegado a tu móvil».
-- Se puede ejecutar más de una vez: solo inserta las que falten.

INSERT INTO dbo.Novedades ([Version], Fecha, Categoria, Titulo, Descripcion, Ambito, Usuario)
SELECT '2.30.1', '2026-12-10', n.Categoria, n.Titulo, n.Descripcion, 'NestoApp', SUSER_SNAME()
FROM (VALUES
    (N'Nuevo', N'Regalo de bienvenida en el primer pedido de un cliente',
     N'Cuando haces el primer pedido de un cliente nuevo, la plantilla añade sola el regalo de bienvenida: una unidad sin cargo, marcada como «Regalo». No tienes que hacer nada. Si ese cliente no lo quiere, ponle cantidad 0 y no vuelve a salir en ese pedido.'),
    (N'Nuevo', N'Borrar un pedido desde la app',
     N'En el detalle del pedido, abajo del todo, tienes «Borrar pedido». Te pide confirmación, porque no se puede deshacer. Si el pedido ya no se puede borrar (tiene picking, albarán, factura, un envío en curso o un cobro), la app te dice por qué y qué hay que hacer antes.'),
    (N'Nuevo', N'Los pedidos que esperan autorización ya no desaparecen',
     N'Un pedido que has mandado a autorizar todavía no existe como pedido, y por eso no lo veías en ningún sitio. Ahora sale arriba en la lista de pedidos, marcado «Pendiente de autorización», con el cliente, el importe y desde cuándo espera. Tócalo para ver cómo va la solicitud.'),
    (N'Nuevo', N'Rapports: clientes con un cupón de evento sin gastar',
     N'En Rapports, dentro de «Llamar», hay una pestaña nueva, «Cupones»: tus clientes que tienen un cupón de un evento o una masterclass sin gastar, con el que caduca antes arriba y los días que le quedan. Desde ahí puedes llamarlos o escribirles por WhatsApp antes de que lo pierdan.'),
    (N'Nuevo', N'Lista de pedidos: buscar también en los pedidos ya servidos',
     N'En la lista de pedidos, escribe el número de cliente, el nombre o el teléfono y toca «Buscar también en los pedidos ya servidos»: la app busca entre todos los pedidos de tus clientes, no solo entre los pendientes. Con «Volver a mis pedidos» recuperas la lista de siempre.'),
    (N'Nuevo', N'Alta de cliente por cambio de forma fiscal',
     N'Cuando un cliente cambia de forma fiscal (de autónomo a sociedad, cambio de titular…) y lo das de alta de nuevo con ese origen, la app te pide su número anterior y copia sus condiciones: vendedor, IVA, forma y plazos de pago, descuentos y ofertas. Puedes desmarcar lo que no quieras copiar. Al terminar te dice qué ha copiado y, si el cliente anterior tenía pedidos pendientes, te ofrece pasarlos al nuevo.'),
    (N'Nuevo', N'Eventos: copiar los datos para pagar por transferencia',
     N'En una reserva de un evento que está pendiente de pago tienes un botón para sacar los datos de la transferencia: el importe, la cuenta, el beneficiario y el concepto que tiene que poner el cliente. Puedes copiarlos o mandárselos por WhatsApp.'),
    (N'Nuevo', N'Eventos: pestañas «En curso» y «Pasados»',
     N'La pantalla de Eventos tiene ahora dos pestañas. En «En curso» están los de siempre, y en «Pasados» puedes consultar los que ya se han celebrado, del más reciente al más antiguo.'),
    (N'Mejorado', N'La app te dice de dónde sale un descuento',
     N'Si a una línea le sale un descuento que tú no has puesto, ahora ves el motivo debajo: «Descuento por Outlet», «Descuento de la campaña…». Sale en la plantilla de venta y en la línea del pedido. No cambia ningún precio: solo te lo explica.'),
    (N'Mejorado', N'Aviso si otra persona cambia el pedido que tienes abierto',
     N'Si mientras tienes un pedido abierto otra persona lo modifica, o el almacén saca su picking, la app te avisa con una banda arriba antes de que guardes, y puedes recargarlo conservando tus cambios. Antes solo te enterabas al guardar.'),
    (N'Mejorado', N'Buscador de clientes: el estado de cada dirección',
     N'Al buscar un cliente con varias direcciones, cada una enseña su estado («Visita de comercial», «Comisiona vendedor»…) en pequeño junto al número de cliente, para que sepas cuál elegir.'),
    (N'Mejorado', N'Rapports: al buscar una palabra salen los de todos tus clientes',
     N'Al buscar una palabra en Rapports salen los rapports de todos tus clientes, también los de los clientes que llevas por tu grupo de productos (por ejemplo, peluquería) aunque en su ficha figure otro vendedor, y los escribiera quien los escribiera. Antes solo salían los de los clientes con tu vendedor en la ficha.'),
    (N'Mejorado', N'Buscador de clientes: si no existe, te ofrece darlo de alta',
     N'Si buscas un cliente y no hay ninguno, la app te lo dice claramente (ya no como un «Error») y te ofrece darlo de alta. El alta se abre con lo que habías escrito: el teléfono, el correo o el nombre.'),
    (N'Mejorado', N'«Ver stock» te explica el color',
     N'Al pulsar «Ver stock» en una línea de la plantilla, la app te explica además qué significa su color: que lo hay en otro almacén, que llega con lo que está pendiente de recibir del proveedor o que hay stock pero está comprometido en otros pedidos.'),
    (N'Mejorado', N'Autorizaciones de pedidos: también puede autorizar quien tiene permiso por su grupo',
     N'En «Autorizaciones de pedidos», los botones para autorizar o denegar le salen ahora a todo el que puede hacerlo (Dirección, Almacén, Tiendas…), no solo a quien lo tenía marcado en su usuario.'),
    (N'Mejorado', N'Autorizaciones de pedidos: aviso si la petición parece repetida',
     N'Si una petición de autorización parece repetida de otra que ya se autorizó, la app lo avisa con el pedido que ya salió y pregunta antes de crear el pedido dos veces.'),
    (N'Mejorado', N'«Junto con lo pendiente del cliente» no se ofrece en pedidos de tienda',
     N'En un pedido que sale solo de una tienda (Alcobendas o Reina) ya no se ofrece el modo de entrega «Junto con lo pendiente del cliente», porque ahí no se puede usar.'),
    (N'Mejorado', N'Envíos devueltos: solo los que vuelven de verdad',
     N'En «Envíos devueltos» ya solo se te pregunta qué hacer con los envíos que vuelven de verdad. Los que siguen en reparto con una incidencia salen como «Sigue en reparto» y no te piden decidir: será Logística quien diga si vuelven.'),
    (N'Mejorado', N'Cupón adelantado: quién lo adelantó y aviso si el cliente no va',
     N'En un cupón de evento que se ha usado antes por excepción se ve quién lo adelantó y cuándo. Y si al final el cliente no asiste al curso, te llega un aviso al móvil.'),
    (N'Corregido', N'Modificar un pedido con descuentos de campaña o muestras',
     N'Al abrir un pedido en la plantilla para modificarlo, las líneas con descuento de campaña y las muestras salían sin su descuento, y los totales y los portes no cuadraban. Ahora se ve el descuento real y, si no tocas la línea, lo conserva al guardar.'),
    (N'Corregido', N'Los portes ya no se pueden modificar ni borrar',
     N'La línea de portes de un pedido se podía abrir y dejar a cero sin querer. Ahora no se puede modificar ni borrar: los portes los pone y los quita la app al guardar.'),
    (N'Corregido', N'Error al pulsar dos veces «Crear pedido»',
     N'Si se pulsaba dos veces el botón de crear el pedido podía salir un error, aunque el pedido se hubiera guardado bien. Ahora el botón se desactiva mientras se envía.')
) AS n (Categoria, Titulo, Descripcion)
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Novedades x
    WHERE x.Ambito = 'NestoApp' AND x.[Version] = '2.30.1' AND x.Titulo = n.Titulo
);

-- Sugerencia 1459 (Marta, 25/11/26): «poner en los pedidos que se vea que es una nota de entrega».
-- De momento se ve en el detalle del pedido; en las listas, cuando la API dé el dato (NestoAPI#925).
UPDATE dbo.Novedades SET
    Categoria = N'Mejorado',
    Titulo = N'Se ve cuándo un pedido es una nota de entrega',
    Descripcion = N'Al abrir una nota de entrega o de recogida, la app lo dice claramente: en el título de la pantalla y con una etiqueta junto al número. En las listas de pedidos se verá también en cuanto esté preparado.',
    Estado = 'Implementada', [Version] = '2.30.1',
    Usuario = SUSER_SNAME(), Fecha_Modificación = GETDATE()
WHERE Id = 1459 AND Ambito = 'NestoApp' AND TextoOriginal IS NOT NULL AND [Version] IS NULL;

-- Comprobación: 23 filas (22 nuevas + la 1459).
SELECT Id, [Version], Categoria, Titulo, Ambito, Estado
FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' ORDER BY Id;
