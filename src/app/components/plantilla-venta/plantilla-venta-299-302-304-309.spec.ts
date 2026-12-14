import { ComponentFixture, TestBed, fakeAsync, tick, waitForAsync } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AlertController, IonicModule, LoadingController, ToastController } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { Storage } from '@ionic/storage-angular';
import { of, throwError } from 'rxjs';
import { Usuario } from 'src/app/models/Usuario';
import { FirebaseAnalytics } from '../../services/firebase-analytics.service';
import { PlantillaVentaComponent } from './plantilla-venta.component';
import { MENSAJE_SIN_PEDIDO_QUE_ENVIAR, PlantillaVentaService } from './plantilla-venta.service';
import { BorradorPlantillaVentaService } from 'src/app/services/borrador-plantilla-venta.service';
import { PagoAPlazosService } from 'src/app/services/pago-a-plazos.service';
import { AutorizacionesPedidoService } from 'src/app/services/autorizaciones-pedido.service';
import { EventosService } from '../inscribir-evento/eventos.service';
import { CampanaSoloEnStockService } from 'src/app/services/campana-solo-en-stock.service';
import {
  camposGrabadosParaGuardar, descuentoAMostrar, descuentoRealGrabado, fotoDeLinea, leerDescuentosGrabados, lineaSinTocar
} from 'src/app/models/descuentos-grabados-plantilla.model';
import {
  avisoStockRegalo, hayRegaloPrimerPedido, lineaRegaloPrimerPedido, textoRegaloAnadido
} from 'src/app/models/regalo-primer-pedido.model';

/**
 * #299 (crearPedido con el pedido a null), #302 (descuentos de producto al modificar con la plantilla), #304 (la
 * plantilla nunca manda una línea de portes) y #309 (regalo de bienvenida del primer pedido, NestoAPI#912).
 */
