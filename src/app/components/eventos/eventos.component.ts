import { Component } from '@angular/core';
import { NavController } from '@ionic/angular';
import { Evento, eventosPasados, eventosProximos, plazasLibres, textoAforo, textoFormatoEvento } from 'src/app/models/eventos.model';
import { EventosService } from '../inscribir-evento/eventos.service';
import { FirebaseAnalytics } from 'src/app/services/firebase-analytics.service';

/**
 * NestoApp#268 (gemela de Nesto#619; Sancho, Novedades 1021): los próximos eventos con su fecha, tienda, aforo y
 * apuntados. Al tocar uno se abre su ficha (#247), con los inscritos y «Inscribir». Sin pasar lista ni pagos: eso sigue en Nesto.
 */
@Component({
  selector: 'app-eventos',
  templateUrl: './eventos.component.html',
  styleUrls: ['./eventos.component.scss'],
  standalone: false
})
export class EventosComponent {
  /** Los de la pestaña elegida. */
  public eventos: Evento[] = [];
  /** Sugerencia 1617 (Nesto 09/12/26): «En curso» (de hoy en adelante, como siempre) y «Pasados». Se abre «En curso». */
  public pestana: 'enCurso' | 'pasados' = 'enCurso';
  public enCurso: Evento[] = [];
  public pasados: Evento[] = [];
  public cargando = false;
  public mensaje = '';
  public readonly textoAforo = textoAforo;

  constructor(private servicio: EventosService, private nav: NavController, private firebaseAnalytics: FirebaseAnalytics) { }

  ionViewWillEnter(): void {
    this.cargar();
  }

  public cargar(): void {
    this.cargando = true;
    this.mensaje = '';
    this.servicio.leerEventos('1', false).subscribe({
      next: eventos => {
        this.enCurso = eventosProximos(eventos);
        this.pasados = eventosPasados(eventos);
        this.cargando = false;
        this.pintarPestana();
        this.firebaseAnalytics.logEvent('eventos_abrir', { total: this.enCurso.length });
      },
      error: () => {
        this.cargando = false;
        this.enCurso = [];
        this.pasados = [];
        this.eventos = [];
        this.mensaje = 'No se han podido cargar los eventos. Inténtelo otra vez en un rato.';
      }
    });
  }

  public cambiarPestana(pestana: string): void {
    this.pestana = pestana === 'pasados' ? 'pasados' : 'enCurso';
    this.pintarPestana();
  }

  private pintarPestana(): void {
    this.eventos = this.pestana === 'pasados' ? this.pasados : this.enCurso;
    this.mensaje = this.eventos.length > 0 ? '' : (this.pestana === 'pasados' ? 'No hay eventos pasados.' : 'No hay eventos próximos.');
  }

  public desactivado(evento: Evento): boolean {
    return evento?.Activo === false;
  }

  public textoFormato(evento: Evento): string {
    return textoFormatoEvento(evento?.Formato, evento?.Almacen);
  }

  public completo(evento: Evento): boolean {
    return plazasLibres(evento) === 0;
  }

  public abrir(evento: Evento): void {
    this.nav.navigateForward('evento', { queryParams: { id: evento.Id } });
  }
}
