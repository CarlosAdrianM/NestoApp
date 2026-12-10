import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { AvisoCondicionesCampana, PeticionAvisoCondicionesCampana } from 'src/app/models/aviso-condiciones-campana.model';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map, timeout } from 'rxjs/operators';
import { Configuracion } from '../configuracion/configuracion/configuracion.component';
import { LineaPortesServirJunto, ProductoBonificadoConCantidad, ProductosBonificablesResponse, ValidarServirJuntoRequest, ValidarServirJuntoResponse } from '../../models/ganavisiones.model';
import { SolicitudPagoTPV, RespuestaIniciarPago } from '../../models/pago-tpv.model';
import { SugerenciaOferta } from '../../models/sugerencias-ofertas.model';
import { ModoServicioSugerido } from '../../models/modos-servicio.model';
import { ModoFacturacionSugerido } from '../../models/modos-facturacion.model';
import { OpcionesModosPedido } from '../../models/opciones-modos.model';
import { SaldoAFavor } from '../../models/saldo-a-favor.model';
import { ChequeRegaloCliente } from '../../models/cheque-regalo.model';
import { CuponCliente } from '../../models/cupon.model';
import { SustitucionProducto } from '../../models/sustitucion-producto.model';
import { FechaEntregaAgencia } from '../../models/fecha-entrega-agencia.model';
import { AvisoCampanaSoloEnStock } from '../../models/campana-solo-en-stock.model';
import { CampanaSoloEnStockService } from '../../services/campana-solo-en-stock.service';
import { RegaloPrimerPedido } from '../../models/regalo-primer-pedido.model';

/** NestoApp#299: lo que se dice si se intenta enviar un pedido que ya no está en la plantilla (ya enviado o vaciado). */
export const MENSAJE_SIN_PEDIDO_QUE_ENVIAR = 'No hay ningún pedido que enviar. Si acaba de enviarlo, ya está guardado: compruébelo en la lista de pedidos antes de repetirlo.';


@Injectable({
  providedIn: 'root'
})
export class PlantillaVentaService {

  static ngInjectableDef = undefined;

  constructor(private http: HttpClient, private campanaSoloEnStock: CampanaSoloEnStockService) { }

  private _baseUrl: string = Configuracion.API_URL + '/PedidosVenta';

  /** NestoApp#299: sin pedido no se llama a la API; error controlado (antes era un TypeError leyendo de null). */
  private sinPedido(): Observable<never> {
    return throwError(() => new Error(MENSAJE_SIN_PEDIDO_QUE_ENVIAR));
  }

  public crearPedido(pedido: any, saltarValidacion: boolean = false): Observable<any> {
    if (!pedido) {
      return this.sinPedido();
    }
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    // Si se quiere saltar la validación, añadir la propiedad al pedido
    const pedidoAEnviar = saltarValidacion
      ? { ...pedido, CreadoSinPasarValidacion: true }
      : pedido;

    console.log('Crear pedido - saltarValidacion:', saltarValidacion);

    return this.http.post(this._baseUrl, JSON.stringify(pedidoAEnviar), { headers: headers });
  }

  /**
   * NestoApp#275: ¿el pedido que se va a crear lleva productos de una campaña que exige pago al contado y no va al
   * contado? Solo lectura. Si falla (red, API anterior), el llamante crea el pedido sin avisar.
   */
  public avisoCondicionesCampana(peticion: PeticionAvisoCondicionesCampana): Observable<AvisoCondicionesCampana | null> {
    // Con tope: si la API no contesta en 8 s, el pedido se crea sin avisar
    return this.http.post<AvisoCondicionesCampana>(this._baseUrl + '/AvisoCondicionesCampana', peticion).pipe(timeout(8000));
  }

  /**
   * Issue #150 (Nesto#397 Parte 2): trae el pedido YA en forma de plantilla
   * (ConvertidorPedidoAPlantilla en NestoAPI): ofertas colapsadas, regalos Ganavisiones
   * confirmados, ids de línea preservados y flags de picking. Solo pedidos no facturados.
   */
  public cargarPedidoParaPlantilla(empresa: string, numero: number): Observable<any> {
    const url = this._baseUrl + '/ParaPlantilla';
    let params: HttpParams = new HttpParams();
    params = params.append('empresa', empresa);
    params = params.append('numero', numero.toString());

    return this.http.get(url, { params: params });
  }

