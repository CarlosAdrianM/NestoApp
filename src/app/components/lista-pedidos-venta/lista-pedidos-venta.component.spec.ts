import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { File } from '@awesome-cordova-plugins/file/ngx';
import { FirebaseAnalytics } from '../../services/firebase-analytics.service';
import { Usuario } from 'src/app/models/Usuario';

import { ListaPedidosVentaComponent } from './lista-pedidos-venta.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { of } from 'rxjs';
import { PedidoVentaService } from '../pedido-venta/pedido-venta.service';
import { EnviosAgenciasService } from 'src/app/services/envios-agencias.service';
import { NavController } from '@ionic/angular';
import { throwError } from 'rxjs';
import { AutorizacionesPedidoService } from 'src/app/services/autorizaciones-pedido.service';

describe('ListaPedidosVentaComponent', () => {
  let component: ListaPedidosVentaComponent;
  let fixture: ComponentFixture<ListaPedidosVentaComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
    declarations: [ListaPedidosVentaComponent],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    imports: [IonicModule.forRoot(), RouterTestingModule],
    providers: [
        Usuario,
        { provide: File, useValue: { dataDirectory: '' } },
        { provide: FirebaseAnalytics, useValue: { logEvent: () => { } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
    ]
}).compileComponents();

    fixture = TestBed.createComponent(ListaPedidosVentaComponent);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/** NestoApp#240 (novedad 715) y #254 (NestoAPI#698): lo que se ve en cada pedido de la lista. */
describe('ListaPedidosVentaComponent: fecha sin determinar y retenidos (#240 / #254)', () => {
  let component: ListaPedidosVentaComponent;
  let fixture: ComponentFixture<ListaPedidosVentaComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ListaPedidosVentaComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), RouterTestingModule],
      providers: [
        Usuario,
        { provide: File, useValue: { dataDirectory: '' } },
        { provide: FirebaseAnalytics, useValue: { logEvent: () => { } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ListaPedidosVentaComponent);
    component = fixture.componentInstance;
  }));

  it('una nota de entrega sin fecha (31/12/2099) se enseña como «Sin fecha», no como 31/12/99', () => {
    const nota = { numero: 928307, fecha: '2099-12-31T00:00:00' };
    expect(component.textoFecha(nota.fecha)).toBe('Sin fecha');
    expect(component.sinFecha(nota)).toBeTrue();
  });

  it('las demás fechas llevan el año con cuatro cifras', () => {
    expect(component.textoFecha('2026-10-22T00:00:00')).toBe('22/10/2026');
    expect(component.sinFecha({ fecha: '2026-10-22T00:00:00' })).toBeFalse();
  });

  it('marca los pedidos que están retenidos', () => {
    const pedidos = TestBed.inject(PedidoVentaService) as any;
    pedidos.cargarRetenidos = () => of([{ Id: 1, Pedido: 929057, Liberado: null }, { Id: 2, Pedido: 1, Liberado: '2026-10-23' }]);

    component.cargarRetenidos();

    expect(component.estaRetenido({ numero: 929057 })).toBeTrue();
    expect(component.estaRetenido({ numero: 1 })).toBeFalse();
    expect(component.estaRetenido({ numero: 2 })).toBeFalse();
  });

  describe('pedidos retenidos por una falta (#279)', () => {
    const retencion = (extra: any = {}) => ({ Id: 1, Empresa: '1', Pedido: 905123, Plazo: '2026-11-13T12:30:00', Estado: 'Pendiente', PuedeDecidir: true, Productos: 'X', ...extra });

    it('al entrar cuenta los pendientes que puede decidir y el aviso abre el de plazo más cercano', () => {
      const pedidos = TestBed.inject(PedidoVentaService);
      spyOn(pedidos, 'leerRetenidosPorFalta').and.returnValue(of([
        retencion({ Pedido: 2, Plazo: '2026-11-13T13:00:00' }), retencion(), retencion({ Pedido: 3, PuedeDecidir: false })
      ] as any));
      const nav = TestBed.inject(NavController);
      spyOn(nav, 'navigateForward');

      component.ionViewWillEnter();
      expect(component.retenidosPorFalta.length).toBe(2);
      expect(component.textoRetenidosPorFalta).toContain('2 pedidos retenidos por una falta');

      component.abrirRetenidoPorFalta();
      expect(nav.navigateForward).toHaveBeenCalledWith('pedido-venta', { queryParams: { empresa: '1', numero: 905123 } });
    });

    it('si la API no tiene ninguno (o falla), no hay aviso', () => {
      spyOn(TestBed.inject(PedidoVentaService), 'leerRetenidosPorFalta').and.returnValue(of([]));
      component.cargarRetenidosPorFalta();
      expect(component.textoRetenidosPorFalta).toBe('');
    });
  });

  describe('envíos devueltos sin contestar (#273)', () => {
    const envio = (cambios: any = {}) => ({ Numero: 1, Empresa: '1', Cliente: '15191', Contacto: '0', Estado: 4, Fecha: '2026-11-03', Vendedor: 'JM', Decision: 'SinDecidir', ...cambios });

    it('al entrar cuenta los del vendedor que siguen sin decidir y lo dice', () => {
      (TestBed.inject(Usuario) as any).vendedor = 'JM';
      spyOn(TestBed.inject(EnviosAgenciasService), 'leerDevueltos').and.returnValue(of([envio(), envio({ Numero: 2, Decision: 'Reenviar' }), envio({ Numero: 3, Vendedor: 'OTRO' }), envio({ Numero: 4, Estado: 3, Vuelve: true })] as any));

      component.ionViewWillEnter();

      expect(component.devueltosSinContestar).toBe(2);
      expect(component.textoDevueltosSinContestar).toBe('Tiene 2 envíos devueltos sin contestar');
    });

    it('si la API falla (o es anterior) no se enseña nada', () => {
      component.devueltosSinContestar = 5;
      spyOn(TestBed.inject(EnviosAgenciasService), 'leerDevueltos').and.returnValue(throwError(() => ({ status: 404 })));

      component.cargarDevueltosSinContestar();

      expect(component.devueltosSinContestar).toBe(0);
      expect(component.textoDevueltosSinContestar).toBe('');
    });

    it('el aviso lleva a la lista de envíos devueltos', () => {
      const nav = TestBed.inject(NavController);
      spyOn(nav, 'navigateForward');

      component.abrirDevueltos();

      expect(nav.navigateForward).toHaveBeenCalledWith('envios-devueltos');
    });
  });

  describe('pedidos pendientes de autorización (#306, sugerencia 1523)', () => {
    const solicitud = (extra: any = {}) => ({
      Id: 12, Estado: 'Pendiente', Empresa: '1', Cliente: '15191', Contacto: '0', NombreCliente: 'LOLA', Solicitante: 'NUEVAVISION\\Ana',
      NombreSolicitante: 'Ana', FechaSolicitud: '2026-11-30T09:00:00', Importe: 100, NumeroLineas: 1, ...extra
    });

    it('al entrar pide las pendientes (suyas y las que puede autorizar) y las enseña aparte de los pedidos', () => {
      (TestBed.inject(Usuario) as any).nombre = 'Ana';
      const servicio = TestBed.inject(AutorizacionesPedidoService);
      spyOn(servicio, 'leer').and.returnValue(of([
        solicitud({ Id: 13, Solicitante: 'NUEVAVISION\\Luis', NombreSolicitante: 'Luis', FechaSolicitud: '2026-11-30T10:00:00' }),
        solicitud(), solicitud({ Id: 14, Estado: 'Anulada' })
      ] as any));

      component.cargarPendientesAutorizacion();

      expect(servicio.leer).toHaveBeenCalledWith(true, false);
      expect(component.pendientesAutorizacion.map(s => s.Id)).toEqual([12, 13]);
      expect(component.verPendientesAutorizacion).toBeTrue();
      expect(component.textoClienteSolicitud(component.pendientesAutorizacion[0])).toBe('15191/0 · LOLA');
      expect(component.textoQuienSolicitud(component.pendientesAutorizacion[0])).toBe('Lo pidió usted el 30/11/2026 09:00');
      expect(component.textoQuienSolicitud(component.pendientesAutorizacion[1])).toBe('Lo pidió Luis el 30/11/2026 10:00');
      // No son pedidos: no entran en los datos de la lista ni en su recuento
      expect(component.numeroDeDatos()).toBe(0);
    });

    it('si la consulta falla (o la API es anterior), no se enseña nada y la lista sigue', () => {
      component.pendientesAutorizacion = [solicitud()] as any;
      spyOn(TestBed.inject(AutorizacionesPedidoService), 'leer').and.returnValue(throwError(() => ({ status: 503 })));

      component.cargarPendientesAutorizacion();

      expect(component.pendientesAutorizacion).toEqual([]);
      expect(component.verPendientesAutorizacion).toBeFalse();
    });

    it('al tocarla se abre esa solicitud en «Autorizaciones de pedidos»', () => {
      const nav = TestBed.inject(NavController);
      spyOn(nav, 'navigateForward');

      component.abrirSolicitud(solicitud() as any);

      expect(nav.navigateForward).toHaveBeenCalledWith('autorizaciones-pedido', { queryParams: { id: 12 } });
    });
  });

  describe('nota de entrega (#298, sugerencia 1459)', () => {
    it('marca la nota con su tipo solo si la lista lo trae', () => {
      expect(component.textoNota({ numero: 1, notaEntrega: true })).toBe('Nota de entrega');
      expect(component.textoNota({ numero: 1, notaEntrega: true, tipoNotaEntrega: 'Recogida' })).toBe('Nota de recogida');
      expect(component.textoNota({ numero: 1 })).toBe('');
    });
  });
});

