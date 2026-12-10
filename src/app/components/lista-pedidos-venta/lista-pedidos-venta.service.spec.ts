import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Usuario } from '../../models/Usuario';
import { File } from '@awesome-cordova-plugins/file/ngx';

import { ListaPedidosVentaService } from './lista-pedidos-venta.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

describe('ListaPedidosVentaService', () => {
  let service: ListaPedidosVentaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
    imports: [],
    providers: [Usuario, File, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
});
    service = TestBed.inject(ListaPedidosVentaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sugerencia 1557: la búsqueda en todos los pedidos manda empresa y texto, y NUNCA un vendedor (el alcance es del token)', () => {
    const http = TestBed.inject(HttpTestingController);
    service.buscarEnTodos(' lola ').subscribe();
    const peticion = http.expectOne(r => r.url.endsWith('/PedidosVenta/Buscar'));
    expect(peticion.request.method).toBe('GET');
    expect(peticion.request.params.get('empresa')).toBe('1');
    expect(peticion.request.params.get('texto')).toBe('lola');
    expect(peticion.request.params.has('vendedor')).toBeFalse();
    peticion.flush([]);
  });
});
