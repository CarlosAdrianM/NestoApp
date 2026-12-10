import { textoAvisosEnlacePago, pedidoRelacionadoDelEnlace } from './pago-tpv.model';

describe('Avisos al generar un enlace de pago (NestoAPI#679)', () => {
  it('junta los textos de los avisos', () => {
    expect(textoAvisosEnlacePago({ Avisos: [
      { Codigo: 'PedidoContraReembolso', Texto: 'El pedido 928521 va contra reembolso.' },
      { Codigo: 'Otro', Texto: ' Otro aviso ' }
    ] } as any)).toBe('El pedido 928521 va contra reembolso.\n\nOtro aviso');
  });

  it('sin avisos (o con una API vieja), nada', () => {
    expect(textoAvisosEnlacePago({ Avisos: [] } as any)).toBe('');
    expect(textoAvisosEnlacePago({} as any)).toBe('');
    expect(textoAvisosEnlacePago(null)).toBe('');
  });
});

describe('pedidoRelacionadoDelEnlace (NestoAPI#849)', () => {
  it('devuelve el número del pedido, llegue como número o como texto', () => {
    expect(pedidoRelacionadoDelEnlace(932185)).toBe(932185);
    expect(pedidoRelacionadoDelEnlace('932185')).toBe(932185);
  });

  it('sin un número de pedido válido no manda nada', () => {
    expect(pedidoRelacionadoDelEnlace(undefined)).toBeUndefined();
    expect(pedidoRelacionadoDelEnlace(null)).toBeUndefined();
    expect(pedidoRelacionadoDelEnlace('')).toBeUndefined();
    expect(pedidoRelacionadoDelEnlace(0)).toBeUndefined();
    expect(pedidoRelacionadoDelEnlace('abc')).toBeUndefined();
  });
});
