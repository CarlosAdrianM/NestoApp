import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Usuario } from 'src/app/models/Usuario';
import { Configuracion } from '../configuracion/configuracion/configuracion.component';
import { PdfStorage } from 'src/app/services/pdf-storage.service';

@Injectable({
  providedIn: 'root'
})
export class ListaPedidosVentaService {
  private usuario: any;
  static ngInjectableDef = undefined;

  constructor(
      private http: HttpClient,
      usuario: Usuario,
      private pdfStorage: PdfStorage
  ) {
      this.usuario = usuario;
  }

  private _baseUrl: string = Configuracion.API_URL + '/PedidosVenta';
  
  public cargarLista(mostrarPresupuestos: boolean): Observable<any> {
      let params: HttpParams = new HttpParams();
      if (this.usuario.permitirVerTodosLosPedidos) {
        params = params.append('vendedor', '');
      } else {
        params = params.append('vendedor', this.usuario.vendedor);
      }
      if (mostrarPresupuestos) {
          params = params.append('estado', "-3");
      }

      return this.http.get(this._baseUrl, { params });
  }

  /**
   * Sugerencia 1557: los pedidos (también los ya servidos) de un cliente, por número, nombre o teléfono. A propósito NO lleva
   * vendedor: el alcance lo decide la API con el token (un vendedor, solo los de su cartera y los que creó), y así la app no
   * puede pedir los de otro.
   */
  public buscarEnTodos(texto: string): Observable<any[]> {
      const params = new HttpParams().set('empresa', Configuracion.EMPRESA_POR_DEFECTO).set('texto', (texto || '').trim());
      return this.http.get<any[]>(this._baseUrl + '/Buscar', { params });
  }

  public async descargarPedido(empresa: string, pedido: number, mostrarImagenes: boolean = false): Promise<string> {
      const url = Configuracion.API_URL + "/Facturas?empresa=" + empresa.trim() + "&numeroFactura=" + pedido.toString().trim() + "&mostrarImagenes=" + mostrarImagenes;
      const nombreArchivo = pedido.toString().trim() + '.pdf';
      const blob = await this.http.get(url, { responseType: 'blob' }).toPromise();
      return this.pdfStorage.savePdfBlob(blob, nombreArchivo);
   }
}
