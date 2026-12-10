import { of, throwError } from 'rxjs';
import { DatosTransferenciaInscripcionService } from './datos-transferencia-inscripcion.service';
import { Configuracion } from '../components/configuracion/configuracion/configuracion.component';

/** NestoApp#301 (gemela de Nesto#649 / NestoAPI#887): «Copiar datos de transferencia» de una inscripción. */
describe('DatosTransferenciaInscripcionService (#301)', () => {
  let servicio: DatosTransferenciaInscripcionService;
  let http: any;
  let alertas: any[];
  let toasts: any[];

  const datos = (cambios: any = {}) => ({
    InscripcionId: 123, Evento: 'Masterclass PDRN', Iban: 'ES00 0000', Titular: 'NUEVA VISION', Concepto: 'Cliente 29606 - INS123', Importe: 100,
    Texto: 'Importe: 100,00 €\nIBAN: ES00 0000\nBeneficiario: NUEVA VISION\nConcepto: Cliente 29606 - INS123',
    Recordatorio: 'Cuando llegue la transferencia, Administración apunta el cobro.', ...cambios
  });

  beforeEach(() => {
    alertas = [];
    toasts = [];
    http = { get: jasmine.createSpy('get').and.returnValue(of(datos())) };
    const alertCtrl: any = { create: (o: any) => { alertas.push(o); return Promise.resolve({ present: () => Promise.resolve() }); } };
    const loadingCtrl: any = { create: () => Promise.resolve({ present: () => Promise.resolve(), dismiss: () => Promise.resolve() }) };
    const toastCtrl: any = { create: (o: any) => { toasts.push(o); return Promise.resolve({ present: () => Promise.resolve() }); } };
    servicio = new DatosTransferenciaInscripcionService(http, alertCtrl, loadingCtrl, toastCtrl,
      { extractErrorMessage: (e: any) => e?.message || 'error' } as any, { logEvent: () => { } } as any);
  });

  it('pide los datos de esa inscripción', async () => {
    await servicio.ofrecer(123);
    expect(http.get).toHaveBeenCalledWith(Configuracion.API_URL + '/Eventos/Inscripciones/123/DatosTransferencia');
  });

  it('enseña el texto de la API con el recordatorio y ofrece copiarlo o mandarlo por WhatsApp', async () => {
    const ok = await servicio.ofrecer(123);

    expect(ok).toBeTrue();
    expect(alertas[0].header).toBe('Datos de la transferencia');
    expect(alertas[0].message).toContain('Concepto: Cliente 29606 - INS123');
    expect(alertas[0].message).toContain('Administración apunta el cobro');
    const textos = alertas[0].buttons.map((b: any) => b.text);
    expect(textos).toContain('Copiar');
    expect(textos).toContain('WhatsApp');
  });

  it('«Copiar» copia solo el texto para el cliente, sin el recordatorio', async () => {
    const escribir = jasmine.createSpy('writeText').and.returnValue(Promise.resolve());
    spyOnProperty(navigator, 'clipboard', 'get').and.returnValue({ writeText: escribir } as any);
    await servicio.ofrecer(123);

    await alertas[0].buttons.find((b: any) => b.text === 'Copiar').handler();
    await new Promise(r => setTimeout(r, 0));

    expect(escribir).toHaveBeenCalledWith(datos().Texto);
    expect(toasts[0].message).toBe('Datos de la transferencia copiados');
  });

  it('si la API no manda el Texto, se monta con los datos sueltos', () => {
    const texto = DatosTransferenciaInscripcionService.texto(datos({ Texto: '' }) as any);
    expect(texto).toContain('IBAN: ES00 0000');
    expect(texto).toContain('Importe: 100,00 €');
    expect(texto).toContain('Concepto: Cliente 29606 - INS123');
  });

  it('409 (no es una reserva pendiente de pago), 403 y 404: el mensaje de la API', async () => {
    http.get.and.returnValue(throwError(() => ({ status: 409, message: 'La inscripción 123 ya está pagada.' })));
    expect(await servicio.ofrecer(123)).toBeFalse();
    expect(alertas[0].header).toBe('Esta inscripción no está pendiente de pago');
    expect(alertas[0].message).toBe('La inscripción 123 ya está pagada.');

    http.get.and.returnValue(throwError(() => ({ status: 403, message: 'No puede.' })));
    await servicio.ofrecer(123);
    expect(alertas[1].header).toBe('No puede ver los datos de esta inscripción');

    http.get.and.returnValue(throwError(() => ({ status: 404, message: 'No existe.' })));
    await servicio.ofrecer(123);
    expect(alertas[2].header).toBe('No se ha encontrado la inscripción');
  });
});