describe('PlantillaVentaComponent: #299 #302 #304 #309', () => {
  let component: PlantillaVentaComponent;
  let fixture: ComponentFixture<PlantillaVentaComponent>;
  let servicio: any;
  let alertas: any[];
  let toasts: any[];
  let selector: any;

  const ultimaAlerta = () => alertas[alertas.length - 1];
  const pulsar = async (alerta: any, texto: string, datos?: any) => {
    const boton = alerta.buttons.find((b: any) => b.text === texto);
    if (boton?.handler) { await boton.handler(datos); }
  };
  const regalo = () => ({
    Producto: '39322', Texto: 'PLANNING NV', Cantidad: 1, Precio: 4, Descuento: 1, AplicarDescuento: true, Iva: 'G21',
    Familia: 'NV', Grupo: 'COS', Subgrupo: 'MMP', Motivo: 'Regalo de bienvenida por su primer pedido', Almacen: 'ALG', Disponible: 30
  });

  beforeEach(waitForAsync(() => {
    alertas = [];
    toasts = [];
    servicio = {
      opcionesModos: () => of(null),
      modoFacturacionSugerido: () => of(null),
      modoServicioSugerido: () => of({ Modo: 4, Nombre: 'X', Motivo: '' }),
      ofertasSugeridas: () => of([]),
      validarServirJunto: () => of({ PuedeDesmarcar: true, ProductosProblematicos: [], Mensaje: null }),
      calcularFechaEntrega: () => of(new Date().toISOString()),
      cargarGruposBonificables: () => of([]),
      cargarProductosBonificables: () => of({ Productos: [] }),
      calcularPortes: () => of({}),
      leerCliente: () => of({}),
      sePuedeServirPorGlovo: () => of({ servirPorGlovo: false }),
      crearPedido: jasmine.createSpy('crearPedido').and.returnValue(of({ numero: 929100 })),
      modificarPedido: jasmine.createSpy('modificarPedido').and.returnValue(of({})),
      unirPedidos: jasmine.createSpy('unirPedidos').and.returnValue(of({ numero: 929100 })),
      leerChequeRegalo: () => of(null),
      leerCupones: () => of([]),
      leerSustitucion: () => of(null),
      fechaEntregaAgencia: () => of(null),
      leerSuPedidoObligatorio: () => of(false),
      avisoCondicionesCampana: jasmine.createSpy('avisoCondicionesCampana').and.returnValue(of({ Avisar: false })),
      avisoCampanaSoloEnStock: jasmine.createSpy('avisoCampanaSoloEnStock').and.returnValue(of({ HayAviso: false })),
      regaloPrimerPedido: jasmine.createSpy('regaloPrimerPedido').and.returnValue(of(null))
    };

    TestBed.configureTestingModule({
      declarations: [PlantillaVentaComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), RouterTestingModule],
      providers: [
        { provide: PagoAPlazosService, useValue: { disponible: () => of(null), ofrecer: () => Promise.resolve(false) } },
        Usuario,
        { provide: PlantillaVentaService, useValue: servicio },
        { provide: AutorizacionesPedidoService, useValue: { pedir: () => of({}) } },
        { provide: EventosService, useValue: { leerEventosPorProducto: () => of([]) } },
        { provide: BorradorPlantillaVentaService, useValue: { generarId: () => 'nuevo-id' } },
        { provide: FirebaseAnalytics, useValue: { logEvent: () => { } } },
        { provide: Storage, useValue: {} },
        { provide: AlertController, useValue: { create: (o: any) => { alertas.push(o); return Promise.resolve({ present: () => Promise.resolve(), onDidDismiss: () => Promise.resolve({}) }); } } },
        { provide: LoadingController, useValue: { create: () => Promise.resolve({ present: () => Promise.resolve(), dismiss: () => Promise.resolve() }) } },
        { provide: ToastController, useValue: { create: (o: any) => { toasts.push(o); return Promise.resolve({ present: () => Promise.resolve() }); } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PlantillaVentaComponent);
    component = fixture.componentInstance;
    component.clienteSeleccionado = { empresa: '1', cliente: '15191', contacto: '0', cifNif: 'B1' };
    component['_direccionSeleccionada'] = { contacto: '0', iva: 'G21', servirJunto: false, periodoFacturacion: 'NRM', plazosPago: 'CONTADO', mantenerJunto: false };
    component['plazosPago'] = 'CONTADO';
    component['formaPago'] = 'TRN';
    component['modoServicioSeleccionado'] = 3;
    component['productosResumen'] = [{ producto: '38093', texto: 'CREMA', grupo: 'COS', cantidad: 2, precio: 100, descuento: 0, iva: 'G21', cantidadOferta: 0 }];
    spyOn<any>(component, 'detectarOfertasSinBeneficio').and.returnValue([]);
    spyOn<any>(component, 'esTarjetaPrepago').and.returnValue(false);
    spyOn<any>(component, 'ofrecerGuardarBorrador');
    spyOn<any>(component, 'preguntarBorrarBorrador');

    // El selector de la plantilla (hijo) simulado: una lista de líneas y lo justo para estas pruebas
    const lineas: any[] = [];
    selector = {
      lineas,
      obtenerDatosIniciales: () => lineas,
      cargarResumen: () => lineas.filter(l => +l.cantidad !== 0 || +l.cantidadOferta !== 0),
      anadirRegaloBienvenida: jasmine.createSpy('anadirRegaloBienvenida').and.callFake((r: any) => { lineas.push(lineaRegaloPrimerPedido(r)); return true; }),
      agregarProductoExterno: (l: any) => lineas.push({ ...l })
    };
    component._selectorPlantillaVenta = selector as any;
  }));

  // ---------------------------------------------------------------------------------------------------------------
  describe('#299: crearPedido con el pedido a null (TypeError «reading CreadoSinPasarValidacion»)', () => {
    const avisoStock = { HayAviso: true, Campana: 'BLACK-FRIDAY-26', Mensaje: 'Solo para lo que haya en stock.', Productos: [] };

    /** Como en la app: al crearse el pedido, la plantilla se vacía. */
    const reinicializarDeVerdad = () => spyOn<any>(component, 'reinicializar').and.callFake(() => {
      component.clienteSeleccionado = null;
      component['_direccionSeleccionada'] = null;
      component['productosResumen'] = null;
    });

    it('dos pulsaciones seguidas con una pregunta delante: un solo flujo, un solo pedido y ningún error', fakeAsync(() => {
      reinicializarDeVerdad();
      servicio.avisoCampanaSoloEnStock.and.returnValue(of(avisoStock));

      component.crearPedido();
      component.crearPedido(); // segunda pulsación mientras la primera sigue en marcha
      tick();

      expect(alertas.filter(a => a.header === 'Oferta solo para lo que hay en stock').length).toBe(1);
      expect(component.enviandoPedido).toBeTrue();
      expect(component.noSePuedeCrearPedido()).toBeTrue();

      pulsar(ultimaAlerta(), 'Sí');
      tick();

      expect(servicio.crearPedido).toHaveBeenCalledTimes(1);
      expect(servicio.crearPedido.calls.mostRecent().args[0]).toBeTruthy();
      expect(component.enviandoPedido).toBeFalse();
    }));

    it('#311: al modificar avisa de que sabe preguntar por repetidos y, con «Añadir igualmente», repite confirmando', fakeAsync(async () => {
      spyOn<any>(component, 'reinicializar');
      spyOn<any>(component, 'prepararPedido').and.callFake(() => ({ numero: 932100, Lineas: [{ Producto: 'A' }] }));
      component.pedidoEnEdicionNumero = 932100;
      const pregunta = 'El pedido 932100 ya tenía el producto A (NOMBRE): tenía 1 unidad y se añaden 2 unidades. ¿Lo añade igualmente en otra línea?';
      servicio.modificarPedido.and.returnValues(
        throwError(() => ({ statusCode: 409, apiError: { error: { code: 'PRODUCTOS_REPETIDOS', message: pregunta, timestamp: '', details: { puedeConfirmar: true } } } })),
        of({}));

      component['guardarPedidoModificado'](false);
      tick();
      const primero = servicio.modificarPedido.calls.argsFor(0)[0];
      expect(primero.AvisaRepetidos).toBeTrue();
      expect('ConfirmarRepetidos' in primero).toBeFalse();
      expect(ultimaAlerta().message).toBe(pregunta);
      await pulsar(ultimaAlerta(), 'Añadir igualmente');
      tick();

      expect(servicio.modificarPedido.calls.argsFor(1)[0].ConfirmarRepetidos).toBeTrue();
      expect(alertas.some(a => a.header === 'Modificado')).toBeTrue();
    }));

    it('#310: si se queda sin líneas pregunta si lo borra; con «Borrar» reenvía y dice que se ha borrado', fakeAsync(async () => {
      spyOn<any>(component, 'reinicializar');
      spyOn<any>(component, 'prepararPedido').and.callFake(() => ({ numero: 932100, Lineas: [] }));
      component.pedidoEnEdicionNumero = 932100;
      servicio.modificarPedido.and.returnValues(
        throwError(() => ({ statusCode: 409, apiError: { error: { code: 'PEDIDO_SIN_LINEAS', message: 'El pedido 932100 se quedaría sin ninguna línea y no se ha guardado.', timestamp: '', details: { puedeBorrarse: true } } } })),
        of({ PedidoBorrado: true, Avisos: [{ Tipo: 'PedidoBorrado', Mensaje: 'El pedido 932100 se ha quedado sin líneas y se ha borrado.' }] }));

      component['guardarPedidoModificado'](false);
      tick();
      expect(ultimaAlerta().message).toBe('El pedido 932100 se ha quedado sin líneas. ¿Quiere borrarlo?');
      await pulsar(ultimaAlerta(), 'Borrar');
      tick();

      expect(servicio.modificarPedido.calls.argsFor(1)[0].SiQuedaSinLineas).toBe('Borrar');
      expect(ultimaAlerta().header).toBe('Pedido borrado');
      expect(ultimaAlerta().message).toBe('El pedido 932100 se ha quedado sin líneas y se ha borrado.');
      expect(component['reinicializar']).toHaveBeenCalled();
    }));

    it('#310: si no se puede borrar, solo el mensaje de la API', fakeAsync(() => {
      spyOn<any>(component, 'prepararPedido').and.callFake(() => ({ numero: 932100, Lineas: [] }));
      component.pedidoEnEdicionNumero = 932100;
      const mensaje = 'El pedido 932100 se quedaría sin ninguna línea y no se ha guardado. Tampoco se puede borrar: tiene un prepago.';
      servicio.modificarPedido.and.returnValue(
        throwError(() => ({ statusCode: 409, apiError: { error: { code: 'PEDIDO_SIN_LINEAS', message: mensaje, timestamp: '', details: { puedeBorrarse: false } } } })));

      component['guardarPedidoModificado'](false);
      tick();
      expect(ultimaAlerta().message).toBe(mensaje);
      expect(servicio.modificarPedido).toHaveBeenCalledTimes(1);
    }));

    it('si la plantilla ya está vacía (pedido ya enviado), no se llama a la API y se dice de usted', fakeAsync(() => {
      spyOn<any>(component, 'reinicializar');
      component.clienteSeleccionado = null;

      component['ejecutarCreacion']();
      tick();
      component['crearPedidoForzado']();
      tick();
      component['guardarPedidoModificado'](false);
      tick();
      component['prepararYEjecutarAmpliacion']();
      tick();

      expect(servicio.crearPedido).not.toHaveBeenCalled();
      expect(servicio.modificarPedido).not.toHaveBeenCalled();
      expect(servicio.unirPedidos).not.toHaveBeenCalled();
      expect(alertas.length).toBe(4);
      expect(alertas.every(a => a.header === 'Sin pedido que enviar' && a.message === MENSAJE_SIN_PEDIDO_QUE_ENVIAR)).toBeTrue();
    }));

    it('«Crear sin validar» después de que el pedido ya se haya enviado no revienta', fakeAsync(() => {
      reinicializarDeVerdad();
      TestBed.inject(Usuario).permitirCrearPedidoConErroresValidacion = true;
      servicio.crearPedido.and.returnValue(throwError(() => ({
        isBusinessError: true, statusCode: 400, apiError: { error: { code: 'PEDIDO_VALIDACION_FALLO', message: 'Oferta caducada.' } }
      })));

      component.crearPedido();
      tick();
      const errorValidacion = ultimaAlerta();
      expect(errorValidacion.header).toBe('Error de Validación');

      (component as any).reinicializar(); // la plantilla se vacía por otro camino
      pulsar(errorValidacion, 'Crear sin validar');
      tick();

      expect(servicio.crearPedido).toHaveBeenCalledTimes(1);
      expect(ultimaAlerta().header).toBe('Sin pedido que enviar');
    }));

    it('el botón vuelve a estar disponible si el flujo se abandona (falta la dirección)', fakeAsync(() => {
      component['_direccionSeleccionada'] = null;

      component.crearPedido();
      tick();

      expect(component.enviandoPedido).toBeFalse();
      expect(servicio.crearPedido).not.toHaveBeenCalled();
    }));
  });

  // ---------------------------------------------------------------------------------------------------------------
  describe('#302: descuentos de producto al modificar un pedido con la plantilla', () => {
    const dto = () => ({
      NumeroPedido: 931500, Empresa: '1', Cliente: '15191', Contacto: '0', Almacen: 'ALG', ModoServicio: 3,
      Lineas: [
        // campaña: 0 de línea y 30 % de producto
        { Producto: 'CAMP', Texto: 'CREMA BF', Cantidad: 2, CantidadOferta: 0, Precio: 100, Descuento: 0, DescuentoProducto: 0.30, AplicarDescuento: true, IdLineaPago: 11, IdLineaOferta: null },
        // muestra al 100 %
        { Producto: 'MUES', Texto: 'MUESTRA', Cantidad: 1, CantidadOferta: 0, Precio: 5, Descuento: 0, DescuentoProducto: 1, AplicarDescuento: true, IdLineaPago: 12, IdLineaOferta: null },
        // «aplicar descuento» a falso y 10 % de línea
        { Producto: 'LIN', Texto: 'TIJERA', Cantidad: 1, CantidadOferta: 0, Precio: 50, Descuento: 0.10, DescuentoProducto: 0, AplicarDescuento: false, IdLineaPago: 13, IdLineaOferta: null },
        // oferta 2+1
        { Producto: 'OFE', Texto: 'ESMALTE', Cantidad: 2, CantidadOferta: 1, Precio: 10, Descuento: 0, DescuentoProducto: 0.20, AplicarDescuento: true, IdLineaPago: 14, IdLineaOferta: 15 }
      ],
      Regalos: []
    });

    /** Carga el pedido como lo hace cargarPedidoParaEdicion + la restauración del borrador sobre la plantilla del cliente. */
    const cargar = (pedido: any = dto()) => {
      servicio.cargarPedidoParaPlantilla = () => of(pedido);
      spyOn<any>(component, 'aplicarBorradorParaRestaurar').and.callFake((borrador: any) => {
        component['borradorEnRestauracion'] = borrador;
        component['borradorRestauradoEnProductos'] = false;
      });
      spyOn<any>(component, 'aplicarConfiguracionBorrador');
      spyOn<any>(component, 'mostrarAlertaProductosAgregados');
      component['cargarPedidoParaEdicion']('1', pedido.NumeroPedido);
      tick();
      component.onProductosCargados();
      (component as any).sugerenciasProductos.cancelar(); // el temporizador de «Puede ofrecer» no es de esta prueba
      tick();
      component['productosResumen'] = selector.cargarResumen();
    };
    const lineasEnviadas = () => (component as any).prepararPedido().Lineas;

    it('pinta el descuento real de cada línea (línea y producto compuestos)', fakeAsync(() => {
      cargar();

      const porProducto = (p: string) => selector.lineas.find((l: any) => l.producto === p);
      expect(porProducto('CAMP').descuento).toBeCloseTo(0.30, 6);
      expect(porProducto('MUES').descuento).toBe(1);
      expect(porProducto('LIN').descuento).toBeCloseTo(0.10, 6);
      expect(porProducto('OFE').descuento).toBeCloseTo(0.20, 6);
      // y de ahí sale la base: 2 × 100 × 0,70 (antes 200)
      expect(porProducto('CAMP').cantidad * porProducto('CAMP').precio * (1 - porProducto('CAMP').descuento)).toBeCloseTo(140, 2);
    }));

    it('una línea sin tocar viaja con sus descuentos grabados tal cual', fakeAsync(() => {
      cargar();

      const lineas = lineasEnviadas();
      const camp = lineas.find((l: any) => l.producto === 'CAMP');
      expect(camp.DescuentoLinea).toBe(0);
      expect(camp.DescuentoProducto).toBe(0.30);
      expect(camp.AplicarDescuento).toBeTrue();
      expect(camp.PrecioUnitario).toBe(100);
      expect(camp.id).toBe(11);

      const muestra = lineas.find((l: any) => l.producto === 'MUES');
      expect(muestra.DescuentoLinea).toBe(0);
      expect(muestra.DescuentoProducto).toBe(1);

      const lin = lineas.find((l: any) => l.producto === 'LIN');
      expect(lin.DescuentoLinea).toBe(0.10);
      expect(lin.DescuentoProducto).toBe(0);
      expect(lin.AplicarDescuento).toBeFalse();
    }));

    it('cambiar solo la cantidad no es tocar la línea', fakeAsync(() => {
      cargar();
      selector.lineas.find((l: any) => l.producto === 'CAMP').cantidad = 5;
      component['productosResumen'] = selector.cargarResumen();

      const camp = lineasEnviadas().find((l: any) => l.producto === 'CAMP');
      expect(camp.Cantidad).toBe(5);
      expect(camp.DescuentoLinea).toBe(0);
      expect(camp.DescuentoProducto).toBe(0.30);
    }));

    it('una línea tocada (precio o descuento) va como cualquier línea de la plantilla', fakeAsync(() => {
      cargar();
      selector.lineas.find((l: any) => l.producto === 'CAMP').descuento = 0.15;
      selector.lineas.find((l: any) => l.producto === 'LIN').precio = 45;
      component['productosResumen'] = selector.cargarResumen();

      const lineas = lineasEnviadas();
      const camp = lineas.find((l: any) => l.producto === 'CAMP');
      expect(camp.DescuentoLinea).toBe(0.15);
      expect('DescuentoProducto' in camp).toBeFalse();
      const lin = lineas.find((l: any) => l.producto === 'LIN');
      expect(lin.PrecioUnitario).toBe(45);
      expect('DescuentoProducto' in lin).toBeFalse();
    }));

    it('con oferta: la línea de pago lleva lo grabado y la regalada sigue a precio 0 con su Nº de orden', fakeAsync(() => {
      cargar();

      const deOferta = lineasEnviadas().filter((l: any) => l.producto === 'OFE');
      expect(deOferta.length).toBe(2);
      expect(deOferta[0].id).toBe(14);
      expect(deOferta[0].DescuentoProducto).toBe(0.20);
      expect(deOferta[0].DescuentoLinea).toBe(0);
      expect(deOferta[1].id).toBe(15);
      expect(deOferta[1].PrecioUnitario).toBe(0);
      expect(deOferta[1].Cantidad).toBe(1);
    }));

    it('una línea nueva añadida al modificar va como siempre', fakeAsync(() => {
      cargar();
      selector.lineas.push({ producto: 'NUEVA', texto: 'NUEVA', cantidad: 1, cantidadOferta: 0, precio: 20, descuento: 0.05, aplicarDescuento: true, iva: 'G21' });
      component['productosResumen'] = selector.cargarResumen();

      const nueva = lineasEnviadas().find((l: any) => l.producto === 'NUEVA');
      expect(nueva.id).toBe(0);
      expect(nueva.DescuentoLinea).toBe(0.05);
      expect('DescuentoProducto' in nueva).toBeFalse();
    }));

    it('con una API anterior (sin DescuentoProducto) todo sigue como antes', fakeAsync(() => {
      const pedido = dto();
      pedido.Lineas.forEach((l: any) => delete l.DescuentoProducto);
      cargar(pedido);

      expect(selector.lineas.find((l: any) => l.producto === 'CAMP').descuento).toBe(0);
      const camp = lineasEnviadas().find((l: any) => l.producto === 'CAMP');
      expect(camp.DescuentoLinea).toBe(0);
      expect('DescuentoProducto' in camp).toBeFalse();
    }));

    it('el pedido NUEVO no cambia: no manda DescuentoProducto', () => {
      const lineas = lineasEnviadas();
      expect(lineas.length).toBe(1);
      expect('DescuentoProducto' in lineas[0]).toBeFalse();
      expect(lineas[0].DescuentoLinea).toBe(0);
    });
  });

  describe('#302: reglas puras', () => {
    it('compone línea y producto como el pedido', () => {
      expect(descuentoRealGrabado(0, 0.30)).toBe(0.3);
      expect(descuentoRealGrabado(0.10, 0.30)).toBe(0.37);
      expect(descuentoRealGrabado(0, 1)).toBe(1);
      expect(descuentoRealGrabado(0.10, 0)).toBe(0.1);
      expect(descuentoRealGrabado(null, undefined)).toBe(0);
    });

    it('lee lo grabado solo si la API manda DescuentoProducto', () => {
      expect(leerDescuentosGrabados({ Precio: 10, Descuento: 0.1, AplicarDescuento: true })).toBeNull();
      expect(leerDescuentosGrabados({ Precio: 10, Descuento: 0.1, DescuentoProducto: 0, AplicarDescuento: false }))
        .toEqual({ precio: 10, descuentoLinea: 0.1, descuentoProducto: 0, aplicarDescuento: false });
      expect(descuentoAMostrar({ Descuento: 0.1 })).toBe(0.1);
      expect(descuentoAMostrar({ Descuento: 0.1, DescuentoProducto: 0.5 })).toBe(0.55);
    });

    it('sin tocar = mismo precio, mismo descuento y mismo «aplicar descuento»', () => {
      const linea = { precio: 100, descuento: 0.3, aplicarDescuento: true, cantidad: 2 };
      const foto = fotoDeLinea(linea);
      expect(lineaSinTocar({ ...linea, cantidad: 9 }, foto)).toBeTrue();
      expect(lineaSinTocar({ ...linea, precio: 99 }, foto)).toBeFalse();
      expect(lineaSinTocar({ ...linea, descuento: 0.31 }, foto)).toBeFalse();
      expect(lineaSinTocar({ ...linea, aplicarDescuento: false }, foto)).toBeFalse();
      expect(lineaSinTocar(linea, null)).toBeFalse();
      expect(camposGrabadosParaGuardar(linea, null, foto)).toBeNull();
    });
  });

  // ---------------------------------------------------------------------------------------------------------------
  describe('#304: la plantilla no fabrica líneas de portes', () => {
    it('todo lo que manda son líneas de producto, con producto y sin cantidad 0, también al modificar', () => {
      component.pedidoEnEdicionNumero = 932043;
      component['resultadoPortes'] = { ImportePortes: 5, ImporteMinimoPedidoSinPortes: 60 };

      const lineas = (component as any).prepararPedido().Lineas;

      expect(lineas.length).toBeGreaterThan(0);
      expect(lineas.every((l: any) => l.tipoLinea === 1 && !!l.producto && +l.Cantidad !== 0)).toBeTrue();
      expect(lineas.some((l: any) => /portes/i.test(l.texto || ''))).toBeFalse();
    });
  });

  // ---------------------------------------------------------------------------------------------------------------
  describe('#309: regalo de bienvenida en el primer pedido (NestoAPI#912)', () => {
    it('en un pedido nuevo lo pide una vez con el cliente, el contacto y el almacén, y añade la línea con su motivo', fakeAsync(() => {
      servicio.regaloPrimerPedido.and.returnValue(of(regalo()));
      component.almacen = 'ALG';

      component.proponerRegaloPrimerPedido();
      tick();

      expect(servicio.regaloPrimerPedido).toHaveBeenCalledOnceWith('1', '15191', '0', 'ALG');
      expect(selector.anadirRegaloBienvenida).toHaveBeenCalledTimes(1);
      const linea = selector.lineas.find((l: any) => l.producto === '39322');
      expect(linea.cantidad).toBe(1);
      expect(linea.descuento).toBe(1);
      expect(linea.aplicarDescuento).toBeTrue();
      expect(linea.motivoRegalo).toBe('Regalo de bienvenida por su primer pedido');
      expect(component.regaloPrimerPedido.Producto).toBe('39322');
      expect(toasts.length).toBe(1);
      expect(toasts[0].message).toContain('Regalo de bienvenida por su primer pedido');
    }));

    it('la línea viaja como una unidad al 100 %', fakeAsync(() => {
      servicio.regaloPrimerPedido.and.returnValue(of(regalo()));
      component.proponerRegaloPrimerPedido();
      tick();
      component['productosResumen'] = selector.cargarResumen();

      const linea = (component as any).prepararPedido().Lineas.find((l: any) => l.producto === '39322');
      expect(linea.Cantidad).toBe(1);
      expect(linea.PrecioUnitario).toBe(4);
      expect(linea.DescuentoLinea).toBe(1);
      expect(linea.AplicarDescuento).toBeTrue();
    }));

    it('si el vendedor la quita no vuelve: no se pregunta dos veces por el mismo cliente', fakeAsync(() => {
      servicio.regaloPrimerPedido.and.returnValue(of(regalo()));
      component.proponerRegaloPrimerPedido();
      tick();
      selector.lineas.find((l: any) => l.producto === '39322').cantidad = 0; // la quita

      component.proponerRegaloPrimerPedido(); // la plantilla se vuelve a cargar (p. ej. cambio de almacén)
      tick();

      expect(servicio.regaloPrimerPedido).toHaveBeenCalledTimes(1);
      expect(selector.anadirRegaloBienvenida).toHaveBeenCalledTimes(1);
    }));

    it('al cambiar de cliente se vuelve a preguntar', fakeAsync(() => {
      component.proponerRegaloPrimerPedido();
      tick();

      // Con NIF, como cualquier cliente completo (sin él la plantilla abre su ficha y no lo selecciona); el avance de slide se simula.
      spyOnProperty(component as any, 'swiper', 'get').and.returnValue({ allowSlideNext: false });
      spyOn(component, 'siguientePantalla' as any);
      component['cargarProductosPlantilla']({ empresa: '1', cliente: '42004', contacto: '0', cifNif: 'B12345678' });
      component.proponerRegaloPrimerPedido();
      tick();

      expect(servicio.regaloPrimerPedido).toHaveBeenCalledTimes(2);
      expect(servicio.regaloPrimerPedido.calls.mostRecent().args[1]).toBe('42004');
    }));

    it('204 (null) o error: no se propone nada y no se enseña ningún error', fakeAsync(() => {
      component.proponerRegaloPrimerPedido();
      tick();
      component['regaloPrimerPedidoPreguntado'] = null;
      servicio.regaloPrimerPedido.and.returnValue(throwError(() => ({ status: 500 })));
      component.proponerRegaloPrimerPedido();
      tick();

      expect(selector.anadirRegaloBienvenida).not.toHaveBeenCalled();
      expect(alertas.length).toBe(0);
      expect(toasts.length).toBe(0);
      expect(component.regaloPrimerPedido).toBeNull();
    }));

    it('no al modificar un pedido ya guardado', fakeAsync(() => {
      component.pedidoEnEdicionNumero = 931500;

      component.proponerRegaloPrimerPedido();
      tick();

      expect(servicio.regaloPrimerPedido).not.toHaveBeenCalled();
    }));

    it('si mientras contesta se cambia de cliente, la propuesta del anterior se descarta', fakeAsync(() => {
      servicio.regaloPrimerPedido.and.returnValue(of(regalo()));
      const promesa = component.proponerRegaloPrimerPedido();
      component.clienteSeleccionado = { empresa: '1', cliente: '42004', contacto: '0', cifNif: 'B12345678' };
      tick();
      promesa.then(() => { });
      tick();

      expect(selector.anadirRegaloBienvenida).not.toHaveBeenCalled();
    }));

    it('reglas puras: propuesta válida, aviso de stock y texto', () => {
      expect(hayRegaloPrimerPedido(null)).toBeFalse();
      expect(hayRegaloPrimerPedido({ ...regalo(), Producto: ' ' })).toBeFalse();
      expect(hayRegaloPrimerPedido(regalo())).toBeTrue();
      expect(avisoStockRegalo(regalo())).toBe('');
      expect(avisoStockRegalo({ ...regalo(), HayStock: false, AvisoStock: 'Hoy no hay stock en ALG.' })).toBe('Hoy no hay stock en ALG.');
      expect(lineaRegaloPrimerPedido({ ...regalo(), HayStock: false, AvisoStock: 'Hoy no hay stock en ALG.' }).avisoStockRegalo).toBe('Hoy no hay stock en ALG.');
      expect(textoRegaloAnadido(regalo()))
        .toBe('Regalo de bienvenida por su primer pedido: se ha añadido 1 unidad de PLANNING NV sin cargo. Si no la quiere, póngale cantidad 0.');
    });
  });
});

describe('PlantillaVentaService: #299 y #309', () => {
  let servicio: PlantillaVentaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: CampanaSoloEnStockService, useValue: { consultar: () => of({ HayAviso: false }) } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    });
    servicio = TestBed.inject(PlantillaVentaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('#299: crear, modificar y ampliar sin pedido no llaman a la API y dan un error controlado', () => {
    const errores: any[] = [];
    servicio.crearPedido(null).subscribe({ error: e => errores.push(e) });
    servicio.crearPedido(null, true).subscribe({ error: e => errores.push(e) });
    servicio.modificarPedido(undefined).subscribe({ error: e => errores.push(e) });
    servicio.unirPedidos('1', 931569, null).subscribe({ error: e => errores.push(e) });

    expect(errores.length).toBe(4);
    expect(errores.every(e => e instanceof Error && e.message === MENSAJE_SIN_PEDIDO_QUE_ENVIAR)).toBeTrue();
    http.expectNone(() => true);
  });

  it('#299: con pedido sigue creando igual, también saltando la validación', () => {
    servicio.crearPedido({ cliente: '1' }, true).subscribe();

    const peticion = http.expectOne(r => r.method === 'POST' && r.url.endsWith('/PedidosVenta'));
    expect(JSON.parse(peticion.request.body).CreadoSinPasarValidacion).toBeTrue();
    peticion.flush({ numero: 1 });
  });

  it('#309: pide el regalo con empresa, cliente, contacto, almacén y pedido 0', () => {
    let respuesta: any;
    servicio.regaloPrimerPedido('1  ', '15191 ', '0', 'ALG').subscribe(r => respuesta = r);

    const peticion = http.expectOne(r => r.url.endsWith('/PedidosVenta/RegaloPrimerPedido'));
    expect(peticion.request.params.get('empresa')).toBe('1');
    expect(peticion.request.params.get('cliente')).toBe('15191');
    expect(peticion.request.params.get('contacto')).toBe('0');
    expect(peticion.request.params.get('almacen')).toBe('ALG');
    expect(peticion.request.params.get('pedido')).toBe('0');
    peticion.flush({ Producto: '39322', Cantidad: 1 });
    expect(respuesta.Producto).toBe('39322');
  });

  it('#309: 204, 404 o error → null, sin lanzar', () => {
    const respuestas: any[] = [];
    servicio.regaloPrimerPedido('1', '1', '0', 'ALG').subscribe(r => respuestas.push(r));
    http.expectOne(r => r.url.endsWith('/RegaloPrimerPedido')).flush(null, { status: 204, statusText: 'No Content' });
    servicio.regaloPrimerPedido('1', '2', '0', 'ALG').subscribe(r => respuestas.push(r));
    http.expectOne(r => r.url.endsWith('/RegaloPrimerPedido')).flush('no', { status: 404, statusText: 'Not Found' });

    expect(respuestas).toEqual([null, null]);
  });
});
