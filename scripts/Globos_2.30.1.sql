/*
    10/12/26: globos («consejos», NestoAPI#774) de NestoApp para lo nuevo de la 2.30.1.
    En NestoApp la Pantalla es la ruta («pedido-venta», «cliente»…) y el Ancla «<ruta>.<Control>» (directiva globoAncla).
    Los globos con ancla ESPERAN a que su control se vea (hasta 10 s), así que solo salen a quien le toca: el del regalo
    de bienvenida, en el primer pedido de un cliente nuevo; el de «Pendiente de autorización», a quien tiene alguna
    solicitud pendiente; el de buscar en los pedidos ya servidos, al escribir en el buscador; el del cliente anterior, en
    un alta por cambio de forma fiscal; el de los datos de transferencia, en un evento con una reserva pendiente de pago;
    y el de «Cupones», dentro de «Llamar» en Rapports.
    VersionDesde 2.30.1: una app anterior no tiene los controles. Cada globo enlaza con su novedad (ejecutar ANTES
    scripts/Novedades_2.30.1.sql; si se lanza antes, al relanzarlo se enlazan) para el botón «Ver la novedad».
    Lanzar DESPUÉS de publicar la 2.30.1. Duran 45 días. Para todos (Grupos NULL).
    Ejecutar en SSMS contra NV. Idempotente: no repite un globo con la misma Aplicación + Pantalla + Ancla.
*/
SET NOCOUNT ON;
USE NV;

DECLARE @hoy date = CAST(GETDATE() AS date);
DECLARE @fin date = DATEADD(day, 45, @hoy);
DECLARE @orden int = ISNULL((SELECT MAX(Orden) FROM dbo.Globos WHERE Aplicacion = 'NestoApp'), 0);

DECLARE @novRegalo int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Regalo de bienvenida en el primer pedido de un cliente');
DECLARE @novBorrar int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Borrar un pedido desde la app');
DECLARE @novPendientes int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Los pedidos que esperan autorización ya no desaparecen');
DECLARE @novBuscar int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Lista de pedidos: buscar también en los pedidos ya servidos');
DECLARE @novCupones int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Rapports: clientes con un cupón de evento sin gastar');
DECLARE @novFiscal int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Alta de cliente por cambio de forma fiscal');
DECLARE @novTransferencia int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Eventos: copiar los datos para pagar por transferencia');
DECLARE @novPasados int = (SELECT TOP 1 Id FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.1' AND Titulo = N'Eventos: pestañas «En curso» y «Pasados»');

DECLARE @g TABLE (Aplicacion varchar(10), VersionDesde varchar(23), Pantalla nvarchar(60), Ancla nvarchar(120),
                  Titulo nvarchar(100), Texto nvarchar(500), Grupos nvarchar(500), Orden int, NovedadId int);
INSERT INTO @g VALUES
('NestoApp', '2.30.1', 'plantilla-venta', 'plantilla-venta.RegaloBienvenida', N'Nuevo: regalo de bienvenida',
 N'Es el primer pedido de este cliente, así que la aplicación ha añadido sola su regalo de bienvenida: una unidad sin cargo. Si el cliente no lo quiere, póngale cantidad 0 y no volverá a salir en este pedido.',
 NULL, @orden + 10, @novRegalo),
('NestoApp', '2.30.1', 'pedido-venta', 'pedido-venta.BorrarPedido', N'Nuevo: borrar el pedido',
 N'Desde aquí puede borrar el pedido. Le pedirá confirmación, porque no se puede deshacer. Si ya no se puede borrar (tiene picking, albarán, factura o un cobro), le dirá por qué y qué hay que hacer antes.',
 NULL, @orden + 20, @novBorrar),
('NestoApp', '2.30.1', 'lista-pedidos-venta', 'lista-pedidos-venta.PendientesAutorizacion', N'Pendientes de autorización',
 N'Estos pedidos todavía no existen: esperan a que alguien los autorice. Aquí ve el cliente, el importe y desde cuándo esperan. Toque uno para ver cómo va su solicitud.',
 NULL, @orden + 30, @novPendientes),
('NestoApp', '2.30.1', 'lista-pedidos-venta', 'lista-pedidos-venta.BuscarEnTodos', N'Nuevo: buscar en los ya servidos',
 N'La lista solo enseña los pedidos pendientes. Con este botón busca lo que ha escrito (número de cliente, nombre o teléfono) también entre los pedidos ya servidos de sus clientes.',
 NULL, @orden + 40, @novBuscar),
('NestoApp', '2.30.1', 'lista-rapports', 'lista-rapports.Cupones', N'Nuevo: cupones sin gastar',
 N'Aquí ve qué clientes suyos tienen un cupón de un evento sin gastar, con el que caduca antes arriba. Llámelos o escríbales por WhatsApp antes de que lo pierdan.',
 NULL, @orden + 50, @novCupones),
('NestoApp', '2.30.1', 'cliente', 'cliente.ClienteAnterior', N'Cambio de forma fiscal',
 N'Indique el número que tenía este cliente antes del cambio. La aplicación copiará sus condiciones (vendedor, IVA, pagos, descuentos y ofertas; desmarque lo que no quiera) y, al terminar, le ofrecerá pasar sus pedidos pendientes al cliente nuevo.',
 NULL, @orden + 60, @novFiscal),
('NestoApp', '2.30.1', 'evento', 'evento.DatosTransferencia', N'Nuevo: datos de la transferencia',
 N'Esta reserva está pendiente de pago. Pulse aquí para sacar el importe, la cuenta y el concepto que tiene que poner el cliente, y cópielos o mándeselos por WhatsApp.',
 NULL, @orden + 70, @novTransferencia),
('NestoApp', '2.30.1', 'eventos', 'eventos.Pestanas', N'Nuevo: eventos pasados',
 N'En «Pasados» puede consultar los eventos que ya se han celebrado, del más reciente al más antiguo. «En curso» es la lista de siempre.',
 NULL, @orden + 80, @novPasados);

INSERT INTO dbo.Globos (Aplicacion, VersionDesde, Pantalla, Ancla, Titulo, Texto, Grupos, FechaDesde, FechaHasta, Orden, NovedadId)
SELECT g.Aplicacion, g.VersionDesde, g.Pantalla, g.Ancla, g.Titulo, g.Texto, g.Grupos, @hoy, @fin, g.Orden, g.NovedadId
FROM @g g
WHERE NOT EXISTS (SELECT 1 FROM dbo.Globos x WHERE x.Aplicacion = g.Aplicacion AND x.Pantalla = g.Pantalla
                  AND ISNULL(x.Ancla, N'') = ISNULL(g.Ancla, N''));
SELECT @@ROWCOUNT AS GlobosInsertadosAhora;

-- Si se lanzó antes que Novedades_2.30.1.sql, al relanzarlo se enlazan.
UPDATE x SET x.NovedadId = g.NovedadId
FROM dbo.Globos x JOIN @g g ON g.Aplicacion = x.Aplicacion AND g.Pantalla = x.Pantalla
     AND ISNULL(g.Ancla, N'') = ISNULL(x.Ancla, N'')
WHERE x.NovedadId IS NULL AND g.NovedadId IS NOT NULL;
SELECT @@ROWCOUNT AS GlobosEnlazadosASuNovedadAhora;

SELECT Id, Aplicacion, VersionDesde, Pantalla, Ancla, Orden, NovedadId, FechaDesde, FechaHasta, Activo FROM dbo.Globos
WHERE Aplicacion = 'NestoApp' ORDER BY Pantalla, Orden;
