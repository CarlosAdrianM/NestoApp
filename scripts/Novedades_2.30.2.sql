-- NestoApp#177: novedades de NestoApp en la tabla dbo.Novedades (Nesto#372).
-- Ejecutar a mano en la base de datos al publicar la versión (la app las lee de
-- GET api/Novedades?ambito=NestoApp, NestoApp#186).
-- REGLA DE ORO: lenguaje de usuario, nunca técnico. Solo cambios que el usuario percibe.
--
-- 2.30.2 (14/12/2026): patch.
-- Corregido: desde la 2.30.1 no se podían poner unidades de oferta en la plantilla de venta (aviso de David, 14/12/26,
-- ref. 35894 al cliente 32814): el campo «Oferta» salía bloqueado en todos los productos.
-- #311 productos repetidos al modificar un pedido y #310 pedido que se queda sin líneas (gemela de NestoAPI#538).
-- Requisitos en la API: las DOS últimas solo se notan cuando la API esté publicada con PRODUCTOS_REPETIDOS (#311) y con
-- NestoAPI#538 (#310). Hasta entonces la app guarda como siempre. Si la API aún no está publicada, ejecutar de momento
-- solo la primera (o esperar a publicarla): el script solo inserta las que falten, así que se puede relanzar.
-- Se puede ejecutar al publicar en Master: quien aún no la tiene la ve marcada como
-- «Aún no ha llegado a tu móvil».
-- Se puede ejecutar más de una vez: solo inserta las que falten.

INSERT INTO dbo.Novedades ([Version], Fecha, Categoria, Titulo, Descripcion, Ambito, Usuario)
SELECT '2.30.2', '2026-12-14', n.Categoria, n.Titulo, n.Descripcion, 'NestoApp', SUSER_SNAME()
FROM (VALUES
    (N'Corregido', N'Ya se pueden volver a poner unidades de oferta en la plantilla',
     N'Desde la última versión, al abrir un producto en la plantilla de venta la casilla «Oferta» salía bloqueada y no dejaba poner las unidades de regalo (un 3+1, por ejemplo). Ya funciona como siempre. Solo sigue bloqueada en los productos que no admiten descuento.'),
    (N'Mejorado', N'Aviso si añades a un pedido un producto que ya tenía',
     N'Al modificar un pedido, si añades en una línea nueva un producto que el pedido ya llevaba, la app te lo dice antes de guardar (cuántas unidades tenía y cuántas añades) y te pregunta si lo quieres igualmente en otra línea. Si era un despiste, cancela y cambia la cantidad de la línea que ya estaba.'),
    (N'Mejorado', N'Si un pedido se queda sin líneas, la app pregunta si lo borras',
     N'Si al modificar un pedido le quitas todas las líneas, ya no se guarda vacío: la app te pregunta si quieres borrarlo. Si dices que sí, lo borra y lo quita de la lista; si dices que no, el pedido se queda como estaba. Cuando el pedido no se puede borrar, te explica por qué.')
) AS n (Categoria, Titulo, Descripcion)
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Novedades x
    WHERE x.Ambito = 'NestoApp' AND x.[Version] = '2.30.2' AND x.Titulo = n.Titulo
);

-- Comprobación: 3 filas.
SELECT Id, [Version], Categoria, Titulo, Ambito, Estado
FROM dbo.Novedades WHERE Ambito = 'NestoApp' AND [Version] = '2.30.2' ORDER BY Id;
