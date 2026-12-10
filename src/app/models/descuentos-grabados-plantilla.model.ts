/**
 * NestoApp#302 (incidencia 1504 de Novedades, pedido 931500; como Nesto): al modificar un pedido con la plantilla, los
 * descuentos de campaña y el 100 % de las muestras no van en el descuento de LÍNEA sino en el de PRODUCTO de la línea.
 * `GET api/PedidosVenta/ParaPlantilla` manda los dos (`Descuento` y, desde el 27/11/26, `DescuentoProducto`).
 *
 * - Al cargar se guarda lo grabado en cada línea (precio, los dos descuentos y «aplicar descuento»).
 * - Se pinta y se calcula con el descuento real (línea y producto compuestos, como en el pedido).
 * - Al guardar, una línea que no se ha tocado viaja con sus descuentos grabados tal cual; si se ha tocado, va como
 *   cualquier línea de la plantilla.
 */

/** Lo que el pedido tiene grabado en una línea. */
export interface DescuentosGrabadosLinea {
  precio: number;
  descuentoLinea: number;
  descuentoProducto: number;
  aplicarDescuento: boolean;
}

/** Lo que la plantilla enseñaba de la línea justo después de cargar el pedido (para saber si se ha tocado). */
export interface LineaAlCargar {
  precio: number;
  descuento: number;
  aplicarDescuento: boolean;
}

const redondear = (valor: number): number => Math.round(valor * 1e6) / 1e6;
const numero = (valor: any): number => {
  const n = +valor;
  return isFinite(n) ? n : 0;
};

/** El descuento real de la línea: el de línea y el de producto compuestos, como los compone el pedido. */
export function descuentoRealGrabado(descuentoLinea: any, descuentoProducto: any): number {
  return redondear(1 - (1 - numero(descuentoLinea)) * (1 - numero(descuentoProducto)));
}

/**
 * Lee lo grabado de una línea de ParaPlantilla. Null si la API es anterior y no manda `DescuentoProducto`: entonces
 * todo sigue como antes (solo el descuento de línea).
 */
export function leerDescuentosGrabados(lineaDto: any): DescuentosGrabadosLinea | null {
  if (!lineaDto || lineaDto.DescuentoProducto === undefined || lineaDto.DescuentoProducto === null) {
    return null;
  }
  return {
    precio: numero(lineaDto.Precio),
    descuentoLinea: numero(lineaDto.Descuento),
    descuentoProducto: numero(lineaDto.DescuentoProducto),
    aplicarDescuento: !!lineaDto.AplicarDescuento
  };
}

/** El descuento que se enseña al cargar la línea: el real si se conoce lo grabado; si no, el de línea como hasta ahora. */
export function descuentoAMostrar(lineaDto: any): number {
  const grabado = leerDescuentosGrabados(lineaDto);
  return grabado ? descuentoRealGrabado(grabado.descuentoLinea, grabado.descuentoProducto) : lineaDto?.Descuento;
}

export function fotoDeLinea(linea: any): LineaAlCargar {
  return { precio: numero(linea?.precio), descuento: numero(linea?.descuento), aplicarDescuento: !!linea?.aplicarDescuento };
}

/** ¿La línea sigue con el precio, el descuento y el «aplicar descuento» que tenía al cargar el pedido? (La cantidad no cuenta.) */
export function lineaSinTocar(linea: any, alCargar: LineaAlCargar | null | undefined): boolean {
  if (!linea || !alCargar) {
    return false;
  }
  const ahora = fotoDeLinea(linea);
  return Math.abs(ahora.precio - alCargar.precio) < 0.00005
    && Math.abs(ahora.descuento - alCargar.descuento) < 0.00005
    && ahora.aplicarDescuento === alCargar.aplicarDescuento;
}

/**
 * Los campos de precio y descuentos con los que viaja la línea al guardar: los grabados si no se ha tocado; null si se
 * ha tocado o no se conoce lo grabado (va entonces como cualquier línea de la plantilla).
 */
export function camposGrabadosParaGuardar(linea: any, grabado: DescuentosGrabadosLinea | null | undefined,
    alCargar: LineaAlCargar | null | undefined): { PrecioUnitario: number; DescuentoLinea: number; DescuentoProducto: number; AplicarDescuento: boolean } | null {
  if (!grabado || !lineaSinTocar(linea, alCargar)) {
    return null;
  }
  return {
    PrecioUnitario: grabado.precio,
    DescuentoLinea: grabado.descuentoLinea,
    DescuentoProducto: grabado.descuentoProducto,
    AplicarDescuento: grabado.aplicarDescuento
  };
}
