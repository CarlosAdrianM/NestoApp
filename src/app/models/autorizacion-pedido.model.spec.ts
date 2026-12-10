import {
  AutorizacionPedido, MENSAJE_MOTIVO_VACIO, MENSAJE_TEXTO_LARGO_AUTORIZACION, colorEstadoAutorizacion, esDelUsuario, esYaSolicitada, estaPendiente,
  falloTextoAutorizacion, lineasDesdeBorrador, mensajeErrorAutorizacion, resumenAutorizaciones, textoAutorizacionPedida, textoClienteAutorizacion,
  textoOfrecerAutorizacion, textoResolucion, textoSolicitante, puedeAnularSolicitud, puedeAutorizarSolicitud, solicitudesPendientes,
  textoQuienYCuando
} from './autorizacion-pedido.model';

describe('Autorizaciones de pedidos: modelo (#280, #290; Novedades 1258)', () => {
  const solicitud = (extra: Partial<AutorizacionPedido> = {}): AutorizacionPedido => ({
    Id: 12, Estado: 'Pendiente', Empresa: '1', Cliente: '15191 ', Contacto: '0', NombreCliente: 'Peluquería Prueba',
    Solicitante: 'NUEVAVISION\\Ana', NombreSolicitante: 'Ana López', FechaSolicitud: '2026-11-19T09:00:00', Importe: 123.45, NumeroLineas: 2,
    Motivos: ['La oferta 3+1 está caducada', ' '], Errores: [], ...extra
  });

  it('dice a quién se ha pedido', () => {
    expect(textoAutorizacionPedida(['Ana', 'Luis'])).toBe('Se ha pedido autorización a Ana y Luis. Le avisaremos cuando contesten.');
    expect(textoAutorizacionPedida(['Ana', ' Luis ', 'Eva'])).toBe('Se ha pedido autorización a Ana, Luis y Eva. Le avisaremos cuando contesten.');
    expect(textoAutorizacionPedida(['Ana'])).toBe('Se ha pedido autorización a Ana. Le avisaremos cuando contesten.');
    expect(textoAutorizacionPedida(null)).toBe('Se ha pedido autorización. Le avisaremos cuando contesten.');
  });

  it('el aviso de validación lleva la explicación de que puede pedir autorización', () => {
    const texto = textoOfrecerAutorizacion('La oferta está caducada. ');
    expect(texto.startsWith('La oferta está caducada.\n\nUsted no puede crearlo sin pasar la validación.')).toBeTrue();
    expect(textoOfrecerAutorizacion(null).startsWith('Usted no puede crearlo')).toBeTrue();
  });

  it('cliente, solicitante y si es suya', () => {
    expect(textoClienteAutorizacion(solicitud())).toBe('15191/0 · Peluquería Prueba');
    expect(textoClienteAutorizacion(solicitud({ NombreCliente: null, Contacto: null }))).toBe('15191');
    expect(textoSolicitante(solicitud())).toBe('Ana López');
    expect(textoSolicitante(solicitud({ NombreSolicitante: ' ' }))).toBe('Ana');
    expect(esDelUsuario(solicitud(), 'ana')).toBeTrue();
    expect(esDelUsuario(solicitud(), 'NUEVAVISION\\ANA')).toBeTrue();
    expect(esDelUsuario(solicitud(), 'Luis')).toBeFalse();
    expect(esDelUsuario(solicitud({ Solicitante: null }), '')).toBeFalse();
  });

  it('la resolución, como la dice Nesto', () => {
    expect(textoResolucion(solicitud())).toBe('');
    expect(estaPendiente(solicitud())).toBeTrue();
    expect(textoResolucion(solicitud({
      Estado: 'Denegada', UsuarioResolucion: 'NUEVAVISION\\Carlos', FechaResolucion: '2026-11-19T10:15:00', MotivoResolucion: 'no es cliente de la promoción.'
    }))).toBe('Denegada por Carlos el 19/11/2026 10:15: no es cliente de la promoción.');
    expect(textoResolucion(solicitud({ Estado: 'Autorizada', UsuarioResolucion: 'Carlos', FechaResolucion: '2026-11-19T10:15:00', PedidoCreado: 931500 })))
      .toBe('Autorizada por Carlos el 19/11/2026 10:15 (pedido 931500).');
    expect(textoResolucion(solicitud({ Estado: 'Anulada' }))).toBe('Anulada.');
  });

  it('colores y resumen', () => {
    expect(colorEstadoAutorizacion('Pendiente')).toBe('warning');
    expect(colorEstadoAutorizacion('Autorizada')).toBe('success');
    expect(colorEstadoAutorizacion('Denegada')).toBe('danger');
    expect(colorEstadoAutorizacion('Anulada')).toBe('medium');
    const lista = [solicitud(), solicitud({ Id: 13 }), solicitud({ Id: 14, Estado: 'Denegada' })];
    expect(resumenAutorizaciones(lista, false)).toBe('2 pendientes');
    expect(resumenAutorizaciones(lista, true)).toBe('2 pendientes y 1 resuelta');
    expect(resumenAutorizaciones([], false)).toBe('Ninguna pendiente');
    expect(resumenAutorizaciones([solicitud()], true)).toBe('1 pendiente y 0 resueltas');
  });

  it('las líneas del pedido, marcadas con los errores de su producto', () => {
    const pedido = { Lineas: [
      { Producto: '45929 ', texto: 'CREMA', Cantidad: 5, PrecioUnitario: 10, DescuentoLinea: 0.3 },
      { producto: '38093', texto: 'CERA', Cantidad: 1, PrecioUnitario: 4 },
      null
    ] };
    const lineas = lineasDesdeBorrador(pedido, [
      { Producto: '45929', Motivo: 'Descuento no autorizado' }, { Producto: ' 45929', Motivo: 'Oferta caducada' },
      { Producto: '45929', Motivo: 'Oferta caducada' }, { Producto: '', Motivo: 'general' }
    ]);
    expect(lineas.length).toBe(2);
    expect(lineas[0]).toEqual({ Producto: '45929', Descripcion: 'CREMA', Cantidad: 5, Precio: 10, Descuento: 0.3, MotivoError: 'Descuento no autorizado · Oferta caducada' });
    expect(lineas[1].MotivoError).toBeNull();
    expect(lineasDesdeBorrador(null, null)).toEqual([]);
  });

  it('el motivo de denegar es obligatorio y ningún texto pasa de 500', () => {
    expect(falloTextoAutorizacion('  ', true)).toBe(MENSAJE_MOTIVO_VACIO);
    expect(falloTextoAutorizacion('', false)).toBe('');
    expect(falloTextoAutorizacion('x'.repeat(501), false)).toBe(MENSAJE_TEXTO_LARGO_AUTORIZACION);
    expect(falloTextoAutorizacion('x'.repeat(500), true)).toBe('');
  });

  it('el 409 de «ya solicitada» se reconoce con el error del interceptor y con el de HttpClient', () => {
    const cuerpo = { Message: 'Ya pidió la autorización de este mismo pedido y sigue pendiente.', Codigo: 'YA_SOLICITADA', Id: 12 };
    expect(esYaSolicitada({ statusCode: 409, originalError: { status: 409, error: cuerpo } })).toBeTrue();
    expect(esYaSolicitada({ status: 409, error: cuerpo })).toBeTrue();
    expect(esYaSolicitada({ statusCode: 409, originalError: { error: { Message: 'Ya no está pendiente' } } })).toBeFalse();
    expect(esYaSolicitada({ statusCode: 400, originalError: { error: cuerpo } })).toBeFalse();
  });

  it('los errores: el mensaje de la API, o que aún no está disponible', () => {
    expect(mensajeErrorAutorizacion({ statusCode: 400, originalError: { error: { Message: 'Este pedido no necesita autorización: puede guardarlo.' } } }))
      .toBe('Este pedido no necesita autorización: puede guardarlo.');
    expect(mensajeErrorAutorizacion({ statusCode: 503, originalError: { error: { Message: 'falta la tabla' } } }))
      .toBe('Las autorizaciones de pedidos todavía no están disponibles en el servidor.');
    expect(mensajeErrorAutorizacion({ statusCode: 404, originalError: { error: { Message: 'No HTTP resource was found' } } }))
      .toBe('Las autorizaciones de pedidos todavía no están disponibles en el servidor.');
    expect(mensajeErrorAutorizacion({ statusCode: 404, originalError: { error: { Message: 'No existe esa solicitud de autorización.' } } }))
      .toBe('No existe esa solicitud de autorización.');
    expect(mensajeErrorAutorizacion({ statusCode: 400, apiError: { error: { message: 'Descuento no autorizado' } }, originalError: { error: {} } }))
      .toBe('Descuento no autorizado');
    expect(mensajeErrorAutorizacion({ statusCode: 0 })).toContain('No hay conexión');
    expect(mensajeErrorAutorizacion({})).toContain('No se ha podido completar');
  });

  it('#294: «Autorizar» y «Denegar» según PuedeAutorizar; sin el campo, el parámetro de usuario', () => {
    expect(puedeAutorizarSolicitud(solicitud({ PuedeAutorizar: true }), false)).toBeTrue();
    expect(puedeAutorizarSolicitud(solicitud({ PuedeAutorizar: false }), true)).toBeFalse();
    expect(puedeAutorizarSolicitud(solicitud(), true)).toBeTrue();
    expect(puedeAutorizarSolicitud(solicitud(), false)).toBeFalse();
    expect(puedeAutorizarSolicitud(solicitud({ Estado: 'Denegada', PuedeAutorizar: true }), true)).toBeFalse();
    expect(puedeAutorizarSolicitud(null, true)).toBeFalse();
  });

  it('#294: «Anular mi solicitud» según PuedeAnular; sin el campo, como antes', () => {
    expect(puedeAnularSolicitud(solicitud({ PuedeAnular: true }), true, false)).toBeTrue();
    expect(puedeAnularSolicitud(solicitud({ PuedeAnular: false }), false, true)).toBeFalse();
    expect(puedeAnularSolicitud(solicitud(), false, false)).toBeTrue();
    expect(puedeAnularSolicitud(solicitud(), true, false)).toBeFalse();
    expect(puedeAnularSolicitud(solicitud(), true, true)).toBeTrue();
    expect(puedeAnularSolicitud(solicitud({ Estado: 'Anulada', PuedeAnular: true }), false, true)).toBeFalse();
  });

  it('#306: las pendientes, de la que más lleva esperando a la más nueva', () => {
    const lista = [
      solicitud({ Id: 3, FechaSolicitud: '2026-11-30T10:00:00' }), solicitud({ Id: 2, Estado: 'Denegada' }),
      solicitud({ Id: 1, FechaSolicitud: '2026-11-28T10:00:00' })
    ];
    expect(solicitudesPendientes(lista).map(s => s.Id)).toEqual([1, 3]);
    expect(solicitudesPendientes(null)).toEqual([]);
  });

  it('#306: quién la pidió y desde cuándo', () => {
    expect(textoQuienYCuando(solicitud(), true)).toBe('Lo pidió usted el 19/11/2026 09:00');
    expect(textoQuienYCuando(solicitud(), false)).toBe('Lo pidió Ana López el 19/11/2026 09:00');
    expect(textoQuienYCuando(solicitud({ FechaSolicitud: null }), false)).toBe('Lo pidió Ana López');
  });
});

