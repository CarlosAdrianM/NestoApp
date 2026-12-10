import { esNotaEntrega, textoNotaEntrega } from './nota-entrega.model';

describe('Nota de entrega: marca en los pedidos (#298, sugerencia 1459)', () => {
  it('un pedido normal no lleva marca', () => {
    expect(esNotaEntrega({ notaEntrega: false })).toBeFalse();
    expect(esNotaEntrega({})).toBeFalse();
    expect(esNotaEntrega(null)).toBeFalse();
    expect(textoNotaEntrega({ notaEntrega: false, tipoNotaEntrega: 'Recogida' })).toBe('');
  });

  it('una nota sin tipo (o de entrega) es «Nota de entrega»', () => {
    expect(textoNotaEntrega({ notaEntrega: true })).toBe('Nota de entrega');
    expect(textoNotaEntrega({ notaEntrega: true, tipoNotaEntrega: 'Entrega' })).toBe('Nota de entrega');
  });

  it('dice si es de recogida o de cobro cuando la API da el tipo', () => {
    expect(textoNotaEntrega({ notaEntrega: true, tipoNotaEntrega: 'Recogida ' })).toBe('Nota de recogida');
    expect(textoNotaEntrega({ notaEntrega: true, tipoNotaEntrega: 'cobro' })).toBe('Nota de cobro');
  });

  it('vale también en PascalCase (listas que lo traigan así)', () => {
    expect(esNotaEntrega({ NotaEntrega: true })).toBeTrue();
    expect(textoNotaEntrega({ NotaEntrega: true, TipoNotaEntrega: 'Recogida' })).toBe('Nota de recogida');
  });
});
