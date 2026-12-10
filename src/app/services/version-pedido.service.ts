import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Configuracion } from '../components/configuracion/configuracion/configuracion.component';
import { VersionPedido } from '../models/version-pedido.model';

/**
 * NestoApp#296 / NestoAPI#873: la versión del pedido sin leer el pedido, para avisar antes de guardar de que otro lo
 * ha cambiado. Es una ayuda: si falla o la API es anterior, null (el 409 al guardar sigue protegiendo).
 */
@Injectable({
  providedIn: 'root'
})
export class VersionPedidoService {

  constructor(private http: HttpClient) { }

  public leer(empresa: string, numero: number): Observable<VersionPedido | null> {
    const url = `${Configuracion.API_URL}/PedidosVenta/${encodeURIComponent((empresa || '1').trim())}/${numero}/Version`;
    return this.http.get<VersionPedido>(url).pipe(catchError(() => of(null)));
  }
}
