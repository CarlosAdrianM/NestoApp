import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { OrigenCliente } from 'src/app/models/origen-cliente.model';
import { PasarPedidosCambioFiscalPeticion, PasarPedidosCambioFiscalRespuesta, PreviaCambioFiscal } from 'src/app/models/cambio-fiscal.model';
import { CacheService } from '../../services/cache.service';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Configuracion } from '../configuracion/configuracion/configuracion.component';

@Injectable({
  providedIn: 'root'
})
export class ClienteService {

  private _baseUrl: string = Configuracion.API_URL + '/Clientes';

  constructor(private http: HttpClient, private cache:CacheService) { }

  public validarNif(nif: string, nombre: string): Observable<any> {
    const urlLlamada: string = this._baseUrl+'/ComprobarNifNombre';
    let params: HttpParams = new HttpParams();
    params = params.append('nif', nif);
    params = params.append('nombre', nombre);

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  /** NestoApp#227 / NestoAPI#623: los orígenes de cliente activos (campañas). Con una API anterior o un error, ninguno. */
  leerOrigenes(): Observable<OrigenCliente[]> {
    return this.http.get<OrigenCliente[]>(Configuracion.API_URL + '/Clientes/Origenes').pipe(
      map(origenes => origenes || []),
      catchError(() => of([]))
    );
  }

  validarDatosGenerales(cliente: any): Observable<any> {
    const urlLlamada: string = this._baseUrl+'/ComprobarDatosGenerales';
    let params: HttpParams = new HttpParams();
    params = params.append('direccion', cliente.direccionCalleNumero);
    params = params.append('codigoPostal', cliente.codigoPostal);
    params = params.append('telefono', cliente.telefono);
    // Issue #153 / NestoAPI#306: si la dirección viene del combo de Places, el backend
    // se salta el geocoding de validación (que daba falsos positivos con calles homónimas).
    params = params.append('direccionVerificada', cliente.direccionVerificada ? 'true' : 'false');
    // NestoApp#270 / NestoAPI#821: con la dirección de Google, un CP español que no está en la
    // tabla se da de alta con la población y la provincia que dio Google; hay que mandarlas.
    // El país (ISO, del detalle de Google) decide si se trata como extranjera (NestoAPI#826).
    if (cliente.pais) { params = params.append('pais', cliente.pais); }
    if (cliente.poblacion) { params = params.append('poblacion', cliente.poblacion); }
    if (cliente.provincia) { params = params.append('provincia', cliente.provincia); }
    // NestoApp#286 / NestoAPI#874: el número que se teclea cuando Google dio la calle sin él (cifras o «S/N»);
    // la API lo comprueba con Google y lo devuelve dentro de DireccionFormateada.
    if (cliente.numeroSinDarPorGoogle && cliente.numero && cliente.numero.toString().trim()) {
      params = params.append('numero', cliente.numero.toString().trim());
    }

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );

  }

