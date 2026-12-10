import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Usuario } from '../../models/Usuario';
import { CacheService } from '../../services/cache.service';

import { ListaRapportsService } from './lista-rapports.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

describe('ListaRapportsService', () => {
  let service: ListaRapportsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
    imports: [],
    providers: [Usuario, { provide: CacheService, useValue: {} }, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
});
    service = TestBed.inject(ListaRapportsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('cargarSugerenciasContacto (#212)', () => {
    let http: HttpTestingController;
    beforeEach(() => http = TestBed.inject(HttpTestingController));
    afterEach(() => http.verify());

    it('pide las sugerencias del vendedor al endpoint de NestoAPI#603', () => {
      let respuesta: any;
      service.cargarSugerenciasContacto('MPP').subscribe(r => respuesta = r);

      const peticion = http.expectOne(r => r.url.endsWith('/Clientes/SugerenciasContacto'));
      expect(peticion.request.params.get('vendedor')).toBe('MPP');
      expect(peticion.request.params.get('numero')).toBe('20');
      peticion.flush({ Vendedor: 'MPP', Ritmo: null, Sugerencias: [] });

      expect(respuesta.Vendedor).toBe('MPP');
    });

    it('si la API no tiene el endpoint (404) devuelve null en vez de un error', () => {
      let respuesta: any = 'sin llegar';
      service.cargarSugerenciasContacto('MPP').subscribe(r => respuesta = r);

      http.expectOne(r => r.url.endsWith('/Clientes/SugerenciasContacto')).flush('No encontrado', { status: 404, statusText: 'Not Found' });

      expect(respuesta).toBeNull();
    });

    it('otros errores sí llegan como error', () => {
      let error: any;
      service.cargarSugerenciasContacto('MPP').subscribe({ error: e => error = e });

      http.expectOne(r => r.url.endsWith('/Clientes/SugerenciasContacto')).flush('Mal', { status: 500, statusText: 'Error' });

      expect(error).toBeTruthy();
    });
  });
});

describe('ListaRapportsService: buscar rapports por una palabra (sugerencia 1628)', () => {
  let service: ListaRapportsService;
  let http: HttpTestingController;
  let usuario: Usuario;
  const esBusqueda = (r: any) => r.url.endsWith('/SeguimientosClientes') && r.params.has('filtro');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [Usuario, { provide: CacheService, useValue: {} }, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
    });
    service = TestBed.inject(ListaRapportsService);
    http = TestBed.inject(HttpTestingController);
    usuario = TestBed.inject(Usuario);
    usuario.vendedor = 'PEL';
    usuario.permitirVerTodosLosPedidos = false;
  });
  afterEach(() => http.verify());

  it('el vendedor busca con la acción de alcance por token: sin vendedor y nunca «todos»', () => {
    let datos: any;
    service.cargarRapportsFiltrados('presoterapia').subscribe(d => datos = d);

    const peticion = http.expectOne(esBusqueda);
    expect(peticion.request.params.get('filtro')).toBe('presoterapia');
    expect(peticion.request.params.get('todosLosVendedores')).toBe('false');
    expect(peticion.request.params.has('vendedor')).toBeFalse();
    peticion.flush([{ Id: 1 }]);
    expect(datos).toEqual([{ Id: 1 }]);
  });

  it('con una API anterior (404) cae a la búsqueda de siempre con su vendedor', () => {
    let datos: any;
    service.cargarRapportsFiltrados('presoterapia').subscribe(d => datos = d);
    http.expectOne(esBusqueda).flush('', { status: 404, statusText: 'Not Found' });

    const antigua = http.expectOne(esBusqueda);
    expect(antigua.request.params.get('vendedor')).toBe('PEL');
    expect(antigua.request.params.has('todosLosVendedores')).toBeFalse();
    antigua.flush([{ Id: 2 }]);
    expect(datos).toEqual([{ Id: 2 }]);
  });

  it('otro error (500) no se disfraza: llega al que llama', () => {
    let error: any;
    service.cargarRapportsFiltrados('presoterapia').subscribe({ next: () => { }, error: e => error = e });
    http.expectOne(esBusqueda).flush('', { status: 500, statusText: 'Error' });
    expect(error).toBeTruthy();
  });

  it('quien ya veía los de todos sigue con la búsqueda de siempre, con el vendedor vacío', () => {
    usuario.permitirVerTodosLosPedidos = true;
    service.cargarRapportsFiltrados('presoterapia').subscribe();

    const peticion = http.expectOne(esBusqueda);
    expect(peticion.request.params.get('vendedor')).toBe('');
    expect(peticion.request.params.has('todosLosVendedores')).toBeFalse();
    peticion.flush([]);
  });
});
