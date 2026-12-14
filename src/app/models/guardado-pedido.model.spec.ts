import {
  leerPedidoCambiado, leerPedidoEnPreparacion, mensajesAmpliacionEnPreparacion, pedidoNuevoDeLaAmpliacion,
  leerProductosRepetidos, leerPedidoSinLineas, seHaBorradoAlGuardar, mensajePedidoBorradoAlGuardar, preguntaPedidoSinLineas
} from './guardado-pedido.model';

const error409 = (code: string, message: string, details: any = {}) =>
  ({ statusCode: 409, isBusinessError: true, apiError: { error: { code, message, details } } });

describe('Versión del pedido y 409 PEDIDO_CAMBIADO (#285)', () => {
  it('devuelve el mensaje de la API tal cual', () => {
    const mensaje = 'El pedido 929555 lo ha modificado Aida a las 15:14 desde que usted lo abrió. Recárguelo y vuelva a hacer los cambios.';
    expect(leerPedidoCambiado(error409('PEDIDO_CAMBIADO', mensaje))).toBe(mensaje);
  });

  it('cualquier otro error no es un pedido cambiado', () => {
    expect(leerPedidoCambiado(error409('PEDIDO_EN_PREPARACION', 'x'))).toBeNull();
    expect(leerPedidoCambiado({ statusCode: 500 })).toBeNull();
    expect(leerPedidoCambiado(null)).toBeNull();
  });
});

describe('Ampliar un pedido en preparación (#287)', () => {
  it('lee el mensaje y solo ofrece «Pedir a Almacén» si viene en Opciones', () => {
    const conAlmacen = leerPedidoEnPreparacion(error409('PEDIDO_EN_PREPARACION', 'El pedido 931007 ya está en preparación.',
      { Pickings: [55], Opciones: ['PedidoNuevo', 'PedirAlmacen'], Productos: ['45929'] }));
    expect(conAlmacen?.mensaje).toBe('El pedido 931007 ya está en preparación.');
    expect(conAlmacen?.puedePedirAlmacen).toBeTrue();
    expect(conAlmacen?.pickings).toEqual([55]);

    const sinAlmacen = leerPedidoEnPreparacion(error409('PEDIDO_EN_PREPARACION', 'x', { Opciones: ['PedidoNuevo'] }));
    expect(sinAlmacen?.puedePedirAlmacen).toBeFalse();
  });

  it('otro error no es un pedido en preparación', () => {
    expect(leerPedidoEnPreparacion(error409('PEDIDO_CAMBIADO', 'x'))).toBeNull();
  });

  it('saca el pedido nuevo de la respuesta o de los datos del aviso', () => {
    expect(pedidoNuevoDeLaAmpliacion({ PedidoNuevo: 931050, Avisos: [] })).toBe(931050);
    expect(pedidoNuevoDeLaAmpliacion({ Avisos: [{ Tipo: 'AmpliacionEnPedidoNuevo', Datos: { PedidoNuevo: 931051, Pedido: 931007 } }] })).toBe(931051);
    expect(pedidoNuevoDeLaAmpliacion({ Avisos: [{ Tipo: 'AmpliacionPedidaAAlmacen', Datos: { Solicitud: 3 } }] })).toBeNull();
    expect(pedidoNuevoDeLaAmpliacion(null)).toBeNull();
  });

  it('enseña solo los avisos de la ampliación', () => {
    expect(mensajesAmpliacionEnPreparacion([
      { Tipo: 'AmpliacionPedidaAAlmacen', Mensaje: 'Se ha preguntado a Almacén.' },
      { Tipo: 'PrepagoConservado', Mensaje: 'no' }
    ])).toEqual(['Se ha preguntado a Almacén.']);
  });
});

describe('Productos repetidos al modificar (#311)', () => {
  const mensaje = 'El pedido 932100 ya tenía el producto 17404 (ROLLO): tenía 2 unidades y se añaden 1 unidad. ¿Lo añade igualmente en otra línea?';

  it('lee la pregunta de la API tal cual y si se puede confirmar', () => {
    const repetidos = leerProductosRepetidos(error409('PRODUCTOS_REPETIDOS', mensaje,
      { repetidos: [{ producto: '17404', nombre: 'ROLLO', cantidadQueYaTenia: 2, cantidadQueSeAnade: 1 }], puedeConfirmar: true }));
    expect(repetidos?.mensaje).toBe(mensaje);
    expect(repetidos?.puedeConfirmar).toBeTrue();
  });

  it('sin puedeConfirmar (o en mayúscula) lo entiende igual', () => {
    expect(leerProductosRepetidos(error409('PRODUCTOS_REPETIDOS', mensaje, { PuedeConfirmar: true }))?.puedeConfirmar).toBeTrue();
    expect(leerProductosRepetidos(error409('PRODUCTOS_REPETIDOS', mensaje, { puedeConfirmar: false }))?.puedeConfirmar).toBeFalse();
    expect(leerProductosRepetidos(error409('PRODUCTOS_REPETIDOS', mensaje))?.puedeConfirmar).toBeTrue();
  });

  it('otro error no es de repetidos', () => {
    expect(leerProductosRepetidos(error409('PEDIDO_CAMBIADO', 'x'))).toBeNull();
    expect(leerProductosRepetidos(null)).toBeNull();
  });
});

describe('Pedido que se queda sin líneas (#310)', () => {
  it('si se puede borrar, se pregunta', () => {
    const sinLineas = leerPedidoSinLineas(error409('PEDIDO_SIN_LINEAS', 'El pedido 932100 se quedaría sin ninguna línea y no se ha guardado.', { puedeBorrarse: true }));
    expect(sinLineas?.puedeBorrarse).toBeTrue();
    expect(preguntaPedidoSinLineas(932100)).toBe('El pedido 932100 se ha quedado sin líneas. ¿Quiere borrarlo?');
  });

  it('si no se puede borrar, el mensaje de la API tal cual', () => {
    const mensaje = 'El pedido 932100 se quedaría sin ninguna línea y no se ha guardado. Tampoco se puede borrar: tiene un prepago de 84,80 €.';
    const sinLineas = leerPedidoSinLineas(error409('PEDIDO_SIN_LINEAS', mensaje, { puedeBorrarse: false, motivo: 'tiene un prepago de 84,80 €.' }));
    expect(sinLineas?.puedeBorrarse).toBeFalse();
    expect(sinLineas?.mensaje).toBe(mensaje);
  });

  it('una API anterior (sin details) no ofrece borrar', () => {
    expect(leerPedidoSinLineas(error409('PEDIDO_SIN_LINEAS', 'x', undefined))?.puedeBorrarse).toBeFalse();
    expect(leerPedidoSinLineas(error409('PEDIDO_CAMBIADO', 'x'))).toBeNull();
  });

  it('la respuesta dice si el pedido se ha borrado y con qué texto', () => {
    const respuesta = { PedidoBorrado: true, Avisos: [{ Tipo: 'PedidoBorrado', Mensaje: 'El pedido 932100 se ha quedado sin líneas y se ha borrado.' }] };
    expect(seHaBorradoAlGuardar(respuesta)).toBeTrue();
    expect(mensajePedidoBorradoAlGuardar(respuesta, 932100)).toBe('El pedido 932100 se ha quedado sin líneas y se ha borrado.');
    expect(mensajePedidoBorradoAlGuardar({ PedidoBorrado: true }, 932100)).toBe('El pedido 932100 se ha quedado sin líneas y se ha borrado.');
    expect(seHaBorradoAlGuardar({})).toBeFalse();
    expect(seHaBorradoAlGuardar(null)).toBeFalse();
  });
});
