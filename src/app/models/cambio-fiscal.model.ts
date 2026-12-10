/**
 * NestoApp#300 (gemela de NestoAPI#876): alta de un cliente que cambia de forma fiscal (autónomo → sociedad, cambio de
 * titular…). Con el origen CAMBIO-FISCAL el alta lleva el número que tenía antes (`ClienteAnterior`, obligatorio) y los
 * bloques de su ficha que se copian a la nueva (`CopiarDelAnterior`: lista vacía = todos; null = ninguno). Después se
 * ofrece pasar sus pedidos pendientes: GET api/Clientes/CambioFiscal/Previa y POST …/PasarPedidos?ensayo=. Nunca se hereda
 * lo fiscal (NIF, nombre) ni el IBAN. PascalCase, como lo serializa NestoAPI.
 */
export const ORIGEN_CAMBIO_FISCAL = 'CAMBIO-FISCAL';

export function esOrigenCambioFiscal(origen: string | null | undefined): boolean {
  return (origen || '').toString().trim().toUpperCase() === ORIGEN_CAMBIO_FISCAL;
}

/** Una casilla del alta: un bloque de `BloquesCambioFiscal` de la API. */
export interface BloqueCopiaAlta {
  bloque: string;
  nombre: string;
  /** Qué copia, en una línea. */
  descripcion: string;
  marcado: boolean;
}

/** Los bloques de la API, con su nombre (el de `BloquesCambioFiscal.Nombre`) y qué copia cada uno. Todos marcados. */
export function bloquesCopiaAlta(): BloqueCopiaAlta[] {
  return [
    { bloque: 'Comercial', nombre: 'Estado y vendedores', descripcion: 'El estado del cliente, su vendedor y los vendedores por grupo de producto.', marcado: true },
    { bloque: 'Fiscalidad', nombre: 'Tipo de IVA', descripcion: 'Solo el tipo de IVA o el recargo de equivalencia. Ni el NIF ni el nombre.', marcado: true },
    { bloque: 'CondicionesPago', nombre: 'Forma y plazos de pago', descripcion: 'La forma y los plazos de pago que tenía. La cuenta bancaria no se copia nunca.', marcado: true },
    { bloque: 'Descuentos', nombre: 'Descuentos pactados', descripcion: 'Los descuentos que tenía pactados y siguen en vigor.', marcado: true },
    { bloque: 'Ofertas', nombre: 'Ofertas permitidas', descripcion: 'Las ofertas propias del cliente que siguen en vigor.', marcado: true },
    { bloque: 'Ficha', nombre: 'Comentarios, días de servir, ruta y facturación', descripcion: 'Comentarios (si la ficha nueva no tiene), días de servir, ruta y periodo de facturación.', marcado: true }
  ];
}

/** `CopiarDelAnterior`: todos marcados → [] (= todos); ninguno → null (no copiar); si no, los marcados. */
export function copiarDelAnterior(bloques: BloqueCopiaAlta[] | null | undefined): string[] | null {
  const lista = bloques || [];
  const marcados = lista.filter(b => b.marcado).map(b => b.bloque);
  if (marcados.length === 0) {
    return null;
  }
  return marcados.length === lista.length ? [] : marcados;
}

export function numeroClienteAnterior(valor: any): string {
  return (valor ?? '').toString().trim();
}

/** Por qué no se puede seguir con el alta (de usted), o null si vale. El resto (que exista, que no sea él mismo) lo dice la API. */
export function motivoFaltaClienteAnterior(origen: string | null | undefined, clienteAnterior: any): string | null {
  if (!esOrigenCambioFiscal(origen)) {
    return null;
  }
  return numeroClienteAnterior(clienteAnterior)
    ? null
    : 'Con el origen «Cambio de forma fiscal» indique el número de cliente que tenía antes.';
}

/**
 * Lo que se enseña tras el alta: con qué cliente queda enlazado, lo copiado de su ficha y los avisos de la API.
 * '' si el alta no era de cambio de forma fiscal.
 */