  /**
   * Issue #150: guarda el pedido en modo edición con PUT (los ids de línea viajan en las
   * líneas y el número en la cabecera). El servidor conserva las líneas en albarán/factura
   * aunque no vengan en el payload y bloquea las líneas con picking modificadas.
   */
  /**
   * NestoApp#293 / NestoAPI#889: ¿el pedido que se va a guardar lleva productos de una campaña «solo en stock» de los
   * que no hay bastante? Solo lectura; nunca lanza (si falla, { HayAviso: false } y se guarda como siempre).
   */
  public avisoCampanaSoloEnStock(pedido: any): Observable<AvisoCampanaSoloEnStock> {
    return this.campanaSoloEnStock.consultar(pedido);
  }

  public modificarPedido(pedido: any, saltarValidacion: boolean = false): Observable<any> {
    if (!pedido) {
      return this.sinPedido();
    }
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    const pedidoAEnviar = saltarValidacion
      ? { ...pedido, CreadoSinPasarValidacion: true }
      : pedido;

    return this.http.put(this._baseUrl, JSON.stringify(pedidoAEnviar), { headers: headers });
  }

  public sePuedeServirPorGlovo(pedido: any): Observable<any> {
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    return this.http.post(this._baseUrl + "/SePuedeServirPorAgencia", JSON.stringify(pedido), { headers: headers });
  }

  /**
   * NestoApp#169 / NestoAPI#457: qué ofertas se podrían aplicar al pedido que se está montando
   * y no se están aplicando. El motor entero vive en el servidor (mismo DTO que se manda a
   * guardar), para que Nesto, NestoApp y la tienda no repitan las reglas.
   */
  public ofertasSugeridas(pedido: any): Observable<SugerenciaOferta[]> {
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    return this.http.post<SugerenciaOferta[]>(this._baseUrl + '/OfertasSugeridas', JSON.stringify(pedido), { headers: headers });
  }

