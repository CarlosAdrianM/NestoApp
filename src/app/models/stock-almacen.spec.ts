import { aplicarStockDelAlmacen, colorStock, disponibleEnAlmacen, explicacionStock, nivelStock, ponerDisponibleDelAlmacen } from './stock-almacen';

describe('stock del almacén elegido (#277)', () => {
  const stocks = [
    { almacen: 'ALG', stock: 10, cantidadDisponible: 10 },
    { almacen: 'REI ', stock: 0, cantidadDisponible: 0 }
  ];

  describe('disponibleEnAlmacen', () => {
    it('toma el del almacén elegido, no el del primero de la lista', () => {
      expect(disponibleEnAlmacen({ stocks }, 'REI')).toBe(0);
      expect(disponibleEnAlmacen({ stocks }, 'alg')).toBe(10);
    });

    it('null si el almacén elegido no viene en stocks (nunca el de otro almacén)', () => {
      expect(disponibleEnAlmacen({ stocks }, 'ALC')).toBeNull();
      expect(disponibleEnAlmacen({}, 'ALG')).toBeNull();
    });
  });

  describe('ponerDisponibleDelAlmacen', () => {
    it('cambia el disponible legado (el del primer almacén) por el del elegido', () => {
      const [linea] = ponerDisponibleDelAlmacen([{ producto: '1', cantidadDisponible: 10, stocks }], 'REI');
      expect(linea.cantidadDisponible).toBe(0);
    });

    it('si el elegido no viene, deja la línea sin dato en vez de con el de otro almacén', () => {
      const [linea] = ponerDisponibleDelAlmacen([{ producto: '1', cantidadDisponible: 10, stocks, stockActualizado: true }], 'ALC');
      expect(linea.cantidadDisponible).toBe(0);
      expect(linea.stockActualizado).toBeFalse();
    });
  });

  describe('colorStock', () => {
    const base = { cantidadDisponible: 0, StockDisponibleTodosLosAlmacenes: 10, cantidadPendienteRecibir: 0, stock: 0 };

    it('sin cantidad, default', () => {
      expect(colorStock({ ...base, cantidad: 0, cantidadOferta: 0 })).toBe('default');
    });

    it('con ALG 10 y REI 0, en REI la línea no queda en verde', () => {
      expect(colorStock({ ...base, cantidad: '5', cantidadOferta: '0' })).toBe('warning');
    });

    it('verde si hay disponible en el almacén elegido (contando la oferta)', () => {
      expect(colorStock({ ...base, cantidadDisponible: 6, cantidad: 5, cantidadOferta: 1 })).toBe('success');
      expect(colorStock({ ...base, cantidadDisponible: 5, StockDisponibleTodosLosAlmacenes: 5, cantidad: 5, cantidadOferta: 1 })).toBe('danger');
    });

    // Nesto 02/12/26: el azul y el oscuro (naranja en Nesto), en el orden de la regla común
    it('azul si llega con lo pendiente de recibir del proveedor', () => {
      expect(colorStock({ cantidadDisponible: 1, StockDisponibleTodosLosAlmacenes: 2, cantidadPendienteRecibir: 3, stock: 0, cantidad: 5 })).toBe('primary');
      expect(explicacionStock({ cantidadDisponible: 1, StockDisponibleTodosLosAlmacenes: 2, cantidadPendienteRecibir: 3, stock: 0, cantidad: 5 }))
        .toBe('No hay bastante disponible, pero con lo pendiente de recibir del proveedor llega.');
    });

    it('oscuro si hay stock físico, pero comprometido en otros pedidos', () => {
      const linea = { cantidadDisponible: 0, StockDisponibleTodosLosAlmacenes: 0, cantidadPendienteRecibir: 0, stock: 8, cantidad: 5 };
      expect(colorStock(linea)).toBe('dark');
      expect(explicacionStock(linea)).toBe('Hay stock físico, pero está comprometido en otros pedidos; con lo disponible no llega.');
    });

    it('si se cumplen los dos gana el azul, y la explicación menciona el comprometido', () => {
      const linea = { cantidadDisponible: 0, StockDisponibleTodosLosAlmacenes: 0, cantidadPendienteRecibir: 10, stock: 8, cantidad: 5 };
      expect(colorStock(linea)).toBe('primary');
      expect(explicacionStock(linea)).toContain('Además hay stock físico, pero está comprometido en otros pedidos.');
    });

    it('rojo si ni lo hay ni está pedido; sin los datos opcionales no se pinta ni azul ni oscuro', () => {
      expect(colorStock({ cantidadDisponible: 0, StockDisponibleTodosLosAlmacenes: 0, cantidadPendienteRecibir: 0, stock: 0, cantidad: 5 })).toBe('danger');
      expect(colorStock({ cantidadDisponible: 0, cantidad: 5 })).toBe('danger');
      expect(nivelStock({ cantidadDisponible: 0, cantidad: 5 })).toBe('noHay');
    });

    it('la explicación del verde y del de otros almacenes; sin cantidad, ninguna', () => {
      expect(explicacionStock({ ...base, cantidadDisponible: 6, cantidad: 5 })).toBe('Hay disponible en su almacén para esta cantidad.');
      expect(explicacionStock({ ...base, cantidad: 5 })).toBe('No hay bastante disponible en su almacén, pero sí contando los demás almacenes.');
      expect(explicacionStock({ ...base, cantidad: 0, cantidadOferta: 0 })).toBe('');
    });
  });

  it('aplicarStockDelAlmacen deja la línea con el stock de CargarStocks, actualizada y con su color', () => {
    const linea: any = { cantidad: 5, cantidadOferta: 0, cantidadDisponible: 10 };
    aplicarStockDelAlmacen(linea, { stock: 0, cantidadDisponible: 0, cantidadPendienteRecibir: 0, StockDisponibleTodosLosAlmacenes: 0 });
    expect(linea.stockActualizado).toBeTrue();
    expect(linea.cantidadDisponible).toBe(0);
    expect(linea.colorStock).toBe('danger');
  });
});