export function textoTrasAltaCambioFiscal(creado: any, pidioCopiar: boolean): string {
  const anterior = numeroClienteAnterior(creado?.ClienteAnterior ?? creado?.clienteAnterior);
  const copiado: string[] = ((creado?.CopiadoDelAnterior ?? creado?.copiadoDelAnterior ?? []) as any[])
    .map(c => (c ?? '').toString().trim()).filter(c => !!c);
  const avisos = [creado?.AvisoClienteAnterior ?? creado?.avisoClienteAnterior, creado?.AvisoCopiaClienteAnterior ?? creado?.avisoCopiaClienteAnterior]
    .map(a => (a ?? '').toString().trim()).filter(a => !!a);
  if (!anterior && copiado.length === 0 && avisos.length === 0) {
    return '';
  }
  const partes: string[] = [];
  if (anterior) {
    partes.push(`Queda enlazado con el cliente anterior ${anterior}.`);
  }
  if (copiado.length > 0) {
    partes.push('Se ha copiado de su ficha:\n' + copiado.map(c => `• ${c}`).join('\n'));
  } else if (pidioCopiar && avisos.length === 0) {
    partes.push('No había nada que copiar de su ficha: la nueva ya tiene lo mismo.');
  }
  avisos.forEach(a => partes.push(a));
  return partes.join('\n\n');
}

/** Un bloque de la previa o de la copia. */
export interface BloqueCambioFiscal {
  Bloque: string;
  Nombre: string;
  Anterior?: string[];
  Nuevo?: string[];
  Cambios?: string[];
  Avisos?: string[];
  HayCambios?: boolean;
}

/** Un pedido pendiente del cliente anterior (de la previa). */
export interface PedidoPendienteCambioFiscal {
  Empresa?: string;
  Pedido: number;
  Contacto?: string | null;
  Fecha?: string | null;
  /** Base imponible de lo pendiente. */
  Importe?: number;
  Total?: number;
  Lineas?: number;
  TienePicking?: boolean;
  Pickings?: number[];
  NotaEntrega?: boolean;
  /** Con picking llega true: se decide al pasarlo (solo si no cambia nada; el ensayo lo dice). */
  SePuedePasar: boolean;
  Motivo?: string | null;
}

/** GET api/Clientes/CambioFiscal/Previa. */
export interface PreviaCambioFiscal {
  Empresa?: string;
  ClienteAnterior?: string;
  NombreAnterior?: string | null;
  ClienteNuevo?: string;
  NombreNuevo?: string | null;
  Enlazados?: boolean;
  SeEnlazaAlCopiar?: boolean;
  MotivoNoSePuedeCopiar?: string | null;
  Bloques?: BloqueCambioFiscal[];
  PedidosPendientes?: PedidoPendienteCambioFiscal[] | null;
  Avisos?: string[];
  Mensaje?: string | null;
}

/** POST api/Clientes/CambioFiscal/PasarPedidos. */
export interface PasarPedidosCambioFiscalPeticion {
  Empresa: string;
  ClienteAnterior: string;
  ClienteNuevo: string;
  Pedidos: number[];
}

export interface PedidoPasadoCambioFiscal {
  Pedido: number;
  /** Se ha pasado (o, en el ensayo, se pasaría). */
  Pasado: boolean;
  TeniaPicking?: boolean;
  SinCambiosDeImportes?: boolean;
  /** NO_EXISTE, NO_ES_DEL_CLIENTE_ANTERIOR, CAMBIO_CLIENTE_CON_PICKING_CAMBIA, NO_SE_PUEDE, ERROR. */
  Codigo?: string | null;
  Mensaje?: string | null;
  Cambios?: string[];
  Avisos?: string[];
}

export interface PasarPedidosCambioFiscalRespuesta {
  Ensayo?: boolean;
  ClienteAnterior?: string;
  ClienteNuevo?: string;
  Pedidos: PedidoPasadoCambioFiscal[];
  Pasados?: number;
  Rechazados?: number;
}

/** Una fila de la pantalla «pasar los pedidos»: el pedido pendiente con lo que dice el ensayo. */
export interface FilaPedidoCambioFiscal {
  pedido: PedidoPendienteCambioFiscal;
  /** Se puede marcar para pasarlo. */
  sePuede: boolean;
  marcado: boolean;
  /** Por qué no se puede (sin casilla). */
  motivo: string;
  /** Lo que cambiaría al recalcularlo con el cliente nuevo. */
  cambios: string[];
  avisos: string[];
  /** Tras pasarlos de verdad: '' si aún no, o lo que ha contestado la API. */
  resultado: string;
  pasado: boolean;
}