import {
  esErrorPosibleDuplicada, esPosibleDuplicada, motivoDenegarDuplicada, pedidoDeLaDuplicada, textoErrorPosibleDuplicada, textoPosibleDuplicada
} from './autorizacion-pedido.model';

describe('Autorizaciones de pedidos: posible duplicada (incidencia 1556)', () => {
  const texto = 'Parece la misma petición que la de las 12:51, que ya se autorizó y es el pedido 931878. Si la autoriza, saldrá el pedido dos veces.';
  const duplicada: any = { Id: 9, Estado: 'Pendiente', PosibleDuplicadaDe: { Id: 10, PedidoCreado: 931878 }, TextoPosibleDuplicada: texto };

  it('solo lo es una Pendiente con los campos de la API', () => {
    expect(esPosibleDuplicada(duplicada)).toBeTrue();
    expect(esPosibleDuplicada({ ...duplicada, Estado: 'Autorizada' })).toBeFalse();
    expect(esPosibleDuplicada({ Id: 9, Estado: 'Pendiente' } as any)).toBeFalse();
    expect(esPosibleDuplicada({ Id: 9, Estado: 'Pendiente', PosibleDuplicadaDe: null, TextoPosibleDuplicada: null } as any)).toBeFalse();
    expect(esPosibleDuplicada(null)).toBeFalse();
  });

  it('enseña el texto de la API y sabe qué pedido salió ya', () => {
    expect(textoPosibleDuplicada(duplicada)).toBe(texto);
    expect(textoPosibleDuplicada({ Id: 9, Estado: 'Pendiente' } as any)).toBe('');
    expect(pedidoDeLaDuplicada(duplicada)).toBe(931878);
    expect(pedidoDeLaDuplicada({ ...duplicada, PosibleDuplicadaDe: { Id: 10 } })).toBeNull();
  });

  it('el motivo que «Denegar» trae escrito', () => {
    expect(motivoDenegarDuplicada(duplicada)).toBe('Duplicada: es el pedido 931878');
    expect(motivoDenegarDuplicada({ ...duplicada, PosibleDuplicadaDe: null })).toBe('Duplicada');
    expect(motivoDenegarDuplicada({ Id: 9, Estado: 'Pendiente' } as any)).toBe('');
  });

  it('reconoce el 409 AUTORIZACION_POSIBLE_DUPLICADA, llegue por el interceptor o en bruto', () => {
    const procesado = { statusCode: 409, originalError: { error: { Message: texto, Codigo: 'AUTORIZACION_POSIBLE_DUPLICADA' } } };
    const bruto = { status: 409, error: { Message: texto, Codigo: 'AUTORIZACION_POSIBLE_DUPLICADA' } };
    expect(esErrorPosibleDuplicada(procesado)).toBeTrue();
    expect(esErrorPosibleDuplicada(bruto)).toBeTrue();
    expect(textoErrorPosibleDuplicada(bruto)).toBe(texto);
    expect(esErrorPosibleDuplicada({ status: 409, error: { Codigo: 'YA_SOLICITADA' } })).toBeFalse();
    expect(esErrorPosibleDuplicada({ status: 400, error: { Codigo: 'AUTORIZACION_POSIBLE_DUPLICADA' } })).toBeFalse();
  });
});