  /**
   * NestoApp#184 / NestoAPI#506: el modo de servicio que el servidor pondría al pedido según el
   * stock real de sus líneas (o el que fuerce el parámetro del usuario). La regla vive entera
   * en el servidor, que es quien ve el stock de todos los almacenes.
   */
  /** NestoApp#215 (NestoAPI#606): qué día se entrega a la agencia el pedido que se está montando. null si falla o la API es vieja. */
  public fechaEntregaAgencia(pedido: any): Observable<FechaEntregaAgencia | null> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<FechaEntregaAgencia>(this._baseUrl + '/FechaEntregaAgencia', JSON.stringify(pedido), { headers }).pipe(
      catchError(() => of(null))
    );
  }

  public modoServicioSugerido(pedido: any): Observable<ModoServicioSugerido> {
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    return this.http.post<ModoServicioSugerido>(this._baseUrl + '/ModoServicioSugerido', JSON.stringify(pedido), { headers: headers });
  }

  /**
   * NestoApp#242 / NestoAPI#688: qué enseñar de los modos del pedido (servicio × facturación × casilla
   * «Servir lo pendiente en cuanto haya stock»). null con una API anterior (404) o si falla: entonces se
   * sigue con ModoFacturacionSugerido como hasta ahora.
   */
  public opcionesModos(pedido: any): Observable<OpcionesModosPedido | null> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<OpcionesModosPedido>(this._baseUrl + '/OpcionesModos', JSON.stringify(pedido), { headers }).pipe(
      map(opciones => opciones?.Facturacion ? opciones : null),
      catchError(() => of(null))
    );
  }

  /** NestoApp#197 / NestoAPI#542: qué modos de facturación se pueden elegir y cuál se propone. */
  public modoFacturacionSugerido(pedido: any): Observable<ModoFacturacionSugerido> {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<ModoFacturacionSugerido>(this._baseUrl + '/ModoFacturacionSugerido', JSON.stringify(pedido), { headers });
  }

  /**
   * NestoApp#206 (Nesto#505): lo que el cliente tiene a su favor. Si falla o la API todavía no lo
   * tiene, null: no se enseña nada y se sigue como siempre.
   */
  public leerSaldoAFavor(cliente: string): Observable<SaldoAFavor | null> {
    const params = new HttpParams().set('cliente', cliente);
    return this.http.get<SaldoAFavor>(Configuracion.API_URL + '/ExtractosCliente/SaldoAFavor', { params }).pipe(
      catchError(() => of(null))
    );
  }

  /** NestoApp#222: el cheque regalo del cliente en una campaña activa; null si no tiene (404) o falla. */
  public leerChequeRegalo(empresa: string, cliente: string): Observable<ChequeRegaloCliente | null> {
    const params = new HttpParams().set('empresa', empresa).set('cliente', cliente);
    return this.http.get<ChequeRegaloCliente>(Configuracion.API_URL + '/ChequesRegalo/Cliente', { params }).pipe(
      catchError(() => of(null))
    );
  }

  /** NestoApp#217 (NestoAPI#613): cupones del cliente. Lista vacía si no tiene, si falla o si la API es anterior (404). */
  public leerCupones(empresa: string, cliente: string): Observable<CuponCliente[]> {
    const url = `${Configuracion.API_URL}/Clientes/${encodeURIComponent(empresa)}/${encodeURIComponent(cliente)}/Cupones`;
    return this.http.get<CuponCliente[]>(url).pipe(
      catchError(() => of([] as CuponCliente[]))
    );
  }

  /**
   * NestoApp#220 (NestoAPI#581): la sustitución que Compras pide avisar ahora al pedir esa cantidad.
   * null si no hay que avisar, si falla, si tarda o si la API es anterior (404): todo sigue como siempre.
   */
  public leerSustitucion(empresa: string, producto: string, cantidad: number): Observable<SustitucionProducto | null> {
    const params = new HttpParams().set('empresa', empresa).set('cantidad', String(cantidad));
    return this.http.get<SustitucionProducto>(Configuracion.API_URL + '/Productos/' + encodeURIComponent(producto) + '/Sustitucion', { params }).pipe(
      timeout(5000),
      catchError(() => of(null))
    );
  }

  /**
   * NestoApp#309 / NestoAPI#912: la propuesta de regalo de bienvenida del primer pedido del cliente. null si no aplica
   * (204), si la API es anterior (404), si tarda o si falla: nunca lanza y nunca enseña un error.
   */
  public regaloPrimerPedido(empresa: string, cliente: string, contacto: string, almacen: string): Observable<RegaloPrimerPedido | null> {
    const params = new HttpParams()
      .set('empresa', (empresa ?? '').toString().trim())
      .set('cliente', (cliente ?? '').toString().trim())
      .set('contacto', (contacto ?? '').toString().trim())
      .set('almacen', (almacen ?? '').toString().trim())
      .set('pedido', '0');
    return this.http.get<RegaloPrimerPedido>(this._baseUrl + '/RegaloPrimerPedido', { params }).pipe(
      timeout(8000),
      map(regalo => regalo ?? null),
      catchError(() => of(null))
    );
  }

  public mandarCobroTarjeta(cobroTarjetaCorreo: string, cobroTarjetaMovil: string, totalPedido: number, numeroPedido: string, cliente: string) {
    const url = Configuracion.API_URL + "/ReclamacionDeuda";
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    const parametro = {
      Cliente: cliente,
      Correo: cobroTarjetaCorreo,
      Movil: cobroTarjetaMovil,
      Importe: totalPedido,
      Asunto: "Pedido " + numeroPedido + " de Nueva Visión",
      TextoSMS: "Este es un mensaje de @COMERCIO@. Puede pagar el pedido " + numeroPedido + " de @IMPORTE@ @MONEDA@ aquí: @URL@"
    }

    const parametroJson = JSON.stringify(parametro);

    return this.http.post(url, parametroJson, { headers: headers });
  }

  /**
   * NestoApp#255 / NestoAPI#723: si el cliente exige el P.O. («Su pedido») en todos sus pedidos. Solo lo trae
   * GET api/Clientes?empresa&cliente&contacto (ClienteDTO.suPedidoObligatorio); con una API anterior o un
   * error, false (la API lo rechazará igual con un 400 claro al grabar).
   */
  public leerSuPedidoObligatorio(empresa: string, cliente: string, contacto: string): Observable<boolean> {
    let params: HttpParams = new HttpParams();
    params = params.append('empresa', empresa);
    params = params.append('cliente', cliente);
    params = params.append('contacto', contacto);
    return this.http.get<any>(Configuracion.API_URL + '/Clientes', { params }).pipe(
      map(r => r?.suPedidoObligatorio === true || r?.SuPedidoObligatorio === true),
      catchError(() => of(false))
    );
  }

  leerCliente(empresa: any, cliente: any, contacto: any): Observable<any> {
    const url = Configuracion.API_URL + "/Clientes/GetClienteCrear";
    let params: HttpParams = new HttpParams();
    params = params.append('empresa', empresa);
    params = params.append('cliente', cliente);
    params = params.append('contacto', contacto);

    return this.http.get(url, { params: params });
  }

  cargarListaPendientes(empresa: any, cliente: any) {
    const url = Configuracion.API_URL + "/PlantillaVentas/PedidosPendientes";
    let params: HttpParams = new HttpParams();
    params = params.append('empresa', empresa);
    params = params.append('clientePendientes', cliente);

    return this.http.get(url, { params: params });
  }

  public unirPedidos(empresa: string, numeroPedidoOriginal: number, pedidoAmpliacion: any, saltarValidacion: boolean = false): Observable<any> {
    if (!pedidoAmpliacion || numeroPedidoOriginal == null) {
      return this.sinPedido();
    }
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');
    const url = Configuracion.API_URL + "/PedidosVenta/UnirPedidos";

    // Issue #156 / NestoAPI#324: al forzar, el flag viaja en la ampliación y el
    // servidor lo propaga al pedido original y al PUT interno de la unión.
    const ampliacionAEnviar = saltarValidacion
      ? { ...pedidoAmpliacion, CreadoSinPasarValidacion: true }
      : pedidoAmpliacion;

    const pedido = {
      "Empresa": empresa,
      "NumeroPedidoOriginal": numeroPedidoOriginal.toString(),
      "PedidoAmpliacion": ampliacionAEnviar
    }

    return this.http.post(url, JSON.stringify(pedido), { headers: headers });
  }

  public calcularFechaEntrega(fecha: Date, ruta: string, almacen: string) {
    const formattedFecha: string = fecha.toISOString();
    const url = Configuracion.API_URL + "/PedidosVenta/FechaAjustada";
    let params: HttpParams = new HttpParams();
    params = params.append('fecha', formattedFecha);
    params = params.append('ruta', ruta);
    params = params.append('almacen', almacen);

    return this.http.get(url, { params: params });
  }

  /**
   * NestoApp#171 / NestoAPI#466: la lista de grupos que generan Ganavisiones vive en el
   * servidor, que es quien valida el pedido al guardarlo. La app la lee en vez de copiarla.
   */
  public cargarGruposBonificables(): Observable<string[]> {
    const url = Configuracion.API_URL + '/Ganavisiones/GruposBonificables';
    return this.http.get<string[]>(url);
  }

  public cargarProductosBonificables(
    empresa: string,
    baseImponibleBonificable: number,
    almacen: string,
    servirJunto: boolean,
    cliente: string
  ): Observable<ProductosBonificablesResponse> {
    const url = Configuracion.API_URL + '/Ganavisiones/ProductosBonificables';
    // Issue #126: incluirBloqueados=true para mostrar también los que aún no se pueden canjear
    // pero faltan pocos euros (el backend ya filtra los sin stock).
    const params = new HttpParams()
      .set('empresa', empresa)
      .set('baseImponibleBonificable', baseImponibleBonificable.toString())
      .set('almacen', almacen)
      .set('servirJunto', servirJunto.toString())
      .set('cliente', cliente)
      .set('incluirBloqueados', 'true');

    return this.http.get<ProductosBonificablesResponse>(url, { params });
  }

  public crearPago(solicitud: SolicitudPagoTPV): Observable<RespuestaIniciarPago> {
    const url = Configuracion.API_URL + '/Pagos';
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post<RespuestaIniciarPago>(url, solicitud, { headers });
  }

  public calcularPortes(input: any): Observable<any> {
    const url = Configuracion.API_URL + '/PedidosVenta/CalcularPortes';
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    return this.http.post(url, JSON.stringify(input), { headers });
  }

  public validarServirJunto(
    almacen: string,
    productosBonificadosConCantidad: ProductoBonificadoConCantidad[],
    lineasPedido: ProductoBonificadoConCantidad[],
    datosPedido?: {
      formaPago?: string;
      plazosPago?: string;
      ccc?: string;
      periodoFacturacion?: string;
      notaEntrega?: boolean;
    },
    lineasParaPortes?: LineaPortesServirJunto[],
    modoServicio?: number
  ): Observable<ValidarServirJuntoResponse> {
    const url = Configuracion.API_URL + '/PedidosVenta/ValidarServirJunto';
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const body: ValidarServirJuntoRequest = {
      Almacen: almacen,
      // NestoApp#174 / NestoAPI#482: para que la denegación nombre el modo elegido.
      ModoServicio: modoServicio,
      ProductosBonificadosConCantidad: productosBonificadosConCantidad,
      LineasPedido: lineasPedido,
      LineasParaPortes: lineasParaPortes,
      FormaPago: datosPedido?.formaPago,
      PlazosPago: datosPedido?.plazosPago,
      CCC: datosPedido?.ccc,
      PeriodoFacturacion: datosPedido?.periodoFacturacion,
      NotaEntrega: datosPedido?.notaEntrega
    };

    return this.http.post<ValidarServirJuntoResponse>(url, body, { headers });
  }

  public crearEtiquetaPendiente(
    empresa: string,
    pedido: number,
    agencia: number,
    retorno: number
  ): Observable<any> {
    const url = Configuracion.API_URL + '/EnviosAgencias/CrearEtiquetaPendiente';
    const headers = new HttpHeaders().set('Content-Type', 'application/json');
    const body = { Empresa: empresa, Pedido: pedido, Agencia: agencia, Retorno: retorno };
    return this.http.post(url, body, { headers });
  }
}
