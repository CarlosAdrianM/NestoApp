/**
 * Sugerencia 1539 (Nesto 01/12/26): los clientes del vendedor con un cupón de evento sin gastar, para llamarlos
 * antes de que caduque. Calca los cheques regalo (NestoApp#226): mismas formas y mismos permisos, que decide la API
 * (`GET api/Cupones/Resumen` y `api/Cupones/Pendientes`). PascalCase, como lo serializa NestoAPI.
 */
export interface ResumenCuponesVendedor {
  Vendedor: string | null;
  Nombre: string;
  /** Usados + Pendientes + Caducados (los anulados, aparte). */
  Emitidos: number;
  Usados: number;
  EnPedido: number;
  Servidos: number;
  /** Incluye los que aún no valen. */
  Pendientes: number;
  AunNoValen: number;
  Caducados: number;
  Anulados: number;
  /** IVA incluido, de los pendientes. */
  ImportePendiente: number;
}

/** GET api/Cupones/Resumen: nunca 404 por no haber cupones (filas a 0). */
export interface ResumenCupones {
  Desde?: string | null;
  Origen?: string | null;
  Vendedores: ResumenCuponesVendedor[];
  Total: ResumenCuponesVendedor;
}

/** GET api/Cupones/Pendientes: el que caduca antes, primero. */
export interface CuponPendiente {
  Id: number;
  Codigo: string;
  Empresa: string;
  Cliente: string;
  Contacto: string;
  Nombre: string;
  PersonaContacto: string;
  Direccion: string;
  CodigoPostal: string;
  Poblacion: string;
  Provincia: string;
  /** Tal cual la ficha: puede llevar varios separados por «/». */
  Telefono: string;
  Vendedor: string;
  NombreVendedor: string;
  /** Pendiente o AunNoVale. */
  Estado: string;
  SePuedeUsar: boolean;
  AunNoVale: boolean;
  Importe: number;
  PedidoMinimo: number;
  Origen: string;
  EventoId: number | null;
  /** Título del evento. */
  Evento: string | null;
  FechaEvento: string | null;
  ValidoDesde: string | null;
  Caducidad: string | null;
  /** 0 = hoy es el último día. */
  DiasParaCaducar: number;
  Adelantado: boolean;
  FechaEmision: string | null;
  FechaUltimoContacto: string | null;
  DiasDesdeUltimoContacto: number | null;
  FechaUltimoIntento: string | null;
}

export const MENSAJE_CUPONES_NO_DISPONIBLES = 'Los cupones no están disponibles en este momento.';
export const MENSAJE_SIN_CUPONES_PENDIENTES = 'No hay ningún cupón pendiente de usar.';
/** Con estos días o menos para caducar, el cupón se destaca. */
export const DIAS_AVISO_CADUCIDAD_CUPON = 7;

const euros = (importe: number) => (+importe || 0).toFixed(2).replace('.', ',') + ' €';

function ddMM(fecha: string | null | undefined): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha || '');
  return partes ? `${partes[3]}/${partes[2]}` : '';
}

export function cuponAunNoVale(cupon: CuponPendiente | null | undefined): boolean {
  return !!cupon && (cupon.AunNoVale === true || cupon.Estado === 'AunNoVale');
}

/** «Vale hasta el 20/12 (quedan 10 días)»; el que aún no vale, «Vale desde el 15/12». */
export function textoVigenciaCupon(cupon: CuponPendiente | null | undefined): string {
  if (!cupon) {
    return '';
  }
  if (cuponAunNoVale(cupon)) {
    const desde = ddMM(cupon.ValidoDesde);
    return desde ? `Vale desde el ${desde}` : 'Aún no vale';
  }
  const hasta = ddMM(cupon.Caducidad);
  if (!hasta) {
    return '';
  }
  const dias = cupon.DiasParaCaducar;
  let quedan = '';
  if (dias !== null && dias !== undefined) {
    quedan = dias <= 0 ? ' (último día)' : dias === 1 ? ' (queda 1 día)' : ` (quedan ${dias} días)`;
  }
  return `Vale hasta el ${hasta}${quedan}`;
}

/** El cupón que ya vale y caduca en una semana o menos. */
export function cuponCaducaPronto(cupon: CuponPendiente | null | undefined): boolean {
  return !!cupon && !cuponAunNoVale(cupon) && cupon.DiasParaCaducar !== null && cupon.DiasParaCaducar !== undefined
    && cupon.DiasParaCaducar <= DIAS_AVISO_CADUCIDAD_CUPON;
}

/** «20,00 € · pedido mínimo 100,00 €» */
export function textoImporteCupon(cupon: CuponPendiente | null | undefined): string {
  if (!cupon) {
    return '';
  }
  const minimo = +cupon.PedidoMinimo > 0 ? ` · pedido mínimo ${euros(cupon.PedidoMinimo)}` : '';
  return `${euros(cupon.Importe)}${minimo}`;
}

export function textoImportePendienteCupones(importe: number): string {
  return euros(importe);
}
