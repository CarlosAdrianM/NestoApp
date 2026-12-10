/**
 * Sugerencia 1557 (gemela de Nesto 42253ac4): buscar entre TODOS los pedidos (también los ya servidos) por número de cliente,
 * nombre o teléfono. `GET api/PedidosVenta/Buscar?empresa=1&texto=…` devuelve los 50 más recientes con la misma forma que la
 * lista (`ResumenPedidoVentaDTO`), sin filtrar por estado.
 *
 * El ALCANCE lo decide la API con el token, no la app (no hay parámetro de vendedor): un vendedor solo recibe los pedidos de
 * su cartera (él o su equipo, por cabecera o por grupo de productos) y los que creó él; Tiendas y los grupos de oficina,
 * cualquiera. En la app no hay ningún modo de ampliar ese alcance.
 */
export const MAXIMO_RESULTADOS_BUSQUEDA_PEDIDOS = 50;
export const MINIMO_LETRAS_BUSQUEDA_PEDIDOS = 3;

const limpio = (texto: any): string => (texto ?? '').toString().trim();

/** Solo cifras (con espacios, puntos, guiones, paréntesis o «+»): número de cliente o teléfono. Lo clasifica la API. */
export function esBusquedaNumerica(texto: string | null | undefined): boolean {
  const t = limpio(texto);
  return /\d/.test(t) && /^[\d\s.\-()+]+$/.test(t);
}

/** ¿Se puede mandar a la API? Cifras, o un trozo de nombre de 3 caracteres o más (lo mismo que exige la API; si no, da 400). */
export function sePuedeBuscarEnTodos(texto: string | null | undefined): boolean {
  const t = limpio(texto);
  return esBusquedaNumerica(t) || t.length >= MINIMO_LETRAS_BUSQUEDA_PEDIDOS;
}

/** «Resultado de buscar «lola»: 3 pedidos» / «…: 1 pedido». */
export function textoResultadoBusqueda(texto: string | null | undefined, numero: number): string {
  return `Resultado de buscar «${limpio(texto)}»: ${numero === 1 ? '1 pedido' : numero + ' pedidos'}`;
}

/** Sin resultados: no se sabe si no hay o si no son suyos, y así se dice. */
export function textoSinResultadosBusqueda(texto: string | null | undefined): string {
  return `No hay pedidos de «${limpio(texto)}» que usted pueda ver.`;
}

function estadoHttp(error: any): number | undefined {
  return error?.statusCode ?? error?.status;
}

/** 404/405: la API todavía no tiene la búsqueda. No es un error: se deja de ofrecer. */
export function esApiSinBusquedaDePedidos(error: any): boolean {
  const estado = estadoHttp(error);
  return estado === 404 || estado === 405;
}

/**
 * Una API anterior puede contestar por la ruta por convención con una lista que no es la búsqueda (más de 50 pedidos, o algo
 * que no es una lista): se trata como «sin búsqueda», igual que en Nesto.
 */
export function esRespuestaDeBusqueda(respuesta: any): boolean {
  return Array.isArray(respuesta) && respuesta.length <= MAXIMO_RESULTADOS_BUSQUEDA_PEDIDOS;
}

/** El mensaje de la API (400 de usted, 403…) o uno genérico. */
export function mensajeErrorBusquedaPedidos(error: any): string {
  const cuerpo = error?.originalError?.error ?? error?.error;
  const mensaje = typeof cuerpo === 'string' ? cuerpo
    : limpio(error?.apiError?.error?.message || cuerpo?.Message || cuerpo?.message || cuerpo?.ExceptionMessage);
  if (estadoHttp(error) === 0) {
    return 'No hay conexión con el servidor. Inténtelo otra vez en un rato.';
  }
  return mensaje || 'No se ha podido buscar. Inténtelo otra vez en un rato.';
}
