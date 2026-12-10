import { leerMotivoDescuento } from './motivo-descuento.model';

describe('motivo del descuento (#307)', () => {
  it('lee el texto y el origen en PascalCase', () => {
    expect(leerMotivoDescuento({ precio: 10, descuento: 0.2, MotivoDescuento: 'Descuento por Outlet', OrigenDescuento: 'Outlet' }))
      .toEqual({ texto: 'Descuento por Outlet', origen: 'Outlet', esOutlet: true });
    expect(leerMotivoDescuento({ MotivoDescuento: 'Descuento de la campaña Black Friday', OrigenDescuento: 'Campana' }).esOutlet).toBeFalse();
  });

  it('sin el campo (API anterior), a null o vacío: nada', () => {
    expect(leerMotivoDescuento({ precio: 10, descuento: 0.2 })).toBeNull();
    expect(leerMotivoDescuento({ MotivoDescuento: null, OrigenDescuento: null })).toBeNull();
    expect(leerMotivoDescuento({ MotivoDescuento: '  ' })).toBeNull();
    expect(leerMotivoDescuento(null)).toBeNull();
  });
});
