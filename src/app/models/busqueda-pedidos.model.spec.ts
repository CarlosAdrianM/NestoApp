import {
  esApiSinBusquedaDePedidos, esBusquedaNumerica, esRespuestaDeBusqueda, mensajeErrorBusquedaPedidos, sePuedeBuscarEnTodos,
  textoResultadoBusqueda, textoSinResultadosBusqueda
} from './busqueda-pedidos.model';

describe('Buscar en todos mis pedidos: reglas (sugerencia 1557)', () => {
  it('cifras (cliente o teléfono) valen con cualquier longitud; un nombre, desde 3 caracteres', () => {
    expect(esBusquedaNumerica('15191')).toBeTrue();
    expect(esBusquedaNumerica('+34 600 11 22 33')).toBeTrue();
    expect(esBusquedaNumerica('lola 3')).toBeFalse();
    expect(sePuedeBuscarEnTodos('7')).toBeTrue();
    expect(sePuedeBuscarEnTodos('lo')).toBeFalse();
    expect(sePuedeBuscarEnTodos(' lol ')).toBeTrue();
    expect(sePuedeBuscarEnTodos('')).toBeFalse();
    expect(sePuedeBuscarEnTodos(null)).toBeFalse();
    expect(sePuedeBuscarEnTodos('--')).toBeFalse();
  });

  it('los textos del resultado', () => {
    expect(textoResultadoBusqueda(' lola ', 3)).toBe('Resultado de buscar «lola»: 3 pedidos');
    expect(textoResultadoBusqueda('lola', 1)).toBe('Resultado de buscar «lola»: 1 pedido');
    expect(textoSinResultadosBusqueda('lola')).toBe('No hay pedidos de «lola» que usted pueda ver.');
  });

  it('una API anterior (404/405, o una lista que no es la búsqueda) no es un error', () => {
    expect(esApiSinBusquedaDePedidos({ statusCode: 404 })).toBeTrue();
    expect(esApiSinBusquedaDePedidos({ status: 405 })).toBeTrue();
    expect(esApiSinBusquedaDePedidos({ status: 400 })).toBeFalse();
    expect(esRespuestaDeBusqueda([])).toBeTrue();
    expect(esRespuestaDeBusqueda(new Array(50).fill({}))).toBeTrue();
    expect(esRespuestaDeBusqueda(new Array(51).fill({}))).toBeFalse();
    expect(esRespuestaDeBusqueda(null)).toBeFalse();
  });

  it('el 400 se enseña con el mensaje de la API', () => {
    expect(mensajeErrorBusquedaPedidos({ status: 400, error: { Message: 'Escriba al menos tres letras del nombre.' } }))
      .toBe('Escriba al menos tres letras del nombre.');
    expect(mensajeErrorBusquedaPedidos({ statusCode: 500 })).toBe('No se ha podido buscar. Inténtelo otra vez en un rato.');
  });
});
