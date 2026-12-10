/**
 * NestoApp#277 (Nesto a98499ce, Novedades 1215): el stock de una línea de la plantilla tiene que ser
 * el del almacén ELEGIDO. `POST PlantillaVentas/PonerStock` rellena el campo legado `cantidadDisponible`
 * con el del primer almacén de la lista (`stocks[0]`, que además puede salir del parámetro de usuario
 * `AlmacenesPlantillaVenta`), y no devuelve `stockActualizado` ni `colorStock`. Este fichero es el único
 * sitio que decide «el disponible del almacén elegido»: nunca se usa el dato de otro almacén.
 */

const mismoAlmacen = (a: any, b: any) =>
  (a ?? '').toString().trim().toUpperCase() === (b ?? '').toString().trim().toUpperCase();

/** El disponible del almacén elegido según `stocks[]`, o null si ese almacén no viene. */
export function disponibleEnAlmacen(linea: any, almacen: string): number | null {
  const stock = (linea?.stocks || []).find((s: any) => mismoAlmacen(s?.almacen, almacen));
  return stock ? +stock.cantidadDisponible || 0 : null;
}

/**
 * Tras PonerStock: cambia el disponible legado por el del almacén elegido. Si ese almacén no viene en
 * `stocks`, la línea queda sin dato (`stockActualizado` false), y se pide con CargarStocks al abrirla.
 */
export function ponerDisponibleDelAlmacen<T = any>(lineas: T[], almacen: string): T[] {
  for (const linea of (lineas || []) as any[]) {
    const disponible = disponibleEnAlmacen(linea, almacen);
    if (disponible === null) {
      linea.cantidadDisponible = 0;
      linea.stockActualizado = false;
    } else {
      linea.cantidadDisponible = disponible;
    }
  }
  return lineas;
}

/**
 * Lo que dice el color del stock de una línea, en este orden (la regla de Nesto `ColorStockDisponible`, 02/12/26):
 * hay en mi almacén; no, pero sí contando los demás; no hay disponible, pero llega con lo pendiente de recibir del
 * proveedor; no llega, pero hay stock físico comprometido en otros pedidos; ni lo hay ni está pedido. Si se cumplen
 * «pendiente de recibir» y «comprometido», gana el primero: lo pendiente llega para este pedido.
 */
export type NivelStock = 'sinCantidad' | 'miAlmacen' | 'otrosAlmacenes' | 'pendienteRecibir' | 'comprometido' | 'noHay';

const numero = (valor: any) => +valor || 0;
const unidadesPedidas = (producto: any) => numero(producto?.cantidad) + numero(producto?.cantidadOferta);
/** El disponible puede ser negativo (hay más pedido que stock): lo pendiente cubre primero eso. */
const disponibleEntreTodos = (producto: any) =>
  Math.max(numero(producto?.cantidadDisponible), numero(producto?.StockDisponibleTodosLosAlmacenes));
const hayFisicoComprometido = (producto: any, pedidas: number) => numero(producto?.stock) > 0 && numero(producto?.stock) >= pedidas;

export function nivelStock(producto: any): NivelStock {
  const pedidas = unidadesPedidas(producto);
  if (pedidas === 0) return 'sinCantidad';
  if (numero(producto.cantidadDisponible) >= pedidas) return 'miAlmacen';
  if (numero(producto.StockDisponibleTodosLosAlmacenes) >= pedidas) return 'otrosAlmacenes';
  const pendiente = numero(producto.cantidadPendienteRecibir);
  if (pendiente > 0 && disponibleEntreTodos(producto) + pendiente >= pedidas) return 'pendienteRecibir';
  if (hayFisicoComprometido(producto, pedidas)) return 'comprometido';
  return 'noHay';
}

/** Los colores de siempre de la app (no se cambia la paleta): verde, amarillo, azul, oscuro y rojo. */
const COLOR_DEL_NIVEL: { [nivel in NivelStock]: string } = {
  sinCantidad: 'default',
  miAlmacen: 'success',
  otrosAlmacenes: 'warning',
  pendienteRecibir: 'primary',
  comprometido: 'dark',
  noHay: 'danger',
};

/** El color de la cantidad según el stock del almacén elegido (antes, privado en el detalle). */
export function colorStock(producto: any): string {
  return COLOR_DEL_NIVEL[nivelStock(producto)];
}

/** Qué significa el color de esa línea, para «Ver Stock». '' si la línea no lleva cantidad. */
export function explicacionStock(producto: any): string {
  switch (nivelStock(producto)) {
    case 'sinCantidad':
      return '';
    case 'miAlmacen':
      return 'Hay disponible en su almacén para esta cantidad.';
    case 'otrosAlmacenes':
      return 'No hay bastante disponible en su almacén, pero sí contando los demás almacenes.';
    case 'pendienteRecibir':
      return 'No hay bastante disponible, pero con lo pendiente de recibir del proveedor llega.'
        + (hayFisicoComprometido(producto, unidadesPedidas(producto)) ? ' Además hay stock físico, pero está comprometido en otros pedidos.' : '');
    case 'comprometido':
      return 'Hay stock físico, pero está comprometido en otros pedidos; con lo disponible no llega.';
    default:
      return 'No hay bastante disponible, ni contando los demás almacenes, ni con lo pendiente de recibir del proveedor, '
        + 'ni contando el stock comprometido en otros pedidos.';
  }
}

/** Lo que devuelve `GET PlantillaVentas/CargarStocks?almacen=` (ya es del almacén pedido). */
export function aplicarStockDelAlmacen(producto: any, data: any): void {
  producto.stockActualizado = true;
  producto.stock = data.stock;
  producto.cantidadDisponible = data.cantidadDisponible;
  producto.cantidadPendienteRecibir = data.cantidadPendienteRecibir;
  producto.StockDisponibleTodosLosAlmacenes = data.StockDisponibleTodosLosAlmacenes;
  producto.colorStock = colorStock(producto);
}
