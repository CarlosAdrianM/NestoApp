import { CuponPendiente, cuponAunNoVale, cuponCaducaPronto, textoImporteCupon, textoVigenciaCupon } from './cupones-vendedor.model';

describe('Cupones pendientes del vendedor (sugerencia 1539)', () => {
  const cupon = (cambios: Partial<CuponPendiente> = {}): CuponPendiente => ({
    Estado: 'Pendiente', AunNoVale: false, SePuedeUsar: true, Importe: 20, PedidoMinimo: 100,
    ValidoDesde: '2026-12-01T00:00:00', Caducidad: '2026-12-20T00:00:00', DiasParaCaducar: 10, ...cambios
  } as CuponPendiente);

  it('dice hasta cuándo vale y cuántos días quedan', () => {
    expect(textoVigenciaCupon(cupon())).toBe('Vale hasta el 20/12 (quedan 10 días)');
    expect(textoVigenciaCupon(cupon({ DiasParaCaducar: 1 }))).toBe('Vale hasta el 20/12 (queda 1 día)');
    expect(textoVigenciaCupon(cupon({ DiasParaCaducar: 0 }))).toBe('Vale hasta el 20/12 (último día)');
  });

  it('el que aún no vale dice desde cuándo, y no se destaca por caducar', () => {
    const aunNo = cupon({ Estado: 'AunNoVale', AunNoVale: true, ValidoDesde: '2026-12-15T00:00:00', DiasParaCaducar: 3 });
    expect(cuponAunNoVale(aunNo)).toBeTrue();
    expect(textoVigenciaCupon(aunNo)).toBe('Vale desde el 15/12');
    expect(cuponCaducaPronto(aunNo)).toBeFalse();
  });

  it('se destaca el que caduca en siete días o menos', () => {
    expect(cuponCaducaPronto(cupon({ DiasParaCaducar: 7 }))).toBeTrue();
    expect(cuponCaducaPronto(cupon({ DiasParaCaducar: 8 }))).toBeFalse();
  });

  it('importe y pedido mínimo; sin mínimo, solo el importe', () => {
    expect(textoImporteCupon(cupon())).toBe('20,00 € · pedido mínimo 100,00 €');
    expect(textoImporteCupon(cupon({ PedidoMinimo: 0 }))).toBe('20,00 €');
  });

  it('sin cupón o sin fechas no revienta', () => {
    expect(textoVigenciaCupon(null)).toBe('');
    expect(textoVigenciaCupon(cupon({ Caducidad: null }))).toBe('');
    expect(cuponCaducaPronto(null)).toBeFalse();
  });
});
