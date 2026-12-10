import { autorDelCambio, fechaMasReciente, otroQueLoCambio, pickingsDelPedido, sePuedeAdoptarLaVersion, textoPedidoCambiado, versionDelError } from './version-pedido.model';

describe('versión del pedido: aviso antes de guardar (#296)', () => {
  const enPantalla = (extra: any = {}) => ({ Version: 'v1', HuellaContenido: 'h1', Pickings: [], UltimaModificacion: '2026-12-10T10:00:00', usuario: 'Carlos', ...extra });

  it('con la misma versión no hay aviso; tampoco si la API no la da', () => {
    expect(textoPedidoCambiado({ Version: 'v1' }, enPantalla())).toBeNull();
    expect(textoPedidoCambiado(null, enPantalla())).toBeNull();
    expect(textoPedidoCambiado({ Version: 'v2' }, enPantalla({ Version: null }))).toBeNull();
  });

  it('misma huella y un picking nuevo: lo ha sacado Almacén, no es una modificación', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', HuellaContenido: 'h1', Pickings: [70123], Usuario: 'NUEVAVISION\\Aida', Fecha: '2026-12-10T09:00:00' }, enPantalla());
    expect(texto).toBe('Almacén ha sacado el picking 70123 de este pedido. Recárguelo antes de guardar.');
  });

  it('misma huella y un picking menos: lo han quitado', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', HuellaContenido: 'h1', Pickings: [] }, enPantalla({ Pickings: [70123] }));
    expect(texto).toBe('Almacén ha quitado el picking 70123 de este pedido. Recárguelo antes de guardar.');
  });

  it('con Motivo se nombra a quien lo sacó', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', HuellaContenido: 'h1', Pickings: [5], Usuario: 'Laura', Motivo: 'PickingSacado' }, enPantalla());
    expect(texto).toBe('Laura ha sacado el picking 5 de este pedido. Recárguelo antes de guardar.');
  });

  it('otra huella y un cambio con nombre posterior a lo cargado: quién y a qué hora', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', HuellaContenido: 'h2', Usuario: 'NUEVAVISION\\Aida', Fecha: '2026-12-10T15:14:09' }, enPantalla());
    expect(texto).toBe('Aida ha modificado este pedido a las 15:14. Recárguelo antes de guardar.');
  });

  it('si el último cambio con nombre ya estaba en lo cargado, no se nombra a nadie', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', HuellaContenido: 'h2', Usuario: 'Aida', Fecha: '2026-12-10T10:00:00' }, enPantalla());
    expect(texto).toBe('Este pedido ha cambiado desde que usted lo abrió. Recárguelo antes de guardar.');
  });

  it('al propio usuario, «Usted mismo»', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', HuellaContenido: 'h2', Usuario: 'NUEVAVISION\\carlos', Fecha: '2026-12-10T11:30:00' }, enPantalla());
    expect(texto).toBe('Usted mismo ha modificado este pedido a las 11:30 desde otra ventana o con otra acción. Recárguelo antes de guardar.');
  });

  it('sin huella (API anterior) se trata como modificación', () => {
    const texto = textoPedidoCambiado({ Version: 'v2', Usuario: 'Aida', Fecha: '2026-12-10T15:14:00' }, enPantalla({ HuellaContenido: null, UltimaModificacion: null }));
    expect(texto).toBe('Aida ha modificado este pedido a las 15:14. Recárguelo antes de guardar.');
  });

  it('los pickings del pedido salen de sus líneas, sin ceros ni repetidos', () => {
    expect(pickingsDelPedido([{ picking: 0 }, { picking: 7 }, { picking: 3 }, { picking: 7 }, {}])).toEqual([3, 7]);
  });

  it('lee la versión de los details del 409', () => {
    const error = { apiError: { error: { code: 'PEDIDO_CAMBIADO', details: { Version: 'v2', Usuario: 'Aida', Pickings: [1], HuellaContenido: 'h1' } } } };
    expect(versionDelError(error)).toEqual({ Version: 'v2', Usuario: 'Aida', Fecha: null, Pickings: [1], HuellaContenido: 'h1' });
    expect(versionDelError({})).toBeNull();
  });
});

