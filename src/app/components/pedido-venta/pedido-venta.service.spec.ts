import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { PedidoVentaService } from './pedido-venta.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

describe('PedidoVentaService', () => {
  let service: PedidoVentaService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [], providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()] });
    service = TestBed.inject(PedidoVentaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('borrarPedido (#305)', () => {
    it('DELETE con empresa y número; sin anular inscripciones no manda el parámetro', () => {
      const http = TestBed.inject(HttpTestingController);
      service.borrarPedido('1  ', 932043).subscribe();
      const peticion = http.expectOne(r => r.method === 'DELETE' && r.url.endsWith('/PedidosVenta'));
      expect(peticion.request.params.get('empresa')).toBe('1');
      expect(peticion.request.params.get('numero')).toBe('932043');
      expect(peticion.request.params.has('anularInscripcionesEventos')).toBeFalse();
      peticion.flush(null);
    });

    it('con la confirmación manda anularInscripcionesEventos=true', () => {
      const http = TestBed.inject(HttpTestingController);
      service.borrarPedido('1', 932043, true).subscribe();
      const peticion = http.expectOne(r => r.method === 'DELETE');
      expect(peticion.request.params.get('anularInscripcionesEventos')).toBe('true');
      peticion.flush(null);
    });
  });
});
