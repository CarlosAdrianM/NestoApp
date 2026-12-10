import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AlertController, LoadingController, ToastController } from '@ionic/angular';
import { Observable, firstValueFrom } from 'rxjs';
import { Configuracion } from '../components/configuracion/configuracion/configuracion.component';
import { DatosTransferenciaInscripcion } from '../models/eventos.model';
import { ErrorHandlerService } from './error-handler.service';
import { FirebaseAnalytics } from './firebase-analytics.service';

/**
 * NestoApp#301 (gemela de Nesto#649 / NestoAPI#887): «Copiar datos de transferencia» de una inscripción. Pide el texto a la
 * API y lo enseña con «Copiar», «WhatsApp» y, donde el sistema lo tenga, «Compartir». Los 403/404/409, con su mensaje.
 */
@Injectable({ providedIn: 'root' })
export class DatosTransferenciaInscripcionService {
  constructor(
    private http: HttpClient,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private errorHandler: ErrorHandlerService,
    private firebaseAnalytics: FirebaseAnalytics
  ) { }

  public leer(inscripcionId: number): Observable<DatosTransferenciaInscripcion> {
    return this.http.get<DatosTransferenciaInscripcion>(`${Configuracion.API_URL}/Eventos/Inscripciones/${Number(inscripcionId)}/DatosTransferencia`);
  }

  /** Lo que se le manda al cliente: el Texto de la API; si no viniera, se monta con los datos sueltos. */
  public static texto(datos: DatosTransferenciaInscripcion | null | undefined): string {
    const texto = (datos?.Texto || '').trim();
    if (texto || !datos) {
      return texto;
    }
    return [
      datos.Evento ? `Inscripción: ${datos.Evento}` : '',
      datos.Importe ? `Importe: ${Number(datos.Importe).toFixed(2).replace('.', ',')} €` : '',
      datos.Iban ? `IBAN: ${datos.Iban}` : '',
      datos.Titular ? `Beneficiario: ${datos.Titular}` : '',
      datos.Concepto ? `Concepto: ${datos.Concepto}` : ''
    ].filter(l => !!l).join('\n');
  }

  /** El menú de compartir del sistema, si lo hay (en el WebView de Android no suele haberlo). */
  public get hayCompartir(): boolean {
    return typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function';
  }

  /** Pide los datos y ofrece copiarlos o mandarlos. Devuelve true si la API los ha dado. */
  public async ofrecer(inscripcionId: number): Promise<boolean> {
    const loading = await this.loadingCtrl.create({ message: 'Pidiendo los datos de la transferencia...' });
    await loading.present();
    let datos: DatosTransferenciaInscripcion;
    try {
      datos = await firstValueFrom(this.leer(inscripcionId));
      await loading.dismiss();
    } catch (error) {
      await loading.dismiss();
      const status = error?.status ?? error?.statusCode;
      const alerta = await this.alertCtrl.create({
        header: status === 409 ? 'Esta inscripción no está pendiente de pago'
          : status === 403 ? 'No puede ver los datos de esta inscripción'
            : status === 404 ? 'No se ha encontrado la inscripción'
              : 'No se han podido pedir los datos de la transferencia',
        message: this.errorHandler.extractErrorMessage(error),
        buttons: ['Ok']
      });
      await alerta.present();
      return false;
    }
    const texto = DatosTransferenciaInscripcionService.texto(datos);
    if (!texto) {
      const alerta = await this.alertCtrl.create({ header: 'Datos de la transferencia', message: 'El servidor no ha devuelto ningún dato.', buttons: ['Ok'] });
      await alerta.present();
      return false;
    }
    this.firebaseAnalytics.logEvent('evento_datos_transferencia', { inscripcion: inscripcionId });
    const recordatorio = (datos?.Recordatorio || '').trim();
    const buttons: any[] = [
      { text: 'Copiar', handler: () => { this.copiar(texto); } },
      { text: 'WhatsApp', handler: () => { window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_system'); } }
    ];
    if (this.hayCompartir) {
      buttons.push({ text: 'Compartir', handler: () => { this.compartir(texto); } });
    }
    buttons.push({ text: 'Cerrar', role: 'cancel' });
    const alerta = await this.alertCtrl.create({
      header: 'Datos de la transferencia',
      message: texto + (recordatorio ? `\n\n${recordatorio}` : ''),
      cssClass: 'alerta-preformateada',
      buttons
    });
    await alerta.present();
    return true;
  }

  public async copiar(texto: string): Promise<void> {
    let mensaje = 'Datos de la transferencia copiados';
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      mensaje = 'No se han podido copiar los datos';
    }
    const toast = await this.toastCtrl.create({ message: mensaje, duration: 2000 });
    await toast.present();
  }

  private async compartir(texto: string): Promise<void> {
    try {
      await (navigator as any).share({ text: texto });
    } catch (error) {
      // Cancelar el menú no es un error; si de verdad falla, al menos queda copiado.
      if (error?.name !== 'AbortError') {
        await this.copiar(texto);
      }
    }
  }
}