describe('versión del pedido: a quién se nombra y cuándo se adopta (Nesto 6bd62ed3, 04/12/26)', () => {
  const enPantalla = (extra: any = {}) => ({ Version: 'v1', HuellaContenido: 'h1', Pickings: [70001], UltimaModificacion: '2026-12-10T10:00:00', usuario: 'NUEVAVISION\\Carlos', ...extra });
  const cambio = (extra: any = {}) => ({ Version: 'v2', HuellaContenido: 'h2', Pickings: [70001], Usuario: 'NUEVAVISION\\Aida', Fecha: '2026-12-10T15:14:00', ...extra });

  it('solo se nombra a quien cambió el contenido DESPUÉS de lo que cargó la pantalla', () => {
    expect(autorDelCambio(cambio(), enPantalla())).toBe('Aida');
    expect(autorDelCambio(cambio({ Fecha: '2026-12-10T09:59:00' }), enPantalla())).toBeNull();
    expect(autorDelCambio(cambio({ Fecha: '2026-12-10T10:00:00.500' }), enPantalla())).toBeNull(); // dentro del margen de 1 s
    expect(autorDelCambio(cambio({ Usuario: null }), enPantalla())).toBeNull();
  });

  it('nunca al propio usuario, ni cuando lo que ha cambiado es el picking, ni si la versión es la misma', () => {
    expect(autorDelCambio(cambio({ Usuario: 'carlos' }), enPantalla())).toBeNull();
    expect(autorDelCambio(cambio({ HuellaContenido: 'h1' }), enPantalla())).toBeNull();
    expect(autorDelCambio(cambio({ Version: 'v1' }), enPantalla())).toBeNull();
  });

  it('el nombre del 409 no se usa si es el del propio usuario', () => {
    expect(otroQueLoCambio('NUEVAVISION\\Aida', 'Carlos')).toBe('Aida');
    expect(otroQueLoCambio('NUEVAVISION\\Carlos', 'carlos')).toBeNull();
    expect(otroQueLoCambio(null, 'Carlos')).toBeNull();
  });

  it('una versión nueva se adopta sin avisar solo con el mismo contenido y los mismos pickings', () => {
    expect(sePuedeAdoptarLaVersion(cambio({ HuellaContenido: 'h1' }), enPantalla())).toBeTrue();
    expect(sePuedeAdoptarLaVersion(cambio(), enPantalla())).toBeFalse(); // otro contenido
    expect(sePuedeAdoptarLaVersion(cambio({ HuellaContenido: 'h1', Pickings: [70001, 70002] }), enPantalla())).toBeFalse();
    expect(sePuedeAdoptarLaVersion(cambio({ HuellaContenido: 'h1', Pickings: [] }), enPantalla())).toBeFalse();
    expect(sePuedeAdoptarLaVersion(cambio({ HuellaContenido: null }), enPantalla())).toBeFalse(); // API anterior: no se sabe
    expect(sePuedeAdoptarLaVersion(cambio({ Version: 'v1', HuellaContenido: 'h1' }), enPantalla())).toBeFalse(); // nada que adoptar
  });

  it('la fecha más reciente, para poner al día UltimaModificacion', () => {
    expect(fechaMasReciente('2026-12-10T10:00:00', '2026-12-10T15:14:00')).toBe('2026-12-10T15:14:00');
    expect(fechaMasReciente('2026-12-10T10:00:00', null)).toBe('2026-12-10T10:00:00');
    expect(fechaMasReciente(null, '2026-12-10T15:14:00')).toBe('2026-12-10T15:14:00');
    expect(fechaMasReciente(null, null)).toBeNull();
  });
});
