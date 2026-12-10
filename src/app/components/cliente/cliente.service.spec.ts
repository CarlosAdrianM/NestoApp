import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CacheService } from '../../services/cache.service';

import { ClienteService } from './cliente.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { Configuracion } from '../configuracion/configuracion/configuracion.component';

describe('ClienteService', () => {
  let service: ClienteService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
    imports: [],
    providers: [{ provide: CacheService, useValue: { clearGroup: () => {} } }, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
});
    service = TestBed.inject(ClienteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('cambio de forma fiscal (#300, NestoAPI#876)', () => {
    it('la previa pide lo que cambiaría y los pedidos pendientes del cliente anterior', () => {
      service.leerPreviaCambioFiscal('1', ' 37283 ', '42178').subscribe();

      const req = httpMock.expectOne(r => r.url === Configuracion.API_URL + '/Clientes/CambioFiscal/Previa');
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('empresa')).toBe('1');
      expect(req.request.params.get('clienteAnterior')).toBe('37283');
      expect(req.request.params.get('clienteNuevo')).toBe('42178');
      req.flush({ PedidosPendientes: [] });
    });

    it('pasar pedidos: el ensayo y el de verdad van al mismo sitio con ensayo=true o false', () => {
      const peticion = { Empresa: '1', ClienteAnterior: '37283', ClienteNuevo: '42178', Pedidos: [931001] };

      service.pasarPedidosCambioFiscal(peticion, true).subscribe();
      const ensayo = httpMock.expectOne(r => r.url === Configuracion.API_URL + '/Clientes/CambioFiscal/PasarPedidos');
      expect(ensayo.request.method).toBe('POST');
      expect(ensayo.request.params.get('ensayo')).toBe('true');
      expect(ensayo.request.body).toEqual(peticion);
      ensayo.flush({ Ensayo: true, Pedidos: [] });

      service.pasarPedidosCambioFiscal(peticion, false).subscribe();
      const real = httpMock.expectOne(r => r.url === Configuracion.API_URL + '/Clientes/CambioFiscal/PasarPedidos');
      expect(real.request.params.get('ensayo')).toBe('false');
      real.flush({ Ensayo: false, Pedidos: [] });
    });
  });

  describe('getNifIncorrectos (issue #157)', () => {
    it('filtra por vendedor cuando se le pasa', () => {
      service.getNifIncorrectos('12').subscribe();

      const req = httpMock.expectOne(r => r.url === Configuracion.API_URL + '/Clientes/NifIncorrectos');
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('vendedor')).toBe('12');
      req.flush([]);
    });

    it('no manda el parámetro vendedor cuando se omite', () => {
      service.getNifIncorrectos().subscribe();

      const req = httpMock.expectOne(r => r.url === Configuracion.API_URL + '/Clientes/NifIncorrectos');
      expect(req.request.params.has('vendedor')).toBeFalse();
      req.flush([]);
    });

    it('transforma la respuesta PascalCase a camelCase', () => {
      let resultado: any;
      service.getNifIncorrectos('12').subscribe(r => resultado = r);

      const req = httpMock.expectOne(r => r.url === Configuracion.API_URL + '/Clientes/NifIncorrectos');
      req.flush([{ Cliente: '15528', Nif: 'X', TienePedidoPendiente: true }]);

      expect(resultado[0].cliente).toBe('15528');
      expect(resultado[0].tienePedidoPendiente).toBeTrue();
    });
  });

  // NestoApp#270 / NestoAPI#821: un CP español nuevo solo se da de alta si llegan la población y la
  // provincia de Google; NestoApp#271 / NestoAPI#826: el país decide el formato de la dirección.
  describe('validarDatosGenerales manda lo de Google (#270, #271)', () => {
    it('manda poblacion, provincia y pais cuando los hay', () => {
      service.validarDatosGenerales({ direccionCalleNumero: 'CALLE MAYOR, 5', codigoPostal: '28099', telefono: '9', direccionVerificada: true, poblacion: 'MADRID', provincia: 'MADRID', pais: 'ES' }).subscribe();

      const req = httpMock.expectOne(r => r.url.endsWith('/Clientes/ComprobarDatosGenerales'));
      expect(req.request.params.get('direccionVerificada')).toBe('true');
      expect(req.request.params.get('poblacion')).toBe('MADRID');
      expect(req.request.params.get('provincia')).toBe('MADRID');
      expect(req.request.params.get('pais')).toBe('ES');
      req.flush({});
    });

    it('sin ellos no manda los parámetros (como hasta ahora)', () => {
      service.validarDatosGenerales({ direccionCalleNumero: 'CALLE MAYOR, 5', codigoPostal: '28013', telefono: '9' }).subscribe();

      const req = httpMock.expectOne(r => r.url.endsWith('/Clientes/ComprobarDatosGenerales'));
      expect(req.request.params.has('poblacion')).toBeFalse();
      expect(req.request.params.has('provincia')).toBeFalse();
      expect(req.request.params.has('pais')).toBeFalse();
      req.flush({});
    });
  });

  // NestoApp#227 / NestoAPI#623
  describe('leerOrigenes (#227)', () => {
    it('pide los orígenes activos', () => {
      let resultado: any;
      service.leerOrigenes().subscribe(r => resultado = r);
      httpMock.expectOne(Configuracion.API_URL + '/Clientes/Origenes').flush([{ Codigo: 'META-HARMONIA-0926', Descripcion: 'Lead de Meta' }]);
      expect(resultado[0].Codigo).toBe('META-HARMONIA-0926');
    });

    it('con una API anterior (404), ninguno', () => {
      let resultado: any;
      service.leerOrigenes().subscribe(r => resultado = r);
      httpMock.expectOne(Configuracion.API_URL + '/Clientes/Origenes').flush({}, { status: 404, statusText: 'Not Found' });
      expect(resultado).toEqual([]);
    });
  });

  describe('corregirNif (issue #157)', () => {
    it('hace POST con Cliente y Nif en el body', () => {
      service.corregirNif('15528', '12345678Z').subscribe();

      const req = httpMock.expectOne(Configuracion.API_URL + '/Clientes/CorregirNif');
      expect(req.request.method).toBe('POST');
      expect(JSON.parse(req.request.body)).toEqual({ Cliente: '15528', Nif: '12345678Z' });
      req.flush({ Corregido: true });
    });

    it('transforma la respuesta a camelCase', () => {
      let resultado: any;
      service.corregirNif('15528', '12345678Z').subscribe(r => resultado = r);

      const req = httpMock.expectOne(Configuracion.API_URL + '/Clientes/CorregirNif');
      req.flush({ Corregido: true, NombreAeat: 'JUAN', ContactosActualizados: 2, FacturasActualizadas: 1 });

      expect(resultado.corregido).toBeTrue();
      expect(resultado.nombreAeat).toBe('JUAN');
      expect(resultado.contactosActualizados).toBe(2);
    });
  });

  // NestoApp#286 / NestoAPI#874: el número que Google no dio viaja aparte para que la API lo compruebe.
  describe('validarDatosGenerales con número propio (#286)', () => {
    const url = Configuracion.API_URL + '/Clientes/ComprobarDatosGenerales';

    it('manda «numero» cuando Google dio la calle sin él', () => {
      service.validarDatosGenerales({ direccionCalleNumero: 'Calle Sor Livia Alcorta', codigoPostal: '28100', telefono: '', direccionVerificada: true, numeroSinDarPorGoogle: true, numero: ' 13 ' }).subscribe();

      const req = httpMock.expectOne(r => r.url === url);
      expect(req.request.params.get('numero')).toBe('13');
      req.flush({ DireccionFormateada: 'C/ SOR LIVIA ALCORTA, 13', NumeroSinConfirmarPorGoogle: true, AvisoNumero: '¿Quiere guardarlo igualmente?' });
    });

    it('la respuesta llega en camelCase con el aviso del número', () => {
      let respuesta: any;
      service.validarDatosGenerales({ direccionCalleNumero: 'X', codigoPostal: '28100', telefono: '', direccionVerificada: true, numeroSinDarPorGoogle: true, numero: '13' }).subscribe(r => respuesta = r);

      httpMock.expectOne(r => r.url === url).flush({ DireccionFormateada: 'C/ X, 13', NumeroSinConfirmarPorGoogle: true, AvisoNumero: '¿Quiere guardarlo igualmente?' });

      expect(respuesta.numeroSinConfirmarPorGoogle).toBeTrue();
      expect(respuesta.avisoNumero).toBe('¿Quiere guardarlo igualmente?');
    });

    it('no lo manda si Google ya dio el número', () => {
      service.validarDatosGenerales({ direccionCalleNumero: 'Calle Mayor, 5', codigoPostal: '28013', telefono: '', direccionVerificada: true, numero: '5' }).subscribe();

      const req = httpMock.expectOne(r => r.url === url);
      expect(req.request.params.has('numero')).toBeFalse();
      req.flush({});
    });
  });
});
