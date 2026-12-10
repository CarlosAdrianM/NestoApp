import {
  aplicarResultadoPasarPedidos, bloquesCopiaAlta, copiarDelAnterior, esOrigenCambioFiscal, filasPedidosCambioFiscal, motivoFaltaClienteAnterior,
  pedidosMarcados, textoResumenPasarPedidos, textoTrasAltaCambioFiscal
} from './cambio-fiscal.model';

/** NestoApp#300 (gemela de NestoAPI#876): alta de un cliente por cambio de forma fiscal. */
describe('Cambio de forma fiscal (#300)', () => {
  it('reconoce el origen', () => {
    expect(esOrigenCambioFiscal('CAMBIO-FISCAL')).toBeTrue();
    expect(esOrigenCambioFiscal(' cambio-fiscal ')).toBeTrue();
    expect(esOrigenCambioFiscal('META-HARMONIA-0926')).toBeFalse();
    expect(esOrigenCambioFiscal(null)).toBeFalse();
  });

  it('con ese origen el cliente anterior es obligatorio; con otro no se pide', () => {
    expect(motivoFaltaClienteAnterior('CAMBIO-FISCAL', '')).toContain('indique el número de cliente que tenía antes');
    expect(motivoFaltaClienteAnterior('CAMBIO-FISCAL', '  ')).not.toBeNull();
    expect(motivoFaltaClienteAnterior('CAMBIO-FISCAL', ' 37283 ')).toBeNull();
    expect(motivoFaltaClienteAnterior('META-HARMONIA-0926', '')).toBeNull();
    expect(motivoFaltaClienteAnterior(null, '')).toBeNull();
  });

  it('una casilla por bloque de la API, todas marcadas y con su explicación', () => {
    const bloques = bloquesCopiaAlta();
    expect(bloques.map(b => b.bloque)).toEqual(['Comercial', 'Fiscalidad', 'CondicionesPago', 'Descuentos', 'Ofertas', 'Ficha']);
    expect(bloques.every(b => b.marcado && !!b.nombre && !!b.descripcion)).toBeTrue();
  });

  it('CopiarDelAnterior: todos → lista vacía; ninguno → null; algunos → esos', () => {
    const bloques = bloquesCopiaAlta();
    expect(copiarDelAnterior(bloques)).toEqual([]);
    bloques[1].marcado = false;
    bloques[3].marcado = false;
    expect(copiarDelAnterior(bloques)).toEqual(['Comercial', 'CondicionesPago', 'Ofertas', 'Ficha']);
    bloques.forEach(b => b.marcado = false);
    expect(copiarDelAnterior(bloques)).toBeNull();
  });

  it('tras el alta: con quién queda enlazado, lo copiado y los avisos de la API', () => {
    const texto = textoTrasAltaCambioFiscal({
      ClienteAnterior: '37283', CopiadoDelAnterior: ['Contacto 0: IVA G21 → E52', 'Contacto 0: vendedor NV → JM'],
      AvisoClienteAnterior: 'El cliente anterior tiene el mismo NIF.', AvisoCopiaClienteAnterior: 'La forma de pago necesita cuenta y el nuevo no tiene CCC.'
    }, true);
    expect(texto).toContain('Queda enlazado con el cliente anterior 37283.');
    expect(texto).toContain('• Contacto 0: IVA G21 → E52');
    expect(texto).toContain('El cliente anterior tiene el mismo NIF.');
    expect(texto).toContain('el nuevo no tiene CCC');
  });

  it('tras el alta: si no había nada que copiar lo dice; si no era un cambio fiscal, nada', () => {
    expect(textoTrasAltaCambioFiscal({ ClienteAnterior: '37283', CopiadoDelAnterior: [] }, true)).toContain('No había nada que copiar');
    expect(textoTrasAltaCambioFiscal({ ClienteAnterior: '37283' }, false)).toBe('Queda enlazado con el cliente anterior 37283.');
    expect(textoTrasAltaCambioFiscal({ Empresa: '1', 'Nº_Cliente': '42178' }, false)).toBe('');
    expect(textoTrasAltaCambioFiscal(null, true)).toBe('');
  });

  describe('pasar los pedidos pendientes', () => {
    const pendientes = () => [
      { Pedido: 931001, Total: 121, Lineas: 3, SePuedePasar: true },
      { Pedido: 931002, Total: 60, Lineas: 1, SePuedePasar: true, TienePicking: true, Motivo: 'Tiene picking: solo pasa si no cambia nada.' },
      { Pedido: 931003, Total: 30, Lineas: 1, SePuedePasar: false, Motivo: 'Tiene un envío de agencia en curso.' },
      { Pedido: 931004, Total: 80, Lineas: 2, SePuedePasar: true }
    ] as any[];
    const ensayo = () => ({
      Ensayo: true, Pedidos: [
        { Pedido: 931001, Pasado: true, SinCambiosDeImportes: true, Cambios: [], Avisos: [] },
        { Pedido: 931002, Pasado: false, Codigo: 'CAMBIO_CLIENTE_CON_PICKING_CAMBIA', Mensaje: 'El pedido 931002 tiene picking y al recalcularlo cambiaría el descuento.' },
        { Pedido: 931004, Pasado: true, Cambios: ['Línea 2: descuento 10 % → 0 %'], Avisos: [] }
      ]
    }) as any;

    it('sin casilla y con su motivo: los que la previa no deja y los que el ensayo rechaza', () => {
      const filas = filasPedidosCambioFiscal(pendientes(), ensayo());
      expect(filas.map(f => f.sePuede)).toEqual([true, false, false, true]);
      expect(filas[1].motivo).toContain('al recalcularlo cambiaría el descuento');
      expect(filas[2].motivo).toBe('Tiene un envío de agencia en curso.');
    });

    it('marcados solo los que no cambian nada; el que cambiaría enseña qué y se puede marcar', () => {
      const filas = filasPedidosCambioFiscal(pendientes(), ensayo());
      expect(filas.map(f => f.marcado)).toEqual([true, false, false, false]);
      expect(filas[3].cambios).toEqual(['Línea 2: descuento 10 % → 0 %']);
      expect(pedidosMarcados(filas)).toEqual([931001]);
      filas[3].marcado = true;
      expect(pedidosMarcados(filas)).toEqual([931001, 931004]);
    });

    it('si el ensayo falla (sin permiso…), ninguno lleva casilla', () => {
      const filas = filasPedidosCambioFiscal(pendientes(), null);
      expect(filas.some(f => f.sePuede)).toBeFalse();
      expect(pedidosMarcados(filas)).toEqual([]);
    });

    it('al pasarlos de verdad se apunta cómo ha ido cada uno y ya no se pueden volver a marcar los pasados', () => {
      const filas = filasPedidosCambioFiscal(pendientes(), ensayo());
      filas[3].marcado = true;
      const respuesta: any = { Ensayo: false, Pedidos: [{ Pedido: 931001, Pasado: true }, { Pedido: 931004, Pasado: false, Mensaje: 'El pedido 931004 no pasa la validación.' }] };

      aplicarResultadoPasarPedidos(filas, respuesta);

      expect(filas[0].pasado).toBeTrue();
      expect(filas[0].resultado).toContain('Pasado al cliente nuevo');
      expect(filas[3].pasado).toBeFalse();
      expect(filas[3].resultado).toBe('El pedido 931004 no pasa la validación.');
      expect(pedidosMarcados(filas)).toEqual([]);
      expect(textoResumenPasarPedidos(respuesta, '42178')).toBe('Se ha pasado 1 pedido al cliente 42178. 1 no se ha podido pasar: mire el motivo en la lista.');
    });
  });
});
