import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VersionPedidoService } from './version-pedido.service';

describe('VersionPedidoService (#296)', () => {
  let servicio: VersionPedidoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()] });
    servicio = TestBed.inject(VersionPedidoService);
    http = TestBed.inject(HttpTestingController);
  });

  it('pide la versión por empresa y número', () => {
    let respuesta: any;
    servicio.leer('1  ', 929057).subscribe(v => respuesta = v);
    const peticion = http.expectOne(r => r.url.endsWith('/PedidosVenta/1/929057/Version'));
    expect(peticion.request.method).toBe('GET');
    peticion.flush({ Version: 'v1', Pickings: [], HuellaContenido: 'h1' });
    expect(respuesta.Version).toBe('v1');
  });

  it('si falla (API anterior) devuelve null', () => {
    let respuesta: any = 'sin contestar';
    servicio.leer('1', 929057).subscribe(v => respuesta = v);
    http.expectOne(r => r.url.includes('/Version')).flush('', { status: 404, statusText: 'Not Found' });
    expect(respuesta).toBeNull();
  });
});
