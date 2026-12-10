/**
 * NestoApp#309 / NestoAPI#912 (Carlos 03/12/26): en el primer pedido de cada cliente se PROPONE una unidad del producto
 * de bienvenida al 100 % de descuento. `GET api/PedidosVenta/RegaloPrimerPedido?empresa&cliente&contacto&almacen&pedido`
 * contesta 200 con la propuesta o 204 si no aplica. La línea la pinta la plantilla; el vendedor puede quitarla y, si la
 * quita, no vuelve sola en ese pedido (se pregunta una vez por cliente).
 */
export interface RegaloPrimerPedido {
  Producto: string;
  Texto: string;
  Cantidad: number;
  Precio: number;
  /** Tanto por uno (1 = 100 %). */
  Descuento: number;
  AplicarDescuento: boolean;
  Iva?: string;
  Familia?: string;
  Grupo?: string;
  Subgrupo?: string;
  Motivo?: string;
  Almacen?: string;
  Disponible?: number;
  /** Ya no los manda la API (sin disponible no hay propuesta), pero si llegan se enseñan. */
  HayStock?: boolean;
  AvisoStock?: string;
}

export const MOTIVO_REGALO_PRIMER_PEDIDO = 'Regalo de bienvenida por su primer pedido';

/** ¿Hay propuesta? (204 llega como null; una respuesta sin producto tampoco vale.) */
export function hayRegaloPrimerPedido(regalo: RegaloPrimerPedido | null | undefined): regalo is RegaloPrimerPedido {
  return !!regalo && !!(regalo.Producto ?? '').toString().trim();
}

/** El aviso de stock que hay que enseñar junto a la línea, o cadena vacía. */
export function avisoStockRegalo(regalo: RegaloPrimerPedido | null | undefined): string {
  return regalo && regalo.HayStock === false ? (regalo.AvisoStock ?? '').toString().trim() : '';
}

/** Los campos de la línea de la plantilla que pone la propuesta (sobre una línea nueva o sobre la que ya hubiera). */
export function camposRegaloPrimerPedido(regalo: RegaloPrimerPedido): any {
  return {
    cantidad: +regalo.Cantidad || 1,
    cantidadOferta: 0,
    precio: +regalo.Precio || 0,
    descuento: regalo.Descuento == null ? 1 : +regalo.Descuento,
    aplicarDescuento: regalo.AplicarDescuento !== false,
    aplicarDescuentoFicha: regalo.AplicarDescuento !== false,
    personalizarOferta: false,
    precioOferta: 0,
    descuentoOferta: 0,
    esRegaloBienvenida: true,
    motivoRegalo: (regalo.Motivo ?? '').toString().trim() || MOTIVO_REGALO_PRIMER_PEDIDO,
    avisoStockRegalo: avisoStockRegalo(regalo)
  };
}

/** Una línea nueva de la plantilla para el regalo (el cliente nuevo no lo tiene en su plantilla). */
export function lineaRegaloPrimerPedido(regalo: RegaloPrimerPedido): any {
  return {
    producto: (regalo.Producto ?? '').toString().trim(),
    texto: (regalo.Texto ?? '').toString().trim(),
    iva: regalo.Iva,
    familia: regalo.Familia,
    grupo: regalo.Grupo,
    subGrupo: regalo.Subgrupo,
    estado: 0,
    esSobrePedido: false,
    stockActualizado: false,
    cantidadDisponible: regalo.Disponible ?? 0,
    cantidadVendida: 0,
    cantidadAbonada: 0,
    fechaUltimaVenta: '0001-01-01T00:00:00',
    ...camposRegaloPrimerPedido(regalo)
  };
}

export function textoRegaloAnadido(regalo: RegaloPrimerPedido): string {
  const motivo = (regalo.Motivo ?? '').toString().trim() || MOTIVO_REGALO_PRIMER_PEDIDO;
  return `${motivo}: se ha añadido 1 unidad de ${(regalo.Texto ?? regalo.Producto ?? '').toString().trim()} sin cargo. Si no la quiere, póngale cantidad 0.`;
}