  /**
   * Issue #152/#153 (NestoAPI#306): autocompletado de direcciones vía proxy de Google Places.
   * El sessionToken (GUID por sesión de tecleo) agrupa las Sugerencias + su Detalle para la
   * facturación de Google. La API key vive solo en el servidor.
   */
  buscarSugerenciasDireccion(texto: string, sessionToken: string): Observable<any> {
    const urlLlamada: string = Configuracion.API_URL + '/Direcciones/Sugerencias';
    let params: HttpParams = new HttpParams();
    params = params.append('texto', texto);
    params = params.append('sessionToken', sessionToken);

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  leerDetalleDireccion(placeId: string, sessionToken: string): Observable<any> {
    const urlLlamada: string = Configuracion.API_URL + '/Direcciones/Detalle';
    let params: HttpParams = new HttpParams();
    params = params.append('placeId', placeId);
    params = params.append('sessionToken', sessionToken);

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  validarDatosPago(datosPago: any): Observable<any> {
    const urlLlamada: string = this._baseUrl+'/ComprobarDatosBanco';
    let params: HttpParams = new HttpParams();
    params = params.append('formaPago', datosPago.formaPago);
    params = params.append('plazosPago', datosPago.plazosPago);
    params = params.append('iban', datosPago.ibanBruto);

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  /**
   * Issue #157 (NestoAPI#327): listado de clientes con NIF incorrecto (Verifactu),
   * ya priorizado por el servidor (los que tienen pedido pendiente primero).
   * Si se pasa `vendedor`, filtra por él; si se omite, el servidor no filtra
   * (para usuarios con permiso de ver clientes de todos los vendedores).
   */
  public getNifIncorrectos(vendedor?: string): Observable<any> {
    const urlLlamada: string = this._baseUrl + '/NifIncorrectos';
    let params: HttpParams = new HttpParams();
    if (vendedor) {
      params = params.append('vendedor', vendedor);
    }

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  /**
   * Issue #157 (NestoAPI#327): corrige el NIF de un cliente. El servidor lo revalida
   * contra la AEAT (VNifV2); si es correcto, lo propaga a todos los contactos y reabre
   * las facturas sin declarar. Si la AEAT lo rechaza, devuelve 400 y no toca nada.
   */
  public corregirNif(cliente: string, nif: string): Observable<any> {
    const urlLlamada: string = this._baseUrl + '/CorregirNif';
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    this.cache.clearGroup("clientes");
    return this.http.post(urlLlamada, JSON.stringify({ Cliente: cliente, Nif: nif }), { headers })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  public crearCliente(cliente: any): Observable<any> {
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    this.cache.clearGroup("clientes");
    return this.http.post(this._baseUrl, JSON.stringify(cliente), { headers: headers });
  }

  /**
   * NestoApp#300 (NestoAPI#876): lo que cambiaría por bloque y los pedidos pendientes del cliente anterior. Solo lectura.
   * 403 si no es su vendedor (ni su jefe de equipo); 409 NO_ES_CAMBIO_FISCAL si no son el mismo cliente con otra forma fiscal.
   */
  public leerPreviaCambioFiscal(empresa: string, clienteAnterior: string, clienteNuevo: string): Observable<PreviaCambioFiscal> {
    const params = new HttpParams()
      .set('empresa', (empresa || Configuracion.EMPRESA_POR_DEFECTO).toString().trim())
      .set('clienteAnterior', (clienteAnterior || '').toString().trim())
      .set('clienteNuevo', (clienteNuevo || '').toString().trim());
    return this.http.get<PreviaCambioFiscal>(this._baseUrl + '/CambioFiscal/Previa', { params });
  }

  /**
   * NestoApp#300 (NestoAPI#876): pasa al cliente nuevo los pedidos pendientes del anterior. Con `ensayo` (lo que hace la
   * API por defecto) no toca nada: dice qué cambiaría en cada uno. Al pasarlos de verdad cambian pedidos y clientes.
   */
  public pasarPedidosCambioFiscal(peticion: PasarPedidosCambioFiscalPeticion, ensayo: boolean): Observable<PasarPedidosCambioFiscalRespuesta> {
    const params = new HttpParams().set('ensayo', ensayo ? 'true' : 'false');
    if (!ensayo) {
      this.cache.clearGroup("clientes");
    }
    return this.http.post<PasarPedidosCambioFiscalRespuesta>(this._baseUrl + '/CambioFiscal/PasarPedidos', peticion, { params });
  }

  leerClienteCrear(empresa: string, cliente: string, contacto: string): Observable<any> {
    const urlLlamada: string = this._baseUrl+'/GetClienteCrear';
    let params: HttpParams = new HttpParams();
    params = params.append('empresa', empresa);
    params = params.append('cliente', cliente);
    params = params.append('contacto', contacto);

    return this.http.get(urlLlamada, { params: params })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  public modificarCliente(cliente: any): Observable<any> {
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    this.cache.clearGroup("clientes");
    return this.http.put(this._baseUrl, JSON.stringify(cliente), { headers: headers });
  }

  /**
   * Issue #168 (NestoAPI#438): copia al contacto recién creado las personas de contacto y los
   * CCC del contacto principal. La lógica entera es del servidor (idempotente: no duplica lo
   * que el destino ya tenga); aquí solo se hace la pregunta y se llama.
   */
  public copiarDatosDelPrincipal(empresa: string, cliente: string, contacto: string): Observable<any> {
    const urlLlamada: string = this._baseUrl + '/CopiarDatosDelPrincipal';
    let headers: any = new HttpHeaders();
    headers = headers.append('Content-Type', 'application/json');

    this.cache.clearGroup("clientes");
    return this.http.post(urlLlamada, JSON.stringify({ Empresa: empresa, Cliente: cliente, Contacto: contacto }), { headers })
      .pipe(
        map(response => this.toCamelCase(response))
      );
  }

  private toCamelCase(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map(item => this.toCamelCase(item));
    } else if (obj !== null && typeof obj === 'object') {
      return Object.keys(obj).reduce((result: any, key: string) => {
        // Convertir la primera letra a minúscula y manejar _ en medio del nombre
        const camelCaseKey = key.charAt(0).toLowerCase() + key.slice(1).replace(/_([a-z])/g, (g) => g[1].toUpperCase());
        result[camelCaseKey] = this.toCamelCase(obj[key]);
        return result;
      }, {});
    }
    return obj;
  }

}
