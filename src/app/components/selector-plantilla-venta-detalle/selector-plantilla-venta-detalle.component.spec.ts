import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { ActivatedRoute } from '@angular/router';
import { Keyboard } from '../../services/keyboard.service';

import { SelectorPlantillaVentaDetalleComponent } from './selector-plantilla-venta-detalle.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { of } from 'rxjs';
import { SelectorPlantillaVentaDetalleService } from './selector-plantilla-venta-detalle.service';

describe('SelectorPlantillaVentaDetalleComponent', () => {
  let component: SelectorPlantillaVentaDetalleComponent;
  let fixture: ComponentFixture<SelectorPlantillaVentaDetalleComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
    declarations: [SelectorPlantillaVentaDetalleComponent],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    imports: [IonicModule.forRoot(), RouterTestingModule],
    providers: [
        { provide: Keyboard, useValue: { show: () => { } } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: { producto: { stockActualizado: true, cantidad: 0, cantidadOferta: 0, descuento: 0 }, cliente: {}, almacen: 'ALG' } } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
    ]
}).compileComponents();

    fixture = TestBed.createComponent(SelectorPlantillaVentaDetalleComponent);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('SelectorPlantillaVentaDetalleComponent: motivo del descuento (#307)', () => {
  let servicio: any;

  const crear = (producto: any): SelectorPlantillaVentaDetalleComponent => {
    TestBed.configureTestingModule({
      declarations: [SelectorPlantillaVentaDetalleComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), RouterTestingModule],
      providers: [
        { provide: Keyboard, useValue: { show: () => { } } },
        { provide: SelectorPlantillaVentaDetalleService, useValue: servicio },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: { producto, cliente: '15191', almacen: 'ALG' } } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    });
    return TestBed.createComponent(SelectorPlantillaVentaDetalleComponent).componentInstance;
  };
  const producto = () => ({ producto: '40123', stockActualizado: true, cantidad: 1, cantidadOferta: 0, descuento: 0, precio: 20, aplicarDescuento: true, aplicarDescuentoFicha: true });

  beforeEach(() => {
    servicio = { actualizarPrecioProducto: jasmine.createSpy('actualizarPrecioProducto'), cargarStockProducto: () => of({}) };
  });

  it('con el motivo de la API lo enseña junto al descuento y lo deja en la línea de la plantilla', () => {
    servicio.actualizarPrecioProducto.and.returnValue(of({ precio: 20, descuento: 0.2, aplicarDescuento: true, MotivoDescuento: 'Descuento por Outlet', OrigenDescuento: 'Outlet' }));
    const component = crear(producto());

    component.actualizarCantidad(component.producto);

    expect(component.producto.descuento).toBe(0.2);
    expect(component.motivoDescuento).toBe('Descuento por Outlet');
    expect(component.descuentoEsDeOutlet).toBeTrue();
    expect(component.producto.motivoDescuento).toBe('Descuento por Outlet');
  });

  it('sin el campo (API anterior) o a null, todo igual que antes', () => {
    servicio.actualizarPrecioProducto.and.returnValue(of({ precio: 20, descuento: 0.1, aplicarDescuento: true }));
    const component = crear(producto());

    component.actualizarCantidad(component.producto);

    expect(component.producto.descuento).toBe(0.1);
    expect(component.motivoDescuento).toBe('');
  });

  it('si el vendedor quita el descuento, deja de enseñarse el motivo', () => {
    servicio.actualizarPrecioProducto.and.returnValue(of({ precio: 20, descuento: 0.2, aplicarDescuento: true, MotivoDescuento: 'Descuento por Outlet', OrigenDescuento: 'Outlet' }));
    const component = crear(producto());
    component.actualizarCantidad(component.producto);

    component.actualizarDescuento(0);

    expect(component.motivoDescuento).toBe('');
  });
});