const textos = (lista: any[] | null | undefined): string[] => (lista || []).map(t => (t ?? '').toString().trim()).filter(t => !!t);

/**
 * Cruza los pendientes de la previa con el ensayo. Sin casilla: los que la previa dice que no se pueden y los que el
 * ensayo rechaza (con picking que cambiaría al recalcular…), con su motivo. Con casilla, marcados solo los que no cambian
 * nada; los que cambiarían algo se pueden marcar, pero hay que decidirlo viendo los cambios.
 */
export function filasPedidosCambioFiscal(pendientes: PedidoPendienteCambioFiscal[] | null | undefined,
  ensayo: PasarPedidosCambioFiscalRespuesta | null | undefined): FilaPedidoCambioFiscal[] {
  const porPedido = new Map<number, PedidoPasadoCambioFiscal>();
  (ensayo?.Pedidos || []).forEach(p => porPedido.set(+p.Pedido, p));
  return (pendientes || []).filter(p => !!p).map(pedido => {
    const prueba = porPedido.get(+pedido.Pedido);
    const cambios = textos(prueba?.Cambios);
    const avisos = textos(prueba?.Avisos);
    let motivo = '';
    if (!pedido.SePuedePasar) {
      motivo = (pedido.Motivo || '').trim() || 'Este pedido no se puede pasar al cliente nuevo.';
    } else if (!prueba) {
      motivo = 'No se ha podido comprobar qué cambiaría en este pedido.';
    } else if (!prueba.Pasado) {
      motivo = (prueba.Mensaje || '').trim() || 'Este pedido no se puede pasar al cliente nuevo.';
    } else if (pedido.TienePicking && (pedido.Motivo || '').trim()) {
      avisos.unshift((pedido.Motivo || '').trim());
    }
    const sePuede = !motivo;
    return { pedido, sePuede, marcado: sePuede && cambios.length === 0, motivo, cambios, avisos, resultado: '', pasado: false };
  });
}

export function pedidosMarcados(filas: FilaPedidoCambioFiscal[] | null | undefined): number[] {
  return (filas || []).filter(f => f.sePuede && f.marcado && !f.pasado).map(f => +f.pedido.Pedido);
}

/** Apunta en cada fila lo que ha contestado la API al pasarlos de verdad. */
export function aplicarResultadoPasarPedidos(filas: FilaPedidoCambioFiscal[], respuesta: PasarPedidosCambioFiscalRespuesta | null | undefined): void {
  (respuesta?.Pedidos || []).forEach(p => {
    const fila = (filas || []).find(f => +f.pedido.Pedido === +p.Pedido);
    if (!fila) {
      return;
    }
    fila.pasado = p.Pasado === true;
    fila.marcado = false;
    fila.sePuede = !fila.pasado && fila.sePuede;
    fila.resultado = fila.pasado
      ? ['Pasado al cliente nuevo.', ...textos(p.Avisos)].join(' ')
      : (p.Mensaje || '').trim() || 'No se ha podido pasar.';
  });
}

/** «Se han pasado 2 pedidos al cliente 42178. 1 no se ha podido pasar.» */
export function textoResumenPasarPedidos(respuesta: PasarPedidosCambioFiscalRespuesta | null | undefined, clienteNuevo: string): string {
  const pedidos = respuesta?.Pedidos || [];
  const pasados = pedidos.filter(p => p.Pasado).length;
  const rechazados = pedidos.length - pasados;
  const partes: string[] = [];
  if (pasados > 0) {
    partes.push(pasados === 1 ? `Se ha pasado 1 pedido al cliente ${clienteNuevo}.` : `Se han pasado ${pasados} pedidos al cliente ${clienteNuevo}.`);
  }
  if (rechazados > 0) {
    partes.push(rechazados === 1 ? '1 no se ha podido pasar: mire el motivo en la lista.' : `${rechazados} no se han podido pasar: mire el motivo en la lista.`);
  }
  return partes.join(' ') || 'No se ha pasado ningún pedido.';
}
