import { of, throwError } from 'rxjs';
import { ModalPasarPedidosCambioFiscalComponent } from './modal-pasar-pedidos-cambio-fiscal.component';

/** NestoApp#300 (NestoAPI#876): pasar al cliente nuevo los pedidos pendientes del anterior, con el ensayo primero. */
describe('ModalPasarPedidosCambioFiscalComponent (#300)', () => {
  let modal: ModalPasarPedidosCambioFiscalComponent;
  let servicio: any;
  let alertas: any[];
  let rolConfirmacion: string;
  let modalCtrl: any;

  const pendientes = () => [
    { Pedido: 931001, Total: 121, SePuedePasar: true },
    { Pedido: 931002, Total: 60, SePuedePasar: true, TienePicking: true },
    { Pedido: 931003, Total: 30, SePuedePasar: false, Motivo: 'Tiene un envío de agencia en curso.' }
  ] as any[];

  beforeEach(() => {
    alertas = [];
    rolConfirmacion = 'si';
    servicio = {
      pasarPedidosCambioFiscal: jasmine.createSpy('pasarPedidosCambioFiscal').and.callFake((peticion: any, ensayo: boolean) => of(ensayo
        ? { Ensayo: true, Pedidos: [{ Pedido: 931001, Pasado: true, Cambios: [] }, { Pedido: 931002, Pasado: false, Mensaje: 'Tiene picking y cambiaría.' }] }
        : { Ensayo: false, Pedidos: peticion.Pedidos.map((p: number) => ({ Pedido: p, Pasado: true })) }))
    };
    const alertCtrl: any = {
      create: (o: any) => { alertas.push(o); return Promise.resolve({ present: () => Promise.resolve(), onDidDismiss: () => Promise.resolve({ role: rolConfirmacion }) }); }
    };
    const loadingCtrl: any = { create: () => Promise.resolve({ present: () => Promise.resolve(), dismiss: () => Promise.resolve() }) };
    modalCtrl = { dismiss: jasmine.createSpy('dismiss') };
    modal = new ModalPasarPedidosCambioFiscalComponent(modalCtrl, servicio, alertCtrl, loadingCtrl,
      { extractErrorMessage: (e: any) => e?.message || 'error' } as any, { logEvent: () => { } } as any);
    modal.empresa = '1';
    modal.clienteAnterior = '37283';
    modal.clienteNuevo = '42178';
    modal.pedidos = pendientes();
  });

  it('al abrir hace el ensayo solo con los que la previa deja pasar, sin tocar nada', async () => {
    await modal.ngOnInit();

    expect(servicio.pasarPedidosCambioFiscal).toHaveBeenCalledOnceWith(
      { Empresa: '1', ClienteAnterior: '37283', ClienteNuevo: '42178', Pedidos: [931001, 931002] }, true);
    expect(modal.filas.map(f => f.sePuede)).toEqual([true, false, false]);
    expect(modal.filas[1].motivo).toBe('Tiene picking y cambiaría.');
    expect(modal.filas[2].motivo).toBe('Tiene un envío de agencia en curso.');
    expect(modal.marcados).toEqual([931001]);
  });

  it('«Pasar» pide confirmación y pasa de verdad solo los marcados', async () => {
    await modal.ngOnInit();

    await modal.pasar();

    expect(alertas[0].header).toBe('¿Pasar el pedido?');
    expect(servicio.pasarPedidosCambioFiscal.calls.mostRecent().args).toEqual(
      [{ Empresa: '1', ClienteAnterior: '37283', ClienteNuevo: '42178', Pedidos: [931001] }, false]);
    expect(modal.filas[0].pasado).toBeTrue();
    expect(modal.hechos).toBeTrue();
    expect(alertas[1].message).toBe('Se ha pasado 1 pedido al cliente 42178.');
    expect(modal.marcados).toEqual([]);
  });

  it('si no confirma, no se pasa nada', async () => {
    await modal.ngOnInit();
    rolConfirmacion = 'cancel';

    await modal.pasar();

    expect(servicio.pasarPedidosCambioFiscal).toHaveBeenCalledTimes(1); // solo el ensayo
    expect(modal.hechos).toBeFalse();
  });

  it('sin ninguno marcado no hace nada', async () => {
    await modal.ngOnInit();
    modal.filas[0].marcado = false;
    await modal.pasar();
    expect(alertas.length).toBe(0);
  });

  it('si el ensayo da 403/409, enseña el mensaje de la API y no deja marcar ninguno', async () => {
    servicio.pasarPedidosCambioFiscal.and.returnValue(throwError(() => ({ status: 403, message: 'Solo puede pasarlos el vendedor del cliente 37283.' })));

    await modal.ngOnInit();

    expect(modal.mensaje).toBe('Solo puede pasarlos el vendedor del cliente 37283.');
    expect(modal.filas.some(f => f.sePuede)).toBeFalse();
  });

  it('si al pasarlos la API falla, lo dice con su mensaje', async () => {
    await modal.ngOnInit();
    servicio.pasarPedidosCambioFiscal.and.returnValue(throwError(() => ({ status: 409, message: 'Otro usuario está pasando estos pedidos.' })));

    await modal.pasar();

    expect(alertas[1].header).toBe('No se han podido pasar los pedidos');
    expect(alertas[1].message).toBe('Otro usuario está pasando estos pedidos.');
    expect(modal.hechos).toBeFalse();
  });

  it('si ninguno se puede pasar, no llama al ensayo', async () => {
    modal.pedidos = [pendientes()[2]];
    await modal.ngOnInit();
    expect(servicio.pasarPedidosCambioFiscal).not.toHaveBeenCalled();
    expect(modal.filas[0].sePuede).toBeFalse();
  });

  it('al cerrar dice si se ha pasado alguno', async () => {
    await modal.ngOnInit();
    await modal.pasar();
    modal.cerrar();
    expect(modalCtrl.dismiss).toHaveBeenCalledWith({ pasados: true });
  });
});