describe('ListaPedidosVentaComponent: quitar el pedido borrado (#305)', () => {
  it('quita de la lista el pedido que el detalle avisa que se ha borrado, y solo ese', () => {
    const lista: any = Object.create(ListaPedidosVentaComponent.prototype);
    lista.datos = [{ empresa: '1  ', numero: 100 }, { empresa: '1  ', numero: 200 }];
    lista.datosInicial = lista.datos;
    lista.datosFiltrados = [{ empresa: '1  ', numero: 200 }];

    lista.quitarPedidoBorrado({ empresa: '1', numero: 200 });

    expect(lista.datos.map((p: any) => p.numero)).toEqual([100]);
    expect(lista.datosInicial.map((p: any) => p.numero)).toEqual([100]);
    expect(lista.datosFiltrados).toEqual([]);
  });

  it('sin número o con la lista sin cargar no hace nada', () => {
    const lista: any = Object.create(ListaPedidosVentaComponent.prototype);
    expect(() => lista.quitarPedidoBorrado({ empresa: '1' })).not.toThrow();
    expect(() => lista.quitarPedidoBorrado({ empresa: '1', numero: 5 })).not.toThrow();
  });
});

describe('ListaPedidosVentaComponent: buscar también en los pedidos ya servidos (sugerencia 1557)', () => {
  let lista: any;
  let alertas: any[];

  beforeEach(() => {
    alertas = [];
    lista = Object.create(ListaPedidosVentaComponent.prototype);
    lista.resultadoBusqueda = null;
    lista.textoBuscado = '';
    lista.buscando = false;
    lista.busquedaNoDisponible = false;
    lista.datosFiltrados = [{ numero: 1 }];
    lista.retenidos = new Set<number>();
    lista.firebaseAnalytics = { logEvent: () => { } };
    lista.alertCtrl = { create: (o: any) => { alertas.push(o); return Promise.resolve({ present: () => Promise.resolve() }); } };
    lista.pedidoVentaService = { cargarRetenidos: () => of([]) };
    lista.servicio = { buscarEnTodos: jasmine.createSpy('buscarEnTodos').and.returnValue(of([{ numero: 900, tienePendientes: false }, { numero: 901, tienePendientes: true }])) };
  });

  it('se ofrece con cifras o con tres letras, y no con menos', () => {
    expect(lista.puedeBuscarEnTodos('15191')).toBeTrue();
    expect(lista.puedeBuscarEnTodos('lola')).toBeTrue();
    expect(lista.puedeBuscarEnTodos('lo')).toBeFalse();
    expect(lista.puedeBuscarEnTodos('')).toBeFalse();
    expect(lista.puedeBuscarEnTodos(undefined)).toBeFalse();
  });

  it('busca solo con el texto (el alcance lo pone la API con el token) y enseña el resultado en la misma lista', async () => {
    await lista.buscarEnTodos(' lola ');

    expect(lista.servicio.buscarEnTodos).toHaveBeenCalledOnceWith('lola');
    expect(lista.viendoBusqueda).toBeTrue();
    expect(lista.pedidosALaVista.map((p: any) => p.numero)).toEqual([900, 901]);
    expect(lista.textoResultadoBusqueda).toBe('Resultado de buscar «lola»: 2 pedidos');
    expect(lista.puedeBuscarEnTodos('LOLA')).toBeFalse(); // ya se está viendo
    expect(lista.buscando).toBeFalse();
  });

  it('con el resultado en pantalla, la casilla de Pendientes filtra sobre él', async () => {
    await lista.buscarEnTodos('lola');
    lista._estaFiltradoPendientes = true;
    expect(lista.pedidosALaVista.map((p: any) => p.numero)).toEqual([901]);
  });

  it('«Volver a mis pedidos» y borrar el filtro devuelven la lista de siempre', async () => {
    await lista.buscarEnTodos('lola');
    lista.volverAMisPedidos();
    expect(lista.viendoBusqueda).toBeFalse();
    expect(lista.pedidosALaVista).toEqual([{ numero: 1 }]);

    await lista.buscarEnTodos('lola');
    lista.filtrarBusqueda({ target: { value: '' } });
    expect(lista.viendoBusqueda).toBeFalse();
  });

  it('sin resultados lo dice sin dar a entender que no existen, y se queda en mis pedidos', async () => {
    lista.servicio.buscarEnTodos.and.returnValue(of([]));
    await lista.buscarEnTodos('lola');
    expect(alertas[0].message).toBe('No hay pedidos de «lola» que usted pueda ver.');
    expect(lista.viendoBusqueda).toBeFalse();
  });

  it('con una API anterior (404, o una lista de más de 50) deja de ofrecerse sin enseñar ningún error', async () => {
    lista.servicio.buscarEnTodos.and.returnValue(throwError(() => ({ statusCode: 404 })));
    await lista.buscarEnTodos('lola');
    expect(alertas.length).toBe(0);
    expect(lista.busquedaNoDisponible).toBeTrue();
    expect(lista.puedeBuscarEnTodos('lola')).toBeFalse();

    lista.busquedaNoDisponible = false;
    lista.servicio.buscarEnTodos.and.returnValue(of(new Array(51).fill({ numero: 1 })));
    await lista.buscarEnTodos('lola');
    expect(lista.busquedaNoDisponible).toBeTrue();
    expect(lista.viendoBusqueda).toBeFalse();
  });

  it('el 400 de la API se enseña con su mensaje', async () => {
    lista.servicio.buscarEnTodos.and.returnValue(throwError(() => ({ statusCode: 400, originalError: { error: { Message: 'Escriba al menos tres letras.' } } })));
    await lista.buscarEnTodos('lola');
    expect(alertas[0].header).toBe('No se ha podido buscar');
    expect(alertas[0].message).toBe('Escriba al menos tres letras.');
    expect(lista.viendoBusqueda).toBeFalse();
    expect(lista.buscando).toBeFalse();
  });

  it('un pedido borrado desde el detalle también se quita del resultado', async () => {
    await lista.buscarEnTodos('lola');
    lista.quitarPedidoBorrado({ empresa: '1', numero: 900 });
    expect(lista.pedidosALaVista.map((p: any) => p.numero)).toEqual([901]);
  });
});