describe('SelectorPlantillaVentaDetalleComponent: línea del regalo de bienvenida (#309)', () => {
  function detalle(): any {
    const d: any = Object.create(SelectorPlantillaVentaDetalleComponent.prototype);
    d.servicio = { actualizarPrecioProducto: jasmine.createSpy('actualizarPrecioProducto') };
    return d;
  }

  it('cambiar la cantidad no pide el precio ni toca el descuento: sigue siendo una unidad al 100 %', () => {
    const d = detalle();
    const regalo: any = { esRegaloBienvenida: true, cantidad: 3, cantidadOferta: 0, precio: 12, descuento: 1, aplicarDescuento: true };

    d.actualizarCantidad(regalo);

    expect(d.servicio.actualizarPrecioProducto).not.toHaveBeenCalled();
    expect(regalo.cantidad).toBe(1);
    expect(regalo.descuento).toBe(1);
    expect(regalo.precio).toBe(12);
  });

  it('con cantidad 0 se queda a 0 (se quita) y no deja cambiar precio ni descuento', () => {
    const d = detalle();
    const regalo: any = { esRegaloBienvenida: true, cantidad: 0, cantidadOferta: 0, precio: 12, descuento: 1, aplicarDescuento: true, subGrupo: 'x' };

    d.actualizarCantidad(regalo);

    expect(regalo.cantidad).toBe(0);
    expect(d.sePuedeHacerDescuento(regalo)).toBeFalse();
  });
});

// 14/12/2026: desde la 2.30.1 la plantilla hacía disabled="{{!ficha || esRegaloBienvenida}}". En una línea normal eso es
// `false || undefined` = undefined, la interpolación lo pinta como '' y para Ionic disabled="" es «deshabilitado»:
// nadie podía poner unidades de oferta. Tiene que salir un booleano de verdad.
describe('SelectorPlantillaVentaDetalleComponent: unidades de oferta bloqueadas', () => {
  const d: any = Object.create(SelectorPlantillaVentaDetalleComponent.prototype);

  it('una línea normal cuyo producto admite descuento deja poner oferta (false, no undefined)', () => {
    expect(d.ofertaBloqueada({ aplicarDescuentoFicha: true })).toBe(false);
  });

  it('si la ficha del producto no admite descuento, no deja', () => {
    expect(d.ofertaBloqueada({ aplicarDescuentoFicha: false })).toBe(true);
  });

  it('el regalo de bienvenida no lleva unidades de oferta (#309)', () => {
    expect(d.ofertaBloqueada({ aplicarDescuentoFicha: true, esRegaloBienvenida: true })).toBe(true);
  });
});

describe('SelectorPlantillaVentaDetalleComponent: «Ver Stock» explica el color (Nesto 02/12/26)', () => {
  it('añade al texto de siempre qué significa el color de la línea', async () => {
    const d: any = Object.create(SelectorPlantillaVentaDetalleComponent.prototype);
    const alertas: any[] = [];
    d.alertCtrl = { create: (o: any) => { alertas.push(o); return Promise.resolve({ present: () => Promise.resolve() }); } };

    await d.mostrarStock({ stock: 8, cantidadDisponible: 0, StockDisponibleTodosLosAlmacenes: 0, cantidadPendienteRecibir: 0, cantidad: 5, cantidadOferta: 0 });

    expect(alertas[0].message).toContain('Hay 8 unidades en stock, pero solo 0 están disponibles.');
    expect(alertas[0].message).toContain('Hay stock físico, pero está comprometido en otros pedidos; con lo disponible no llega.');
  });

  it('sin cantidad en la línea, solo el texto de siempre', async () => {
    const d: any = Object.create(SelectorPlantillaVentaDetalleComponent.prototype);
    const alertas: any[] = [];
    d.alertCtrl = { create: (o: any) => { alertas.push(o); return Promise.resolve({ present: () => Promise.resolve() }); } };

    await d.mostrarStock({ stock: 0, cantidadDisponible: 0, cantidad: 0, cantidadOferta: 0 });

    expect(alertas[0].message).toBe('No hay stock de este producto');
  });
});

describe('SelectorPlantillaVentaDetalleComponent: línea de un pedido ya grabado (#302)', () => {
  it('cambiar la cantidad de una muestra al 100 % no le pisa el precio ni el descuento', () => {
    const d: any = Object.create(SelectorPlantillaVentaDetalleComponent.prototype);
    d.cliente = {};
    d.servicio = { actualizarPrecioProducto: () => of({ precio: 20, descuento: 0, aplicarDescuento: true }) };
    d.producto = { descuentosDelPedido: true, cantidad: 2, cantidadOferta: 0, precio: 12, descuento: 1, aplicarDescuento: true, aplicarDescuentoFicha: true };

    d.actualizarCantidad(d.producto);

    expect(d.producto.precio).toBe(12);
    expect(d.producto.descuento).toBe(1);
  });
});
