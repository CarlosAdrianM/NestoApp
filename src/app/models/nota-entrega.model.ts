/**
 * NestoApp#298 (sugerencia 1459): que se vea en todos los sitios cuándo un pedido es una nota de entrega.
 * La API lo dice en el pedido (`PedidoVentaDTO.notaEntrega` y `tipoNotaEntrega`: «Entrega» o «Recogida», NestoAPI#757).
 * Las listas lo enseñan solo si su endpoint lo trae (mismo nombre, en minúscula o PascalCase): aquí no se deduce nada.
 */
export const TEXTO_NOTA_ENTREGA = 'Nota de entrega';
export const TEXTO_NOTA_RECOGIDA = 'Nota de recogida';
export const TEXTO_NOTA_COBRO = 'Nota de cobro';

const limpio = (texto: any): string => (texto ?? '').toString().trim().toLowerCase();

/** Si lo que llega de la API (pedido entero o fila de una lista) dice que es una nota de entrega. */
export function esNotaEntrega(pedido: any): boolean {
  return !!pedido && (pedido.notaEntrega === true || pedido.NotaEntrega === true);
}

/** «Nota de entrega», «Nota de recogida» o «Nota de cobro» según el tipo que dé la API; '' si no es una nota. */
export function textoNotaEntrega(pedido: any): string {
  if (!esNotaEntrega(pedido)) {
    return '';
  }
  const tipo = limpio(pedido.tipoNotaEntrega ?? pedido.TipoNotaEntrega);
  if (tipo === 'recogida') {
    return TEXTO_NOTA_RECOGIDA;
  }
  if (tipo === 'cobro') {
    return TEXTO_NOTA_COBRO;
  }
  return TEXTO_NOTA_ENTREGA;
}
