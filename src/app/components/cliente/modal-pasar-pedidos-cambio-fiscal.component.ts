import { Component, OnInit } from '@angular/core';
import { AlertController, LoadingController, ModalController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { ErrorHandlerService } from 'src/app/services/error-handler.service';
import { FirebaseAnalytics } from 'src/app/services/firebase-analytics.service';
import {
  FilaPedidoCambioFiscal, PedidoPendienteCambioFiscal, aplicarResultadoPasarPedidos, filasPedidosCambioFiscal, pedidosMarcados,
  textoResumenPasarPedidos
} from 'src/app/models/cambio-fiscal.model';
import { ClienteService } from './cliente.service';

/**
 * NestoApp#300 (gemela de NestoAPI#876): tras el alta de un cliente por cambio de forma fiscal, los pedidos pendientes del
 * cliente anterior, para pasarlos al nuevo. Primero el ensayo (no toca nada): los que no se pueden salen sin casilla y con
 * su motivo; los que cambiarían al recalcular enseñan qué cambia y salen sin marcar. Después se pasan los marcados.
 */
@Component({
  selector: 'modal-pasar-pedidos-cambio-fiscal',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Pedidos del cliente anterior</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cerrar()">Cerrar</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-item lines="none">
        <ion-label class="ion-text-wrap">
          El cliente {{ clienteAnterior }} tiene {{ pedidos.length === 1 ? '1 pedido pendiente' : pedidos.length + ' pedidos pendientes' }}.
          Marque los que quiera pasar al cliente nuevo {{ clienteNuevo }}.
        </ion-label>
      </ion-item>
      <ion-item *ngIf="cargando" lines="none">
        <ion-spinner slot="start" name="crescent"></ion-spinner>
        <ion-label class="ion-text-wrap">Comprobando qué cambiaría en cada pedido…</ion-label>
      </ion-item>
      <ion-item *ngIf="mensaje" lines="none">
        <ion-label class="ion-text-wrap" color="danger">{{ mensaje }}</ion-label>
      </ion-item>

      <ion-list *ngIf="!cargando">
        <ion-item *ngFor="let fila of filas" lines="full">
          <ion-label class="ion-text-wrap">
            <h2>Pedido {{ fila.pedido.Pedido }}<span *ngIf="fila.pedido.Fecha"> · {{ fila.pedido.Fecha | date:'dd/MM/yy' }}</span></h2>
            <p>
              {{ fila.pedido.Total | currency:'EUR' }}<span *ngIf="fila.pedido.Lineas"> · {{ fila.pedido.Lineas }} {{ fila.pedido.Lineas === 1 ? 'línea' : 'líneas' }}</span>
              <span *ngIf="fila.pedido.Contacto"> · contacto {{ fila.pedido.Contacto }}</span>
              <ion-badge *ngIf="fila.pedido.TienePicking" color="warning">Con picking</ion-badge>
              <ion-badge *ngIf="fila.pedido.NotaEntrega" color="medium">Nota de entrega</ion-badge>
            </p>
            <p *ngIf="fila.motivo && !fila.resultado" class="motivo">{{ fila.motivo }}</p>
            <ng-container *ngIf="!fila.resultado">
              <p *ngIf="fila.sePuede && fila.cambios.length === 0">No cambia nada al pasarlo.</p>
              <p *ngIf="fila.cambios.length > 0">Al pasarlo cambiaría:</p>
              <p *ngFor="let cambio of fila.cambios">• {{ cambio }}</p>
              <p *ngFor="let aviso of fila.avisos" class="aviso">{{ aviso }}</p>
            </ng-container>
            <p *ngIf="fila.resultado" [class.motivo]="!fila.pasado"><strong>{{ fila.resultado }}</strong></p>
          </ion-label>
          <ion-checkbox *ngIf="fila.sePuede && !fila.pasado" slot="end" [attr.aria-label]="'Pasar el pedido ' + fila.pedido.Pedido"
            [checked]="fila.marcado" [disabled]="pasando" (ionChange)="fila.marcado = $event.detail.checked"></ion-checkbox>
          <ion-icon *ngIf="fila.pasado" slot="end" name="checkmark-circle" color="success"></ion-icon>
        </ion-item>
      </ion-list>

      <div class="ion-padding" *ngIf="!cargando">
        <ion-button expand="block" [disabled]="pasando || marcados.length === 0" (click)="pasar()">
          {{ marcados.length === 1 ? 'Pasar el pedido marcado' : 'Pasar los ' + marcados.length + ' pedidos marcados' }}
        </ion-button>
        <ion-button expand="block" fill="outline" [disabled]="pasando" (click)="cerrar()">{{ hechos ? 'Terminar' : 'No pasar ninguno' }}</ion-button>
      </div>
    </ion-content>
  `,
  styles: [`.motivo { color: var(--ion-color-danger); } .aviso { color: var(--ion-color-medium); }`],
  standalone: false
})
export class ModalPasarPedidosCambioFiscalComponent implements OnInit {
  empresa = '1';
  clienteAnterior = '';
  clienteNuevo = '';
  /** Los pendientes del anterior (de la previa). */
  pedidos: PedidoPendienteCambioFiscal[] = [];

  public filas: FilaPedidoCambioFiscal[] = [];
  public cargando = false;
  public pasando = false;
  public mensaje = '';
  /** Ya se ha pasado alguno. */
  public hechos = false;

  constructor(
    private modalCtrl: ModalController,
    private servicio: ClienteService,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private errorHandler: ErrorHandlerService,
    private firebaseAnalytics: FirebaseAnalytics
  ) { }

  async ngOnInit(): Promise<void> {
    await this.ensayar();
  }

  get marcados(): number[] {
    return pedidosMarcados(this.filas);
  }

  private peticion(pedidos: number[]) {
    return { Empresa: this.empresa, ClienteAnterior: this.clienteAnterior, ClienteNuevo: this.clienteNuevo, Pedidos: pedidos };
  }

  /** El ensayo: qué pasaría con cada pedido, sin tocar nada. */
  public async ensayar(): Promise<void> {
    const candidatos = (this.pedidos || []).filter(p => p?.SePuedePasar).map(p => +p.Pedido);
    this.mensaje = '';
    if (candidatos.length === 0) {
      this.filas = filasPedidosCambioFiscal(this.pedidos, null);
      return;
    }
    this.cargando = true;
    try {
      const ensayo = await firstValueFrom(this.servicio.pasarPedidosCambioFiscal(this.peticion(candidatos), true));
      this.filas = filasPedidosCambioFiscal(this.pedidos, ensayo);
    } catch (error) {
      // 403 (no es su vendedor), 409 (no es un cambio de forma fiscal, u ocupado)…: el mensaje de la API y ninguna casilla.
      this.filas = filasPedidosCambioFiscal(this.pedidos, null);
      this.mensaje = this.errorHandler.extractErrorMessage(error);
    } finally {
      this.cargando = false;
    }
  }

  public async pasar(): Promise<void> {
    const pedidos = this.marcados;
    if (pedidos.length === 0 || this.pasando) {
      return;
    }
    const confirmar = await this.alertCtrl.create({
      header: pedidos.length === 1 ? '¿Pasar el pedido?' : `¿Pasar los ${pedidos.length} pedidos?`,
      message: `${pedidos.length === 1 ? 'El pedido ' + pedidos[0] + ' pasará' : 'Los pedidos ' + pedidos.join(', ') + ' pasarán'} ` +
        `del cliente ${this.clienteAnterior} al cliente ${this.clienteNuevo}.`,
      buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Sí, pasar', role: 'si' }]
    });
    await confirmar.present();
    const respuesta = await confirmar.onDidDismiss();
    if (respuesta?.role !== 'si') {
      return;
    }
    this.pasando = true;
    const loading = await this.loadingCtrl.create({ message: 'Pasando los pedidos...' });
    await loading.present();
    try {
      const resultado = await firstValueFrom(this.servicio.pasarPedidosCambioFiscal(this.peticion(pedidos), false));
      await loading.dismiss();
      aplicarResultadoPasarPedidos(this.filas, resultado);
      this.hechos = this.hechos || (resultado?.Pedidos || []).some(p => p.Pasado);
      this.firebaseAnalytics.logEvent('cambio_fiscal_pasar_pedidos', { clienteAnterior: this.clienteAnterior, clienteNuevo: this.clienteNuevo, pedidos: pedidos.length });
      const alerta = await this.alertCtrl.create({ header: 'Pedidos del cliente anterior', message: textoResumenPasarPedidos(resultado, this.clienteNuevo), buttons: ['Entendido'] });
      await alerta.present();
    } catch (error) {
      await loading.dismiss();
      const alerta = await this.alertCtrl.create({ header: 'No se han podido pasar los pedidos', message: this.errorHandler.extractErrorMessage(error), buttons: ['Ok'] });
      await alerta.present();
    } finally {
      this.pasando = false;
    }
  }

  public cerrar(): void {
    this.modalCtrl.dismiss({ pasados: this.hechos });
  }
}
