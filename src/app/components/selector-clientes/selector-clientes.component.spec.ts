import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { Keyboard } from '../../services/keyboard.service';
import { Usuario } from 'src/app/models/Usuario';
import { CacheService } from '../../services/cache.service';

import { SelectorClientesComponent } from './selector-clientes.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { SelectorClientesService } from './selector-clientes.service';

describe('SelectorClientesComponent', () => {
  let component: SelectorClientesComponent;
  let fixture: ComponentFixture<SelectorClientesComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
    declarations: [SelectorClientesComponent],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    imports: [IonicModule.forRoot(), RouterTestingModule],
    providers: [
        Usuario,
        { provide: CacheService, useValue: { setDefaultTTL: () => { }, loadFromObservable: (k, obs) => obs } },
        { provide: Keyboard, useValue: { show: () => { } } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting()
    ]
}).compileComponents();

    fixture = TestBed.createComponent(SelectorClientesComponent);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // NestoApp#303 (sugerencia 1516)
  it('#303: enseña el nombre del estado de cada dirección y lo oculta si llega null', () => {
    expect(component.nombreEstado({ estado: 7, nombreEstado: 'Visita de comercial ' })).toBe('Visita de comercial');
    expect(component.nombreEstado({ estado: 0, nombreEstado: null })).toBe('');
    expect(component.nombreEstado({ estado: 0 })).toBe('');
  });

  it('#303: lo pinta junto al número de cliente, solo en la dirección que lo trae', () => {
    (component as any).datosFiltrados = [
      { cliente: '15191', contacto: '0', nombre: 'A', telefono: '600', estado: 7, nombreEstado: 'Visita de comercial' },
      { cliente: '15191', contacto: '1', nombre: 'B', telefono: '601', estado: 0, nombreEstado: null }
    ];
    fixture.detectChanges();
    const estados = fixture.nativeElement.querySelectorAll('.nombre-estado');
    expect(estados.length).toBe(1);
    expect(estados[0].textContent).toContain('Visita de comercial');
  });
  // Sugerencia 1538 (Nesto 01/12/26)
  describe('sin resultados (sugerencia 1538)', () => {
    let alertas: any[];
    let navegar: jasmine.Spy;

    beforeEach(() => {
      alertas = [];
      const sinEspera = { present: () => Promise.resolve(), dismiss: () => Promise.resolve(), onDidDismiss: () => Promise.resolve({}) };
      (component as any).loadingCtrl = { create: () => Promise.resolve(sinEspera) };
      (component as any).alertCtrl = { create: (o: any) => { alertas.push(o); return Promise.resolve(sinEspera); } };
      navegar = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
      spyOn(component, 'setFocus');
    });

    it('dice que no ha encontrado a nadie, sin llamarlo error, y ofrece el alta', async () => {
      spyOn(TestBed.inject(SelectorClientesService), 'getClientes').and.returnValue(of([]));

      await component.cargarDatos('631932693');
      await new Promise(resolve => setTimeout(resolve));

      expect(alertas.length).toBe(1);
      expect(alertas[0].header).not.toBe('Error');
      expect(alertas[0].message).toBe('No se ha encontrado ningún cliente con «631932693».');
      expect(alertas[0].buttons[0].text).toBe('Dar de alta un cliente nuevo');
    });

    it('el alta se abre con lo escrito: un teléfono, un correo o un nombre', () => {
      component.darDeAltaConLoEscrito('631 932 693');
      expect(navegar).toHaveBeenCalledWith(['cliente'], { queryParams: { telefono: '631932693' } });

      component.darDeAltaConLoEscrito('ana@centro.es');
      expect(navegar).toHaveBeenCalledWith(['cliente'], { queryParams: { correo: 'ana@centro.es' } });

      component.darDeAltaConLoEscrito('Centro Ana');
      expect(navegar).toHaveBeenCalledWith(['cliente'], { queryParams: { nombre: 'Centro Ana' } });
    });

    it('con resultados no se pregunta nada', async () => {
      spyOn(TestBed.inject(SelectorClientesService), 'getClientes').and.returnValue(of([{ cliente: '1', nombre: 'A' }]));

      await component.cargarDatos('ana');
      await new Promise(resolve => setTimeout(resolve));

      expect(alertas.length).toBe(0);
    });
  });
});
