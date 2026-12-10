import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AlertController, IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { ActivatedRoute } from '@angular/router';
import { FirebaseAnalytics } from '../../services/firebase-analytics.service';
import { CacheService } from '../../services/cache.service';
import { Usuario } from 'src/app/models/Usuario';

import { LineaVentaComponent } from './linea-venta.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { of } from 'rxjs';
import { LineaVentaService } from './linea-venta.service';

describe('LineaVentaComponent', () => {
  let component: LineaVentaComponent;
  let fixture: ComponentFixture<LineaVentaComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
    declarations: [LineaVentaComponent],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    imports: [IonicModule.forRoot(), RouterTestingModule],
    providers: [
        Usuario,
        { provide: CacheService, useValue: { setDefaultTTL: () => { }, loadFromObservable: (k, obs) => obs } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: { linea: { DescuentoLinea: 0, Cantidad: 0 }, cliente: '0', contacto: '0' } } } },
        { provide: FirebaseAnalytics, useValue: { logEvent: () => { } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
    ]
}).compileComponents();

    fixture = TestBed.createComponent(LineaVentaComponent);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('LineaVentaComponent: portes de solo lectura (#304) y motivo del descuento (#307)', () => {
  let servicio: any;

  const crear = (linea: any): LineaVentaComponent => {
    TestBed.configureTestingModule({
      declarations: [LineaVentaComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), RouterTestingModule],
      providers: [
        Usuario,
        { provide: LineaVentaService, useValue: servicio },
        { provide: AlertController, useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: { linea, cliente: '15191', contacto: '0' } } } },
        { provide: FirebaseAnalytics, useValue: { logEvent: () => { } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    });
    return TestBed.createComponent(LineaVentaComponent).componentInstance;
  };

  beforeEach(() => {
    servicio = { getProducto: jasmine.createSpy('getProducto').and.returnValue(of({ precio: 10, nombre: 'CERA', aplicarDescuento: true, descuento: 0 })) };
  });

  it('#304: cambiar la cantidad de la línea de portes no la consulta ni le quita el producto (caso 932043)', () => {
    const portes: any = { tipoLinea: 2, Producto: '62400002', texto: 'Portes', Cantidad: 1, PrecioUnitario: 5, DescuentoLinea: 0, estado: 1, picking: 0 };
    const component = crear(portes);
    expect(component.esPortes).toBeTrue();

    component.linea.Cantidad = 0;
    component.cambiarCantidad('62400002');

    expect(servicio.getProducto).not.toHaveBeenCalled();
    expect(component.linea.Producto).toBe('62400002');
  });

  it('#304: si la API no encuentra el producto al cambiar la cantidad, la línea conserva su producto', () => {
    servicio.getProducto.and.returnValue(of([]));
    const component = crear({ tipoLinea: 1, Producto: '21492', texto: 'CERA', Cantidad: 1, PrecioUnitario: 10, DescuentoLinea: 0, DescuentoProducto: 0, estado: 1, picking: 0 });

    component.linea.Cantidad = 3;
    component.cambiarCantidad('21492');

    expect(servicio.getProducto).toHaveBeenCalledWith('21492', '15191', '0', 3);
    expect(component.linea.Producto).toBe('21492');
  });

  it('#304: en una línea de producto, cambiar la cantidad vuelve a pedir precio y descuento', () => {
    servicio.getProducto.and.returnValue(of({ precio: 9, nombre: 'CERA', aplicarDescuento: true, descuento: 0.1 }));
    const component = crear({ tipoLinea: 1, Producto: '21492', texto: 'CERA', Cantidad: 1, PrecioUnitario: 10, DescuentoLinea: 0, DescuentoProducto: 0, estado: 1, picking: 0 });

    component.linea.Cantidad = 6;
    component.cambiarCantidad('21492');

    expect(component.linea.PrecioUnitario).toBe(9);
    expect(component.linea.DescuentoProducto).toBe(0.1);
  });

  it('#307: al cambiar de producto enseña de dónde sale el descuento', () => {
    servicio.getProducto.and.returnValue(of({ precio: 20, nombre: 'BASE', aplicarDescuento: true, descuento: 0.2, MotivoDescuento: 'Descuento por Outlet', OrigenDescuento: 'Outlet' }));
    const component = crear({ tipoLinea: 1, Producto: '', texto: '', Cantidad: 1, PrecioUnitario: 0, DescuentoLinea: 0, DescuentoProducto: 0, estado: 1, picking: 0 });

    component.cambiarProducto('40123');

    expect(component.motivoDescuento).toEqual({ texto: 'Descuento por Outlet', origen: 'Outlet', esOutlet: true });
  });

  it('#307: al abrir una línea con descuento de producto pregunta el motivo, y solo lo enseña si es de ese descuento', () => {
    servicio.getProducto.and.returnValue(of({ precio: 20, nombre: 'BASE', aplicarDescuento: true, descuento: 0.2, MotivoDescuento: 'Descuento de la campaña Black Friday', OrigenDescuento: 'Campana' }));
    const conEse = crear({ tipoLinea: 1, Producto: '40123', Cantidad: 1, PrecioUnitario: 20, DescuentoLinea: 0, DescuentoProducto: 0.2, estado: 1, picking: 0 });
    expect(conEse.motivoDescuento?.texto).toBe('Descuento de la campaña Black Friday');
    expect(conEse.linea.PrecioUnitario).toBe(20); // no cambia nada de la línea
  });

  it('#307: si el descuento de la línea no es el que explica la API, o no hay motivo, no enseña nada', () => {
    servicio.getProducto.and.returnValue(of({ precio: 20, descuento: 0.2, MotivoDescuento: 'Descuento por Outlet', OrigenDescuento: 'Outlet' }));
    expect(crear({ tipoLinea: 1, Producto: '40123', Cantidad: 1, DescuentoLinea: 0, DescuentoProducto: 0.3, estado: 1 }).motivoDescuento).toBeNull();
  });
});
