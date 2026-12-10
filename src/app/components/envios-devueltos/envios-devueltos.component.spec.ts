import { of, throwError } from 'rxjs';
import { EnviosDevueltosComponent } from './envios-devueltos.component';

/** NestoApp#267: la lista de envíos devueltos del vendedor. */
describe('EnviosDevueltosComponent (#267)', () => {
  let componente: EnviosDevueltosComponent;
  let servicio: any;
  let nav: any;
  const envio = (cambios: any = {}) => ({ Numero: 1, Empresa: '1', Cliente: '15191', Contacto: '0', Estado: 4, Fecha: '2026-11-03', Nombre: 'X', Vendedor: 'JM', Decision: 'SinDecidir', ...cambios });

  beforeEach(() => {
    nav = { navigateForward: jasmine.createSpy('navigateForward') };
    servicio = { leerDevueltos: jasmine.createSpy('leerDevueltos').and.returnValue(of([envio(), envio({ Numero: 2, Vendedor: 'OTRO' }), envio({ Numero: 3, Decision: 'Abonar' })])) };
  });

  it('el vendedor ve los suyos (sin decidir primero) y puede ver todos', () => {
    componente = new EnviosDevueltosComponent(servicio, { vendedor: 'JM' } as any, nav, { logEvent: () => { } } as any);
    componente.ionViewWillEnter();

    expect(componente.soloMios).toBeTrue();
    expect(componente.visibles.map(e => e.Numero)).toEqual([1, 3]);
    componente.soloMios = false;
    expect(componente.visibles.map(e => e.Numero)).toEqual([1, 2, 3]);
  });

  it('sin vendedor (administración) se ven todos y no hay filtro', () => {
    componente = new EnviosDevueltosComponent(servicio, { vendedor: 'Sin Vendedor' } as any, nav, { logEvent: () => { } } as any);
    componente.ionViewWillEnter();
    expect(componente.tieneVendedor).toBeFalse();
    expect(componente.visibles.length).toBe(3);
  });

  it('al tocar uno se abre su pantalla de decisión', () => {
    componente = new EnviosDevueltosComponent(servicio, { vendedor: 'JM' } as any, nav, { logEvent: () => { } } as any);
    componente.abrir(envio({ Numero: 7 }));
    expect(nav.navigateForward).toHaveBeenCalledWith('envio-devuelto', { queryParams: { empresa: '1', envio: 7 } });
  });

  it('#290: los resueltos no salen si no se piden, y al abrir uno con pedido viaja el pedido', () => {
    servicio.leerDevueltos.and.returnValue(of([envio(), envio({ Numero: 4, Decision: 'Abonar', Resuelto: true, Pedido: 930001 })]));
    componente = new EnviosDevueltosComponent(servicio, { vendedor: 'JM' } as any, nav, { logEvent: () => { } } as any);
    componente.ionViewWillEnter();

    expect(componente.visibles.map(e => e.Numero)).toEqual([1]);
    expect(componente.numeroResueltos).toBe(1);
    componente.verResueltos = true;
    expect(componente.visibles.map(e => e.Numero)).toEqual([1, 4]);

    componente.abrir(componente.visibles[1]);
    expect(nav.navigateForward).toHaveBeenCalledWith('envio-devuelto', { queryParams: { empresa: '1', envio: 4, pedido: 930001 } });
  });

  it('#308: un incidentado sin devolución solicitada no cuenta como «sin decidir»', () => {
    componente = new EnviosDevueltosComponent(servicio, { vendedor: 'JM' } as any, nav, { logEvent: () => { } } as any);
    expect(componente.enReparto(envio({ Estado: 3 }) as any)).toBeTrue();
    expect(componente.enReparto(envio({ Estado: 3, Vuelve: true }) as any)).toBeFalse();
    expect(componente.enReparto(envio({ Estado: 3, HaVuelto: true }) as any)).toBeFalse();
    expect(componente.enReparto(envio({ Estado: 4 }) as any)).toBeFalse();
  });

  it('con una API anterior (404) lo dice', () => {
    servicio.leerDevueltos.and.returnValue(throwError(() => ({ status: 404 })));
    componente = new EnviosDevueltosComponent(servicio, { vendedor: 'JM' } as any, nav, { logEvent: () => { } } as any);
    componente.ionViewWillEnter();
    expect(componente.mensaje).toContain('todavía no están disponibles');
  });
});
