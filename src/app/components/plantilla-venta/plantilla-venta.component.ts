import { ChangeDetectorRef, Component, ViewChild, ElementRef, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, RouterStateSnapshot } from '@angular/router';
import { FirebaseAnalytics } from 'src/app/services/firebase-analytics.service';
import { ActionSheetController, AlertController, LoadingController, ModalController, NavController, ToastController } from '@ionic/angular';
import { firstValueFrom, Observable } from 'rxjs';
import { Usuario } from 'src/app/models/Usuario';
import { Events } from 'src/app/services/events.service';
import { IDeactivatableComponent } from 'src/app/utils/ideactivatable-component';
import { Configuracion } from '../configuracion/configuracion/configuracion.component';
import { PedidoVentaComponent } from '../pedido-venta/pedido-venta.component';
import { PedidoVentaService } from '../pedido-venta/pedido-venta.service';
import { SelectorClientesComponent } from '../selector-clientes/selector-clientes.component';
import { SelectorPlantillaVentaComponent } from '../selector-plantilla-venta/selector-plantilla-venta.component';
import { MENSAJE_SIN_PEDIDO_QUE_ENVIAR, PlantillaVentaService } from './plantilla-venta.service';
import { DescuentosGrabadosLinea, LineaAlCargar, camposGrabadosParaGuardar, descuentoAMostrar, fotoDeLinea, leerDescuentosGrabados } from 'src/app/models/descuentos-grabados-plantilla.model';
import { RegaloPrimerPedido, hayRegaloPrimerPedido, textoRegaloAnadido } from 'src/app/models/regalo-primer-pedido.model';
import { SelectorFormasPagoComponent } from '../selector-formas-pago/selector-formas-pago.component';
import { ErrorHandlerService } from 'src/app/services/error-handler.service';
import { ApiErrorCode, ProcessedApiError } from 'src/app/models/api-error.model';
import { RegaloSeleccionado } from '../selector-regalos/selector-regalos.component';
import { BorradorPlantillaVentaService } from 'src/app/services/borrador-plantilla-venta.service';
import { BorradorPlantillaVenta, BorradorMetadata, LineaPlantillaVenta, LineaRegalo } from 'src/app/models/borrador-plantilla-venta.model';
import { ModalListaBorradoresComponent } from './modal-lista-borradores.component';
import { GRUPOS_BONIFICABLES_POR_DEFECTO, ValidarServirJuntoResponse } from 'src/app/models/ganavisiones.model';
import { SugerenciasProductosService } from 'src/app/services/sugerencias-productos.service';
import { Keyboard } from 'src/app/services/keyboard.service';
import { SugerenciaProducto } from 'src/app/models/sugerencias-productos.model';
import { DatosSugerenciasProductos, EstadoSugerenciasProductos } from './sugerencias-productos/estado-sugerencias-productos';
import { SugerenciasProductosComponent } from './sugerencias-productos/sugerencias-productos.component';
import { CuponCliente, cuponesUsables, esLineaCupon } from 'src/app/models/cupon.model';
import { textoAvisosEnlacePago, pedidoRelacionadoDelEnlace } from 'src/app/models/pago-tpv.model';
import { muestrasPorEncimaDeAlgete, saleDeAlgetePorRuta, textoMuestrasAlgete } from 'src/app/models/muestras-ruta.model';
import { conAvisoTodoJunto, lineasQueImpidenSalirDeTodoJunto, textoNoSeHanQuitado, textoOfrecerQuitarLineas, textoSeQuedaEnTodoJunto } from 'src/app/models/servir-junto.model';
import { SolicitudCambioModoService } from 'src/app/services/solicitud-cambio-modo.service';
import {
  LISTA_MODOS_FACTURACION, MODOS_FACTURACION, AVISO_TODO_AHORA, ModoFacturacionSugerido, ModoFacturacionPermitido,
  modoFacturacionDerivado, esModoFacturacionPermitido, huellaModoFacturacion, selectorFacturacionBloqueado
} from 'src/app/models/modos-facturacion.model';
import { FechaEntregaAgencia, detallePorLinea, textoFechaEntregaAgencia } from 'src/app/models/fecha-entrega-agencia.model';
import { textoAvisosPedido } from 'src/app/models/avisos-pedido.model';
import { textoPedidoMinimoCupon } from 'src/app/models/cupon.model';
import { SustitucionProducto, preguntaSustitucion } from 'src/app/models/sustitucion-producto.model';
import { ChequeRegaloCliente, baseComputableCheque, esLineaChequeRegalo, faltaParaMinimoCheque, restaChequeRegaloBaseBonificable } from 'src/app/models/cheque-regalo.model';
import { OpcionesModosPedido, TEXTO_SERVIR_PENDIENTE_AL_HABER_STOCK, casillaServirPendienteVisible, facturacionVisible, servirPendienteParaGuardar } from 'src/app/models/opciones-modos.model';
import { conConfirmacionFechaLejana, leerFechaEntregaLejana } from 'src/app/models/fecha-entrega-lejana.model';
import { AvisoCondicionesCampana, hayQueAvisarCondicionesCampana, peticionAvisoCondicionesCampana } from 'src/app/models/aviso-condiciones-campana.model';
import {
  AvisoCampanaSoloEnStock, EleccionCampanaSoloEnStock, TITULO_CAMPANA_SOLO_EN_STOCK, cambioQueImportaAlStockDeCampana,
  hayQuePreguntarCampanaSoloEnStock, textoPreguntaCampanaSoloEnStock
} from 'src/app/models/campana-solo-en-stock.model';
import {
  LONGITUD_MAXIMA_TEXTO_AUTORIZACION, MENSAJE_YA_SOLICITADA, PREGUNTA_COMENTARIO_AUTORIZACION, TITULO_PEDIDO_NO_VALIDO, TITULO_PEDIR_AUTORIZACION,
  esYaSolicitada, falloTextoAutorizacion, mensajeErrorAutorizacion, textoAutorizacionPedida, textoOfrecerAutorizacion
} from 'src/app/models/autorizacion-pedido.model';
import { AutorizacionesPedidoService } from 'src/app/services/autorizaciones-pedido.service';
import { TEXTO_PORTES_RECOGE_EN_TIENDA, almacenObligaARecoger, almacenPermiteRecoger, esRutaDeRecogida, recogeEnTiendaEfectivo, recogeEnTiendaParaGuardar } from 'src/app/models/recoge-en-tienda.model';
import { AVISO_CURSO_PREPAGO, AVISO_FORMACION_APARTE, EventoCurso, ModalidadEventoCurso, esLineaCurso, esLineaFormacion, sinLineasCurso, textoPedidosCreados, textoPreguntaCorreoCursos } from 'src/app/models/eventos.model';
import { EventosService } from '../inscribir-evento/eventos.service';
import { PagoAPlazosService } from 'src/app/services/pago-a-plazos.service';
import { ModalElegirCursoComponent } from './modal-elegir-curso.component';
import { SaldoAFavor, importeEnlacePago, textoMovimientoAFavor, textoSaldoAFavorAplicado, hayPendienteDePago, formatearEuros } from 'src/app/models/saldo-a-favor.model';
import { LISTA_MODOS_SERVICIO, MODOS_SERVICIO, esEntregaUnica, esTodoJunto, modoEfectivo, parsearModoPorDefecto, ModoServicioSugerido, ModoServicioPermitido, esModoPermitido, leerModoServicioNoPermitido, leerModoConPicking, modosDesdePermitidos, nombreModo, esRetenido, origenModoServicio, textoMotivoModoServicio, listaModosServicioOfrecidos, explicacionJuntoConLoPendiente } from 'src/app/models/modos-servicio.model';
import { SugerenciaOferta, esAccionable, esAmpliarCantidadCombinada, esAnadirRegaloCombinada, esDescuentoEscalonado, resumenSugerencias } from '../../models/sugerencias-ofertas.model';
import { Parametros } from 'src/app/services/parametros.service';
import { AGENCIA_LA_ELIGE_EL_COMPARADOR } from '../pedido-venta/pedido-venta.service';

import {
  leerProductosRepetidos, leerPedidoSinLineas, preguntaPedidoSinLineas, seHaBorradoAlGuardar, mensajePedidoBorradoAlGuardar,
  leerInscripcionesAlGuardar, TITULO_PRODUCTO_REPETIDO, TEXTO_ANADIR_REPETIDO, TITULO_PEDIDO_SIN_LINEAS, SI_QUEDA_SIN_LINEAS_BORRAR
} from 'src/app/models/guardado-pedido.model';

/** NestoApp#311 / #310: lo que el vendedor ya ha contestado en ESTE guardado del pedido en edición (viaja en sus reintentos). */
interface ConfirmacionesModificacion {
  repetidos?: boolean;
  borrar?: boolean;
  anularInscripciones?: boolean;
}

@Component({
    selector: 'app-plantilla-venta',
    templateUrl: './plantilla-venta.component.html',
    styleUrls: ['./plantilla-venta.component.scss'],
    standalone: false
})
export class PlantillaVentaComponent implements IDeactivatableComponent, OnInit, AfterViewInit, OnDestroy  {
  /** NestoApp#235 (Nesto#537): productos que el vendedor puede ofrecer al cliente. */
  public sugerenciasProductos: EstadoSugerenciasProductos;
  private ultimoClienteAbierto: string = "";

  constructor(
    private usuario: Usuario,
    private servicio: PlantillaVentaService,
    private events: Events,
    private nav: NavController,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private ref: ChangeDetectorRef,
    private firebaseAnalytics: FirebaseAnalytics,
    private errorHandler: ErrorHandlerService,
    private actionSheetCtrl: ActionSheetController,
    private modalCtrl: ModalController,
    private borradorService: BorradorPlantillaVentaService,
    private pedidoVentaService: PedidoVentaService,
    private route: ActivatedRoute,
    private parametros: Parametros,
    private solicitudCambioModo: SolicitudCambioModoService,
    servicioSugerenciasProductos: SugerenciasProductosService,
    private keyboard: Keyboard,
    private eventosService: EventosService,
    private pagoAPlazos: PagoAPlazosService,
    private autorizacionesPedido: AutorizacionesPedidoService,
    private toastCtrl: ToastController
    ) {
      this.sugerenciasProductos = new EstadoSugerenciasProductos(servicioSugerenciasProductos, () => this.datosSugerenciasProductos());
      this.almacen = this.usuario.almacen;
      // NestoApp#174: el parámetro de usuario ModoServicioPorDefecto permite excepciones al 3.
      this.parametros.leer('ModoServicioPorDefecto').subscribe(
          data => { this.modoServicioParametro = parsearModoPorDefecto(data); },
          () => { this.modoServicioParametro = MODOS_SERVICIO.POR_DEFECTO; }
      );
      this.events.subscribe('clienteModificado', (clienteModificado: any) => {
          this.clienteSeleccionado = clienteModificado;
          this.cargarProductos(clienteModificado);
      });
      events.subscribe('carritoModificado', () => {
          if (this.swiper && this.swiper.activeIndex === this.indexSlideResumen) {
            this._selectorPlantillaVenta.cargarResumen();
          }
          this.sugerenciasProductos.programar(); // NestoApp#235
      });
      // Issue #183: aquí había un subscribeWithPriority de depuración que no encadenaba
      // (sin processNextHandler), no se desuscribía y, al estar en el constructor, dejaba el
      // botón atrás de Android anulado en TODA la app. El atrás lo gestiona el
      // ion-router-outlet; lo que haya que decidir al salir va en canDeactivate().
  }

  /** Issue #183: destinos que forman parte del propio flujo de meter el pedido. */
  private static readonly RUTAS_INTERNAS = ['/selector-plantilla-venta-detalle', '/cliente'];

  /**
   * Issue #183: decide por el estado real del carrito, no por qué se pulsó para salir. Antes
   * dependía de una bandera que solo levantaba la flecha de arriba a la izquierda, así que
   * salir por el atrás de Android (o por un gesto) perdía el pedido sin preguntar.
   */
  canDeactivate(nextState?: RouterStateSnapshot): Observable<boolean> | Promise<boolean> | boolean {
    // Issue #183: entrar al detalle de un producto (decenas de veces por pedido) o a rellenar
    // la ficha del cliente también desactiva esta ruta, y ahí no se está saliendo del pedido.
    if (nextState && PlantillaVentaComponent.RUTAS_INTERNAS.some(ruta => nextState.url.startsWith(ruta))) {
      return true;
    }
    const hayProductos = this._selectorPlantillaVenta && this._selectorPlantillaVenta.hayAlgunProducto();

    if (!hayProductos) {
      return true;
    }

    // Mostrar ActionSheet con 3 opciones (Issue #77)
    return new Promise(async (resolve) => {
      const actionSheet = await this.actionSheetCtrl.create({
        header: 'El pedido tiene productos',
        subHeader: 'Seleccione una opción:',
        buttons: [
          {
            text: 'Guardar y salir',
            icon: 'save-outline',
            handler: async () => {
              await this.guardarBorradorAutomatico();
              this.firebaseAnalytics.logEvent('plantilla_venta_guardar_y_salir', {});
              resolve(true);
              return true;
            }
          },
          {
            text: 'Salir sin guardar',
            icon: 'exit-outline',
            role: 'destructive',
            handler: () => {
              this.firebaseAnalytics.logEvent('plantilla_venta_salir_sin_guardar', {});
              resolve(true);
              return true;
            }
          },
          {
            text: 'Cancelar',
            icon: 'close-outline',
            role: 'cancel',
            handler: () => {
              this.firebaseAnalytics.logEvent('plantilla_venta_cancelar_salida', {});
              resolve(false);
              return false;
            }
          }
        ]
      });
      await actionSheet.present();
    });
  }

  @ViewChild ('slider') sliderRef: ElementRef;
  @ViewChild('inputCliente') mySelectorCliente;

  private get swiper(): any {
    return this.sliderRef?.nativeElement?.swiper;
  }

  ngAfterViewInit() {
    const swiperEl = this.sliderRef.nativeElement;
    swiperEl.addEventListener('swiperslidechangetransitionstart', () => this.avanzar());
    swiperEl.addEventListener('swiperslidechangetransitionend', () => this.haAvanzado());
  }

  // ========================================
  // Issue #150: modificar un pedido existente con la plantilla (Nesto#397 Parte 2).
  // ========================================
  // Nº del pedido en edición (null = alta normal). Cuando está fijado, guardar hace PUT.
  public pedidoEnEdicionNumero: number | null = null;
  /** NestoApp#191: el modo del pedido en edición tal como está en la BD. */
  private modoServicioGuardadoEdicion: number | null = null;
  // Meta por producto para reconstruir el PUT: ids de línea de LinPedidoVta y flags de picking.
  // NestoApp#302: además, lo grabado en la línea (precio y descuentos de línea y de producto) y lo que la plantilla
  // enseñaba al cargarla, para que una línea sin tocar viaje con sus descuentos tal cual.
  private edicionMetaLineas = new Map<string, {
    idLineaPago: number; idLineaOferta: number | null; pagoTienePicking: boolean; ofertaTienePicking: boolean;
    grabado?: DescuentosGrabadosLinea | null; alCargar?: LineaAlCargar | null;
  }>();
  private edicionMetaRegalos = new Map<string, { idLinea: number; tienePicking: boolean }>();
  // NestoAPI#303: líneas en albarán/factura que no se cargan (solo para avisar al usuario).
  public lineasEnAlbaranOFactura = 0;

  public async ngOnInit() {
    /*
    this.fechaMinima = (await this.ajustarFechaEntrega(this.hoySinHora)).toISOString().substring(0, 10);
    this.fechaEntrega = this.fechaMinima;
    */
   await this.calcularFechaMinima();

    this.cargarGruposBonificables();

    // Issue #150: si llegamos con empresa+numero, cargamos ese pedido en modo edición.
    const qp = this.route.snapshot.queryParams;
    if (qp && qp.empresa && qp.numero) {
      await this.cargarPedidoParaEdicion(qp.empresa, +qp.numero);
    }
  }
  

  ionViewDidLoad() {
      if (this.usuario != undefined && this.usuario.nombre != undefined) {
          console.log("El usuario es " + this.usuario.nombre);
      } else {
          console.log("El usuario no está cargado");
          this.nav.pop();
      }
  }

  ionViewWillEnter() {
      console.log("Refrescamos...");
      this.ref.detectChanges();
  }

  
  ionViewDidEnter() {
    if (this.swiper) {
      const val = this.swiper.activeIndex;
      if (val === 0) {
          this.swiper.allowSlideNext = false;
          setTimeout(() => {
              this.mySelectorCliente.setFocus();
          }, 0);
      } else if (val === 1) {
          setTimeout(() => {
              this._selectorPlantillaVenta.setFocus();
          }, 0);
      }
    }
  }
    
  private _clienteSeleccionado: any;
  get clienteSeleccionado(): any {
      return this._clienteSeleccionado;
  }
  set clienteSeleccionado(value: any) {
      if (value && !value.cifNif) {
          if (this.ultimoClienteAbierto == value.cliente) {
              this.mostrarAlertaRellenar(value);
          } else {
              this.ultimoClienteAbierto = value.cliente;
              this.nav.navigateForward('cliente', {queryParams: { 
                  empresa: value.empresa, 
                  cliente: value.cliente,
                  contacto: value.contacto
              }})    
          }
      } else {
          this._clienteSeleccionado = value;
          this.cargarChequeRegalo(value); // NestoApp#222
          this.cargarCupones(value); // NestoApp#217
          this.cargarSuPedidoObligatorio(value); // NestoApp#255
      }
  }
  private _pedidoPendienteSeleccionado: number;
  get pedidoPendienteSeleccionado(): number {
      return this._pedidoPendienteSeleccionado;
  }
  set pedidoPendienteSeleccionado(value: number){
      if (value) {
          this.textoBotonCrearPedido = "Ampliar en el Pedido " + value.toString();
      } else {
          this.textoBotonCrearPedido = "Crear Pedido"
      }
      this._pedidoPendienteSeleccionado = value;
  }
  public productosResumen: any[];
  
  private async mostrarAlertaRellenar(value: any) {
    const alert = await this.alertCtrl.create({
      header: 'Faltan datos',
      message: 'A este cliente le faltan datos. Si continuas es ' +
        'posible que no puedas finalizar el pedido. Elige entre rellenar los ' +
        'datos que faltan o continuar con el pedido.',
      buttons: [
        {
          text: 'Rellenar',
          role: 'cancel',
          handler: () => {
            this.firebaseAnalytics.logEvent("plantilla_venta_rellenar_cliente", {cliente: value.cliente, contacto: value.contacto});
            this.nav.navigateForward('cliente', {
              queryParams: {
                empresa: value.empresa,
                cliente: value.cliente,
                contacto: value.contacto
              }
            });
          }
        },
        {
          text: 'Continuar',
          handler: () => {
            this._clienteSeleccionado = value;
            this.cargarChequeRegalo(value); // NestoApp#222
            this.cargarCupones(value); // NestoApp#217
            this.cargarSuPedidoObligatorio(value); // NestoApp#255
            this.cargarProductos(this.clienteSeleccionado);
          }
        }
      ]
    });
    await alert.present();
  }
  
  private _almacen: any;
  get almacen(): any {
    return this._almacen;
  }
  set almacen(value: any){
    if (this._almacen != value){
        this._almacen = value;
        this.calcularFechaMinima();
    }
  }  

  // NestoApp#174 / NestoAPI#482: modo de servicio elegido (1..4). Null = nadie ha tocado el
  // selector; el getter modoServicio deriva entonces del servirJunto o del por defecto.
  private modoServicioSeleccionado: number | null = null;
  /** NestoApp#184: si el vendedor ha elegido modo a mano, la sugerencia del servidor no le pisa. */
  private modoServicioElegidoPorUsuario: boolean = false;
  /** NestoApp#269: modo que traía un borrador antiguo (sin modoServicioElegidoPorUsuario). Si la
   * sugerencia del servidor difiere, se trata como elección del vendedor en vez de pisarlo en silencio. */
  private modoServicioDeBorradorSinOrigen: number | null = null;
  /** Por qué el servidor sugiere ese modo (se enseña junto al selector). */
  public motivoModoServicio: string = '';
  /** Respaldo mientras el servidor no ha contestado (parámetro de usuario, si lo hay). */
  private modoServicioParametro: number = MODOS_SERVICIO.POR_DEFECTO;
  /** NestoApp#184: lo último que calculó NestoAPI para este pedido. */
  private modoServicioSugeridoServidor: number | null = null;
  /** NestoApp#250: el modo lo puso una corrección (#187) o un rechazo al grabar (#518), no el vendedor ni la sugerencia. */
  private modoServicioCorregido: boolean = false;
  /** NestoApp#245: motivoModoServicio es la recomendación del servidor (y no un aviso de otra cosa). */
  private motivoEsRecomendacion: boolean = false;

  /**
   * NestoApp#245 (novedad 731): la frase gris bajo «Entrega». Si lo elegido no es lo que recomienda el
   * servidor, lo dice: «Recomendado: «modo». motivo»; si coincide, solo el motivo.
   */
  public get textoMotivoModoServicio(): string {
      if (!this.motivoEsRecomendacion) {
          return this.motivoModoServicio;
      }
      return textoMotivoModoServicio(this.modoServicio, this.modoServicioSugeridoServidor, this.motivoModoServicio);
  }

  /** NestoApp#254: el pedido en edición está retenido (modo 5): el selector se enseña deshabilitado. */
  public get estaRetenido(): boolean {
      return esRetenido(this.modoServicio);
  }
  /** NestoApp#187 / NestoAPI#518: qué modos tienen sentido para el pedido. Null = sin respuesta: todos. */
  private modosServicio: ModoServicioPermitido[] | null = null;

  public esModoServicioPermitido(modo: number): boolean {
      return esModoPermitido(this.modosServicio, modo);
  }

  /** Los modos que no se pueden elegir, con el motivo que da el servidor (se enseñan bajo el selector). */
  public get modosServicioNoPermitidos(): ModoServicioPermitido[] {
      return (this.modosServicio || []).filter(m => !m.Permitido);
  }

  /**
   * NestoApp#184 / NestoAPI#506: el modo con el que nace el pedido lo decide el servidor, que es
   * quien ve el stock de todos los almacenes (y quien aplica el parámetro ModoServicioPorDefecto
   * del usuario). Hasta que conteste se enseña el respaldo local. El vendedor puede cambiarlo.
   */
  public get modoServicioPorDefecto(): number {
      return this.modoServicioSugeridoServidor ?? this.modoServicioParametro;
  }
  public readonly listaModosServicio = LISTA_MODOS_SERVICIO;

  /** NestoApp#287: con «Junto con lo pendiente del cliente» (modo 6) elegido, con qué se va a juntar. */
  public get explicacionJuntoConLoPendiente(): string {
      return explicacionJuntoConLoPendiente(this.modosServicio, this.modoServicio);
  }

  // ========================================
  // NestoApp#197 / NestoAPI#542: modo de facturación (sustituye al toggle «Mantener junto»).
  // El modo vive en el pedido: el mantenerJunto de la ficha es solo el punto de partida y nunca
  // se escribe en ella (el objeto de la dirección es una copia en memoria).
  // ========================================
  public readonly listaModosFacturacion = LISTA_MODOS_FACTURACION;
  public readonly avisoTodoAhora = AVISO_TODO_AHORA;
  /** Lo último que contestó la API (null = sin respuesta: se deja elegir todo). */
  public sugerenciaFacturacion: ModoFacturacionSugerido | null = null;
  /** Elección del vendedor (o de un borrador). Null = no lo ha tocado: se manda null a la API. */
  private modoFacturacionSeleccionado: number | null = null;
  /** El modo guardado del pedido en edición, hasta que conteste la sugerencia. */
  private modoFacturacionEdicion: number | null = null;
  private huellaFacturacion = '';

  get modoFacturacion(): number {
      return this.modoFacturacionSeleccionado ?? this.sugerenciaFacturacion?.Modo ??
          modoFacturacionDerivado(this.modoFacturacionEdicion, !!this.direccionSeleccionada?.mantenerJunto);
  }

  get selectorFacturacionBloqueado(): boolean {
      return selectorFacturacionBloqueado(this.sugerenciaFacturacion);
  }

  public esModoFacturacionPermitido(modo: number): boolean {
      return esModoFacturacionPermitido(this.sugerenciaFacturacion?.Modos, modo);
  }

  get modosFacturacionNoPermitidos(): ModoFacturacionPermitido[] {
      if (this.selectorFacturacionBloqueado) {
          return [];
      }
      return (this.sugerenciaFacturacion?.Modos || []).filter(m => !m.Permitido);
  }

  public cambiarModoFacturacion(nuevo: number): void {
      if (!nuevo || nuevo === this.modoFacturacion) {
          return;
      }
      this.modoFacturacionSeleccionado = nuevo;
      this.sincronizarMantenerJunto(nuevo);
      this.cargarFechaEntregaAgencia(); // NestoApp#215
      // NestoApp#242: la casilla «Servir lo pendiente…» depende del modo de facturación; solo con la API nueva.
      if (this.opcionesModos) {
          this.pedirModoFacturacionSugerido(true);
      }
  }

  /** Modo y mantenerJunto siempre coherentes: un mantenerJunto discordante gana en la API y pone el 2. */
  private sincronizarMantenerJunto(modo: number): void {
      if (this.direccionSeleccionada) {
          this.direccionSeleccionada.mantenerJunto = modo === MODOS_FACTURACION.AL_COMPLETAR;
      }
  }

  /** Solo los campos de los que depende la sugerencia (no hace falta montar el pedido entero). */
  private consultaModoFacturacion(): any {
      if (!this.clienteSeleccionado || !this.direccionSeleccionada) {
          return null;
      }
      return {
          empresa: this.clienteSeleccionado.empresa?.trim() ?? null,
          numero: this.pedidoEnEdicionNumero ?? 0,
          cliente: this.clienteSeleccionado.cliente?.trim() ?? null,
          contacto: this.direccionSeleccionada.contacto,
          contactoCobro: this.clienteSeleccionado.contacto?.trim() ?? null,
          formaPago: this.extraerCodigoFormaPago() || null,
          // NestoApp#241: con recibo, el CCC también decide (como la forma de pago).
          ccc: this.extraerCodigoFormaPago() === 'RCB' ? (this.direccionSeleccionada.ccc ?? null) : null,
          plazosPago: this.extraerCodigoPlazosPago().trim() || null,
          periodoFacturacion: this.direccionSeleccionada.periodoFacturacion,
          notaEntrega: false,
          mantenerJunto: !!this.direccionSeleccionada.mantenerJunto,
          modoFacturacion: this.modoFacturacionSeleccionado,
          // NestoApp#242: con «Todo junto» la API oculta el selector de facturación.
          modoServicio: this.modoServicio,
          servirJunto: esTodoJunto(this.modoServicio),
          Lineas: []
      };
  }

  // ---- NestoApp#242 / NestoAPI#688: opciones de modos y «Servir lo pendiente en cuanto haya stock» ----

  /** Lo último que contestó OpcionesModos; null con una API anterior (entonces todo como siempre). */
  public opcionesModos: OpcionesModosPedido | null = null;
  /** El valor de la casilla en pantalla (el de la API mientras no se toque). */
  public servirPendienteAlHaberStock: boolean = false;
  private servirPendienteTocado: boolean = false;
  public readonly textoServirPendiente = TEXTO_SERVIR_PENDIENTE_AL_HABER_STOCK;

  get facturacionVisible(): boolean {
      return facturacionVisible(this.opcionesModos);
  }

  get motivoFacturacionOculta(): string {
      return this.facturacionVisible ? '' : (this.opcionesModos?.Facturacion?.MotivoOculta || '');
  }

  get casillaServirPendienteVisible(): boolean {
      return casillaServirPendienteVisible(this.opcionesModos);
  }

  public cambiarServirPendiente(valor: boolean): void {
      this.servirPendienteAlHaberStock = !!valor;
      this.servirPendienteTocado = true;
  }

  private aplicarOpcionesModos(opciones: OpcionesModosPedido): void {
      this.opcionesModos = opciones;
      if (!this.servirPendienteTocado && opciones.ServirPendienteAlHaberStock) {
          this.servirPendienteAlHaberStock = opciones.ServirPendienteAlHaberStock.Valor;
      }
  }

  /**
   * Se pide al elegir o cambiar la dirección, al cambiar los plazos y tras un error al guardar. La
   * huella evita repetirla si no ha cambiado nada de lo que la decide (añadir líneas no cuenta).
   */
  public pedirModoFacturacionSugerido(forzar: boolean = false): void {
      const consulta = this.consultaModoFacturacion();
      if (!consulta) {
          return;
      }
      const huella = huellaModoFacturacion(consulta);
      if (!forzar && huella === this.huellaFacturacion) {
          return;
      }
      this.huellaFacturacion = huella;
      const aplicarSugerencia = (sugerencia: ModoFacturacionSugerido) => {
          if (!sugerencia || !sugerencia.Modo) {
              return;
          }
          this.sugerenciaFacturacion = sugerencia;
          if (this.modoFacturacionSeleccionado !== null && !this.esModoFacturacionPermitido(this.modoFacturacionSeleccionado)) {
              // Lo elegido ya no vale (han cambiado los plazos o la forma de pago, #241): manda la sugerencia.
              this.modoFacturacionSeleccionado = null;
          }
          if (this.modoFacturacionSeleccionado === null) {
              this.sincronizarMantenerJunto(sugerencia.Modo);
          }
      };
      // NestoApp#242: OpcionesModos trae la misma sugerencia más si se enseña el selector y la casilla.
      // Con una API anterior (null) se pregunta como siempre.
      this.servicio.opcionesModos(consulta).subscribe((opciones: OpcionesModosPedido | null) => {
          if (opciones) {
              this.aplicarOpcionesModos(opciones);
              aplicarSugerencia(opciones.Facturacion);
              return;
          }
          this.servicio.modoFacturacionSugerido(consulta).subscribe(
              aplicarSugerencia,
              error => {
                  // Es una ayuda: sin ella se deja elegir y la API tiene la última palabra al guardar.
                  this.huellaFacturacion = '';
                  console.log('No se ha podido calcular el modo de facturación sugerido', error);
              }
          );
      });
  }

  private _direccionSeleccionada: any;
  /** NestoApp#230: cliente/contacto con el que se fijó el modo de servicio. */
  private claveDireccionModo: string | null = null;
  private claveDireccion(direccion: any): string {
      return `${this.clienteSeleccionado?.cliente?.toString().trim() ?? ''}/${direccion?.contacto?.toString().trim() ?? ''}`;
  }
  get direccionSeleccionada(): any {
      return this._direccionSeleccionada;
  }
  set direccionSeleccionada(value: any) {
      // Verificar si la dirección está cambiando ANTES de actualizar _direccionSeleccionada.
      // NestoApp#230: se compara con el último cliente/contacto que fijó el modo, no con la
      // instancia actual: un null intermedio (reentrada, recarga del selector) no es un cambio.
      const claveAnterior = this.claveDireccionModo ??
          (this._direccionSeleccionada ? this.claveDireccion(this._direccionSeleccionada) : null);
      const clave = value ? this.claveDireccion(value) : null;
      const direccionCambiando = clave !== claveAnterior;
      const modoAnterior = this.modoServicio;
      const habiaElegidoModo = this.modoServicioElegidoPorUsuario;

      this._direccionSeleccionada = value;
      // Un null de paso conserva la clave: si luego vuelve el mismo contacto, no es un cambio.
      this.claveDireccionModo = value ? clave : claveAnterior;
      if (value) {
          // NestoApp#174: el pedido nace en el modo de servicio por defecto y NO se arrastra
          // el servirJunto de la ficha (una referencia agotada dejaba pedidos «todo junto»
          // sin servir nunca). Al restaurar borrador manda lo guardado (o su bool si es viejo).
          if (this.borradorEnRestauracion) {
              this.modoServicioSeleccionado = this.borradorEnRestauracion.modoServicio ??
                  modoEfectivo(null, !!this.borradorEnRestauracion.servirJunto);
              value.servirJunto = esTodoJunto(this.modoServicioSeleccionado);
          } else if (direccionCambiando && !this.contactoParaRestaurar) {
              this.modoServicioSeleccionado = this.modoServicioPorDefecto;
              value.servirJunto = esTodoJunto(this.modoServicioPorDefecto);
              // NestoApp#230: cambiar de contacto de verdad recalcula, pero nunca en silencio.
              this.modoServicioElegidoPorUsuario = false;
              if (habiaElegidoModo && modoAnterior !== this.modoServicioPorDefecto) {
                  this.avisarCambioModoElegido(`Has cambiado la dirección de entrega: el modo de entrega vuelve a ` +
                      `«${nombreModo(this.modoServicioPorDefecto)}» (habías elegido «${nombreModo(modoAnterior)}»). Revísalo antes de guardar.`);
              }
              // NestoApp#197: con otra dirección se vuelve a partir de su mantenerJunto y de la sugerencia.
              this.modoFacturacionSeleccionado = null;
              this.sugerenciaFacturacion = null;
          } else if (this.modoServicioSeleccionado !== null) {
              // Restauración tardía o re-selección: conservar el modo que ya había.
              value.servirJunto = esTodoJunto(this.modoServicioSeleccionado);
          }
          // Si estamos restaurando un borrador, usar los valores del borrador
          if (this.borradorEnRestauracion) {
              this.formaPago = this.borradorEnRestauracion.formaPago || value.formaPago;
              this.plazosPago = this.borradorEnRestauracion.plazosPago || value.plazosPago;
              // Si esta es la dirección correcta del borrador, limpiar contactoParaRestaurar
              if (this.contactoParaRestaurar && value.contacto?.toString().trim() === this.contactoParaRestaurar.trim()) {
                  this.contactoParaRestaurar = '';
              }
          } else {
              // Verificar si esta es la dirección correcta del borrador (restauración tardía)
              const esRestauracionTardia = this.contactoParaRestaurar &&
                  value.contacto?.toString().trim() === this.contactoParaRestaurar.trim();

              if (esRestauracionTardia) {
                  // La dirección correcta del borrador finalmente se seleccionó
                  // Usar valores protegidos en lugar de los de la dirección
                  if (this.formaPagoProtegida) {
                      this.formaPago = this.formaPagoProtegida;
                  }
                  if (this.plazosPagoProtegido) {
                      this.plazosPago = this.plazosPagoProtegido;
                  }
                  this.contactoParaRestaurar = '';
              } else if (direccionCambiando && !this.formaPagoProtegida && !this.plazosPagoProtegido) {
                  // El usuario cambió de dirección manualmente (sin valores protegidos)
                  if (this.timeoutRestauracionId) {
                      clearTimeout(this.timeoutRestauracionId);
                      this.timeoutRestauracionId = null;
                  }
                  this.contactoParaRestaurar = '';
                  this.formaPago = value.formaPago;
                  this.plazosPago = value.plazosPago;
              } else if (direccionCambiando) {
                  // Dirección cambiando pero hay valores protegidos
                  // Usar valores de la dirección temporalmente, pero mantener protegidos
                  this.formaPago = value.formaPago;
                  this.plazosPago = value.plazosPago;
              } else {
                  // Misma dirección (re-seleccionada durante navegación)
                  // Usar valores protegidos si existen
                  if (this.formaPagoProtegida) {
                      this.formaPago = this.formaPagoProtegida;
                  }
                  if (this.plazosPagoProtegido) {
                      this.plazosPago = this.plazosPagoProtegido;
                  }
              }
          }
          this.cargarCorreoYMovilTarjeta();
          this.calcularFechaMinima();
          this.pedirModoFacturacionSugerido();
          // Si estamos restaurando, restaurar la fecha del borrador después de calcularFechaMinima
          if (this.borradorEnRestauracion && this.borradorEnRestauracion.fechaEntrega) {
              this.fechaEntrega = this.borradorEnRestauracion.fechaEntrega;
          }
      }
  }
  get textoFacturacionElectronica(): string {
      if (!this.direccionSeleccionada) {
              return ""
      }
      if (this.direccionSeleccionada.tieneFacturacionElectronica) {
          return "Este contacto tiene la facturación electrónica activada"
      }
      if (this.direccionSeleccionada.tieneCorreoElectronico) {
          return "Este contacto tiene correo electrónico, pero NO tiene la facturación electrónica activada"
      }
      return "Recuerde pedir un correo electrónico al cliente para poder activar la facturación electrónica"
  }
  private hoy: Date = new Date();
  private hoySinHora: Date = new Date(this.hoy.getFullYear(), this.hoy.getMonth(), this.hoy.getDate(), 0, 0, 0, 0);
  public fechaMinima;
  public fechaEntrega;
  private iva: string;
  public formaPago: any;
  public plazosPago: any;
  public esPresupuesto: boolean = false;
  public suPedido: string = '';
  /** NestoApp#255 / NestoAPI#723: el cliente exige el P.O. en todos sus pedidos (la API rechaza con 400 si falta). */
  public suPedidoObligatorio: boolean = false;
  private clienteSuPedidoObligatorio: string | null = null;
  /** NestoApp#257 / NestoAPI#753: lo que contestó el vendedor a «¿le mandamos el correo de los cursos?»; null = no se ha preguntado. */
  private enviarCorreoCursos: boolean | null = null;
  /** NestoApp#266: el detalle por producto de la fecha de entrega, plegado hasta que se pide. */
  public verDetalleFechaEntrega: boolean = false;
  public recogerProducto: boolean = false;
  public respuestaGlovo: any;
  public sePuedeServirPorGlovo: boolean = false;
  public sePodriaServirConGlovoEnPrepago: boolean = false;
  public direccionFormateada: string;
  public costeGlovo: number;
  public servirPorGlovo: boolean;

  // ---- NestoApp#205 / NestoAPI#571: «Recoge en tienda» ----
  /** Lo que ha marcado el vendedor (solo cuenta en Algete; en Alcobendas y Reina se recoge siempre). */
  private recogeEnTiendaMarcado = false;

  /** Solo en los almacenes que son tienda de recogida y si no va por Glovo. */
  get recogeEnTiendaVisible(): boolean {
    return almacenPermiteRecoger(this.almacen) && !this.servirPorGlovo;
  }

  /** Alcobendas y Reina: marcado y sin poder desmarcarlo. */
  get recogeEnTiendaFijo(): boolean {
    return almacenObligaARecoger(this.almacen);
  }

  get recogeEnTienda(): boolean {
    return this.recogeEnTiendaVisible && recogeEnTiendaEfectivo(this.almacen, this.recogeEnTiendaMarcado);
  }

  /** Al cambiarlo se recalculan los portes: si recoge, el resumen no enseña portes ni comisión. */
  public cambiarRecogeEnTienda(valor: boolean): void {
    if (this.recogeEnTiendaFijo || !!valor === this.recogeEnTiendaMarcado) {
      return;
    }
    this.recogeEnTiendaMarcado = !!valor;
    this.firebaseAnalytics.logEvent('plantilla_venta_recoge_en_tienda', { recoge: this.recogeEnTiendaMarcado });
    this.calcularPortes();
  }

  /** Lo que viaja en el pedido: null (no tocar) si en este almacén no se ofrece o si va por Glovo. */
  private recogeEnTiendaParaGuardar(): boolean | null {
    return this.recogeEnTiendaVisible ? recogeEnTiendaParaGuardar(this.almacen, this.recogeEnTiendaMarcado) : null;
  }
  public indexActivo: number;
  public textoBotonCrearPedido: string = "Crear Pedido";
  public listaPedidosPendientes: any;
  public totalPedidoPlazosPago: number;
  public almacenEntregaUrgente: string;

  // Portes
  public resultadoPortes: any = null; // Resultado cacheado de la API
  public textoPortes: string = '';
  public portesGratis: boolean = false;

  // Comisión contra reembolso
  public noCobrarComisionReembolso: boolean = false;

  // Ganavisiones / Regalos
  public regalosSeleccionados: RegaloSeleccionado[] = [];
  // NestoApp#171: la lista la manda el servidor (GET api/Ganavisiones/GruposBonificables);
  // esto es solo el valor de reserva hasta que responde.
  private gruposBonificables: string[] = [...GRUPOS_BONIFICABLES_POR_DEFECTO];
  private productosBonificablesCount: number = -1; // -1 = no verificado aún

  // Borradores (Issue #77) - nombres como Nesto
  private borradorEnRestauracion: BorradorPlantillaVenta | null = null;
  // Issue #173: borrador cargado explícitamente (onCargarBorrador), para ofrecer borrarlo al
  // crear el pedido. borradorEnRestauracion no sirve: se limpia al aplicar las líneas.
  private borradorOrigen: BorradorPlantillaVenta | null = null;
  private borradorRestauradoEnProductos: boolean = false;
  public listaBorradores: BorradorMetadata[] = [];
  public contactoParaRestaurar: string = ''; // Para preseleccionar dirección al cargar borrador
  // Valores protegidos del borrador (para ignorar eventos de selectores)
  private formaPagoProtegida: string | null = null;
  private plazosPagoProtegido: string | null = null;
  private timeoutRestauracionId: any = null; // Para cancelar setTimeout si el usuario cambia dirección

  /**
   * NestoApp#171: los grupos que generan Ganavisiones los decide el servidor. Si la llamada
   * falla se sigue con el valor de reserva: como mucho la app ofrece regalos que el servidor
   * rechazará al guardar, que es lo que pasaba antes de leerla.
   */
  private cargarGruposBonificables(): void {
    this.servicio.cargarGruposBonificables().subscribe({
      next: grupos => {
        if (grupos && grupos.length) {
          this.gruposBonificables = grupos.map(g => g.trim().toUpperCase());
        }
      },
      error: error => console.warn('No se han podido cargar los grupos bonificables', error)
    });
  }

  get baseImponibleBonificable(): number {
    if (!this.productosResumen) return 0;
    const suma = sinLineasCurso(this.productosResumen) // NestoApp#244: los cursos no generan Ganavisiones
      .filter(p => p.grupo && this.gruposBonificables.includes(p.grupo.trim().toUpperCase()))
      .reduce((sum, p) => {
        const base = p.cantidad * p.precio * (1 - p.descuento);
        // Issue #127: la unidad de oferta personalizada también aporta a la base bonificable.
        const baseOferta = p.personalizarOferta
          ? (+p.cantidadOferta) * (+p.precioOferta || 0) * (1 - (+p.descuentoOferta || 0))
          : 0;
        return sum + base + baseOferta;
      }, 0);
    // NestoApp#243 / NestoAPI#593 (pedido 929066): la línea del cheque (grupo COS, en negativo) también
    // cuenta al grabar; aquí solo se añade al guardar, así que se resta ya para no enseñar 71 donde la API da 66.
    return Math.max(0, suma - restaChequeRegaloBaseBonificable(this.chequeRegalo, this.usarChequeRegalo, this.puedeUsarChequeRegalo));
  }

  /**
   * NestoApp#243: marcar o quitar el cheque cambia la base bonificable: se comprueba que los regalos
   * elegidos sigan cabiendo (avisa y limpia si no) y qué productos bonificables quedan.
   */
  public async cambiarUsarChequeRegalo(valor: boolean): Promise<void> {
    this.usarChequeRegalo = !!valor;
    try {
      await this.validarRegalosSeleccionados();
      await this.verificarProductosBonificables();
    } catch (error) {
      console.error('Error comprobando los regalos al cambiar el cheque regalo:', error);
    }
  }

  get ganavisionesDisponibles(): number {
    return Math.floor(this.baseImponibleBonificable / 10);
  }

  get ganavisionesUsadosPorRegalos(): number {
    return this.regalosSeleccionados.reduce((sum, r) => sum + (r.producto.Ganavisiones * r.cantidad), 0);
  }

  get hayGanavisionesDisponibles(): boolean {
    // Mostrar slide si:
    // 1. Hay ganavisiones disponibles Y hay productos bonificables, O
    // 2. Hay regalos ya seleccionados (para que el usuario pueda verlos/quitarlos)
    const hayPuntos = this.ganavisionesDisponibles > 0;
    const hayProductos = this.productosBonificablesCount > 0;
    const hayRegalosSeleccionados = this.regalosSeleccionados.length > 0;

    return (hayPuntos && hayProductos) || hayRegalosSeleccionados;
  }

  public onProductosBonificablesCargados(count: number): void {
    this.productosBonificablesCount = count;
    // Forzar actualización del slider por si cambia la visibilidad
    if (this.swiper) {
      setTimeout(() => this.swiper.update(), 100);
    }
  }

  // Offset para calcular índices de slides después de regalos
  // Si la slide de regalos está visible, las slides posteriores se desplazan +1
  get offsetRegalos(): number {
    return (this.hayGanavisionesDisponibles && this.productosResumen) ? 1 : 0;
  }

  private async validarRegalosSeleccionados(): Promise<void> {
    if (this.regalosSeleccionados.length === 0) return;

    const ganavisionesUsados = this.ganavisionesUsadosPorRegalos;
    const ganavisionesDisponibles = this.ganavisionesDisponibles;

    if (ganavisionesUsados > ganavisionesDisponibles) {
      // Los regalos seleccionados exceden los disponibles, limpiar selección
      this.regalosSeleccionados = [];

      const mensaje = ganavisionesDisponibles === 0
        ? 'Ya no tienes Ganavisiones disponibles. Se han eliminado los regalos seleccionados.'
        : `Solo tienes ${ganavisionesDisponibles} Ganavisiones disponibles, pero habías seleccionado regalos por ${ganavisionesUsados}. Se ha limpiado la selección.`;

      const alert = await this.alertCtrl.create({
        header: 'Regalos actualizados',
        message: mensaje,
        buttons: ['Ok']
      });
      await alert.present();
    }
  }

  private async verificarProductosBonificables(): Promise<void> {
    // Si no hay puntos de ganavisiones, no hace falta verificar productos
    if (this.ganavisionesDisponibles === 0) {
      this.productosBonificablesCount = 0;
      return;
    }

    // Llamar a la API para verificar si hay productos bonificables
    return new Promise((resolve) => {
      this.servicio.cargarProductosBonificables(
        this.clienteSeleccionado.empresa,
        this.baseImponibleBonificable,
        this.almacen,
        this.servirJuntoParaRegalos,
        this.clienteSeleccionado.cliente
      ).subscribe(
        (response) => {
          this.productosBonificablesCount = response.Productos.length;
          resolve();
        },
        (error) => {
          console.error('Error verificando productos bonificables:', error);
          this.productosBonificablesCount = 0;
          resolve();
        }
      );
    });
  }

  // Índices de slides (considerando que regalos es condicional)
  get indexSlideResumen(): number { return 2; }
  get indexSlideRegalos(): number { return 3; } // Solo existe si hayGanavisionesDisponibles
  get indexSlideDireccion(): number { return 3 + this.offsetRegalos; }
  get indexSlidePago(): number { return 4 + this.offsetRegalos; }

  // NestoApp#174: a portes, bonificables y muestras les importa si el pedido acaba en una
  // entrega única (modos 1 y 4), no el bool antiguo. El nombre se conserva por el contrato
  // con selector-plantilla-venta y selector-regalos.
  get servirJuntoParaRegalos(): boolean {
    return esEntregaUnica(this.modoServicio);
  }

  /**
   * NestoApp#174 / NestoAPI#482: el modo que rige (espejo de Nesto#476). servirJunto marcado
   * SIEMPRE es «todo junto»; desmarcado, manda el modo parcial elegido o el 2. Sin dirección
   * todavía, se enseña el por defecto: es con lo que nacerá el pedido.
   */
  get modoServicio(): number {
    if (this.direccionSeleccionada?.servirJunto) {
      return MODOS_SERVICIO.TODO_JUNTO;
    }
    if (this.modoServicioSeleccionado !== null && !esTodoJunto(this.modoServicioSeleccionado)) {
      return this.modoServicioSeleccionado;
    }
    if (!this.direccionSeleccionada) {
      return this.modoServicioPorDefecto;
    }
    return MODOS_SERVICIO.SEGUN_VAYA_ENTRANDO;
  }

  /**
   * @param elegidoPorUsuario false cuando lo aplica la sugerencia del servidor (NestoApp#184):
   * el modo cambia igual y se valida igual, pero no cuenta como elección del vendedor.
   */
  public cambiarModoServicio(nuevo: number, elegidoPorUsuario: boolean = true): void {
    const anterior = this.modoServicio;
    // NestoApp#254: retenido no se cambia desde la plantilla (la API lo rechaza): primero «Liberar» en el pedido.
    if (this.estaRetenido || esRetenido(nuevo)) {
      return;
    }
    if (elegidoPorUsuario) {
      // NestoApp#184: a partir de aquí manda el vendedor, no la sugerencia del servidor.
      // NestoApp#230: también si elige el modo que ya se veía (antes no contaba y la siguiente
      // sugerencia se lo cambiaba sin avisar).
      this.modoServicioElegidoPorUsuario = true;
      this.modoServicioCorregido = false; // NestoApp#250
    }
    if (anterior === nuevo) {
      return;
    }
    this.modoServicioSeleccionado = nuevo;
    if (this.direccionSeleccionada) {
      this.direccionSeleccionada.servirJunto = esTodoJunto(nuevo);
    }
    // Issue #122: con el modo cambia qué líneas cuentan para la base de portes.
    this.recalcularPortesTrasServirJunto();
    // Pasar de más a menos restrictivo (salir de «todo junto») pasa por las mismas reglas
    // que el desmarcado de antes; entre modos parciales y hacia el 1, libre.
    if (esTodoJunto(anterior) && !esTodoJunto(nuevo)) {
      this.validarSalidaDeTodoJunto(nuevo, !elegidoPorUsuario);
    }
    this.cargarFechaEntregaAgencia(); // NestoApp#215
    this.pedirModoFacturacionSugerido(); // NestoApp#242: con «Todo junto» la facturación se oculta
  }

  /**
   * NestoApp#230: el selector es una hoja de acciones propia porque ion-select no avisa cuando se
   * elige el valor que ya tiene, y elegir el modo que se ve también es una elección del vendedor.
   */
  public async elegirModoServicio(): Promise<void> {
    if (this.estaRetenido) {
      // NestoApp#254: el 5 solo lo quita «Liberar» (en el pedido), nunca el selector.
      const aviso = await this.alertCtrl.create({
        header: 'Pedido retenido',
        message: 'El pedido está retenido hasta nuevo aviso. Libérelo con «Liberar» desde el pedido antes de cambiar el modo de entrega.',
        buttons: ['Ok']
      });
      await aviso.present();
      return;
    }
    const actual = this.modoServicio;
    const hoja = await this.actionSheetCtrl.create({
      header: 'Entrega',
      buttons: [
        // NestoApp#287: el 6 solo cuando la API lo ofrece (el cliente tiene algo pendiente con lo que juntarse).
        ...listaModosServicioOfrecidos(this.modosServicio, actual).map(modo => ({
          text: (modo.codigo === actual ? '✓ ' : '') + modo.nombre,
          disabled: !this.esModoServicioPermitido(modo.codigo),
          handler: () => { this.cambiarModoServicio(modo.codigo); }
        })),
        { text: 'Cancelar', role: 'cancel' }
      ]
    });
    await hoja.present();
  }

  public get nombreModoServicio(): string {
    return nombreModo(this.modoServicio);
  }

  /** NestoApp#230: si el modo que eligió el vendedor cambia, se le dice con una alerta, no solo bajo el selector. */
  private avisarCambioModoElegido(mensaje: string): void {
    this.alertCtrl.create({ header: 'Modo de entrega', message: mensaje, buttons: ['Ok'] })
      .then(alerta => alerta.present())
      .catch(error => console.log('No se ha podido avisar del cambio de modo', error));
  }

  /** Vuelve a «Todo junto» cuando el servidor o el usuario no aceptan salir de él. */
  private revertirATodoJunto(): void {
    this.modoServicioSeleccionado = MODOS_SERVICIO.TODO_JUNTO;
    if (this.direccionSeleccionada) {
      this.direccionSeleccionada.servirJunto = true;
    }
    this.cargarFechaEntregaAgencia(); // NestoApp#215
  }

  // NestoApp#215 (NestoAPI#606): qué día entregamos el pedido a la agencia. Se recalcula al llegar
  // al resumen y al cambiar el modo de servicio, el de facturación o la dirección.
  public fechaEntregaAgencia: FechaEntregaAgencia | null = null;
  private peticionFechaEntregaAgencia = 0;

  public cargarFechaEntregaAgencia(): void {
    const pedido = this.productosResumen ? this.prepararPedido() : null;
    const peticion = ++this.peticionFechaEntregaAgencia;
    if (!pedido) {
      this.fechaEntregaAgencia = null;
      return;
    }
    this.servicio.fechaEntregaAgencia(pedido).subscribe(fecha => {
      if (peticion === this.peticionFechaEntregaAgencia) {
        this.fechaEntregaAgencia = fecha;
      }
    });
  }

  get textoFechaEntregaAgencia(): string {
    return textoFechaEntregaAgencia(this.fechaEntregaAgencia);
  }

  /** NestoApp#266 (Nesto#599) / #207: por qué cada producto no sale directamente de Algete. [] con una API vieja. */
  get detalleFechaEntregaAgencia(): string[] {
    return detallePorLinea(this.fechaEntregaAgencia);
  }

  /**
   * @param automatico true cuando el cambio lo hace el recálculo del modo sugerido (NestoApp#185):
   * nadie lo ha pedido, así que no se sacan alertas ni confirmaciones. Si el servidor no deja salir
   * de «Todo junto», se queda ahí y se explica en el texto bajo el selector.
   */
  private validarSalidaDeTodoJunto(nuevoModo: number, automatico: boolean = false): void {
      this.pedirValidacionServirJunto(nuevoModo).subscribe(
        async (response) => {
          if (!response.PuedeDesmarcar) {
            if (automatico) {
              // No se puede: revertir a «Todo junto» y explicarlo bajo el selector (el servidor ya nombra el modo)
              this.revertirATodoJunto();
              this.motivoModoServicio = response.Mensaje || 'Se mantiene «Todo junto»: hay productos de regalo que requieren servir todo junto.';
              this.motivoEsRecomendacion = false; // NestoApp#245: es un aviso, no la recomendación
              this.recalcularPortesTrasServirJunto();
              return;
            }
            await this.ofrecerQuitarLineasQueImpiden(nuevoModo, response);
            return;
          }
          await this.confirmarSalidaDeTodoJunto(response, automatico);
        },
        async (error) => {
          console.error('Error validando ServirJunto:', error);
          // Si el servidor falla revertimos al estado seguro (todo junto)
          // y recalculamos para que la UI quede coherente.
          this.revertirATodoJunto();
          this.recalcularPortesTrasServirJunto();
        }
      );
  }

  /** @param excluir productos que no se mandan (los que el vendedor ha aceptado quitar, #232). */
  private pedirValidacionServirJunto(nuevoModo: number, excluir: string[] = []): Observable<ValidarServirJuntoResponse> {
      const quitados = new Set(excluir.map(p => (p ?? '').toString().trim()));
      // NestoApp#244: los cursos van en un pedido aparte y no cuentan para el modo de servicio ni los portes.
      const lineas = sinLineasCurso(this.productosResumen)
        .filter(l => l.producto && l.cantidad > 0 && !quitados.has(l.producto.toString().trim()));

      const productosBonificadosConCantidad = this.regalosSeleccionados.map(r => ({
        ProductoId: r.producto.ProductoId,
        Cantidad: r.cantidad
      }));

      const lineasPedido = lineas.map(l => ({ ProductoId: l.producto, Cantidad: l.cantidad }));

      // Issue #122 / NestoAPI#211: líneas de producto para que el backend calcule la base de
      // portes que quedaría al desmarcar servir junto (excluyendo las líneas sobre pedido).
      const almacenLineas = this.servirPorGlovo ? this.almacenEntregaUrgente : this.almacen;
      const lineasParaPortes = lineas.map(l => ({
          ProductoId: l.producto,
          Almacen: almacenLineas,
          Estado: l.estado,
          Cantidad: +l.cantidad,
          BaseImponible: (+l.cantidad) * (+l.precio) * (1 - (+l.descuento || 0))
        }));

      const formaPago = this.extraerCodigoFormaPago();
      const plazosPago = this.extraerCodigoPlazosPago();
      const datosPedido = {
        formaPago,
        plazosPago,
        ccc: formaPago === 'RCB' ? this.direccionSeleccionada.ccc : null,
        periodoFacturacion: this.direccionSeleccionada.periodoFacturacion,
        notaEntrega: false
      };

      return this.servicio.validarServirJunto(this.almacen, productosBonificadosConCantidad, lineasPedido, datosPedido, lineasParaPortes, nuevoModo);
  }

  /**
   * NestoApp#232 (Nesto#527): la API no deja salir de «Todo junto» por líneas que no pueden quedarse
   * pendientes (muestras sin stock). Si están todas en el pedido, se ofrece quitarlas; si no, o si el
   * vendedor no quiere, se dice que el pedido se queda en «Todo junto» (antes se revertía sin más).
   */
  private async ofrecerQuitarLineasQueImpiden(nuevoModo: number, response: ValidarServirJuntoResponse): Promise<void> {
      const nombre = nombreModo(nuevoModo);
      const aQuitar = lineasQueImpidenSalirDeTodoJunto(response.ProductosProblematicos, this.productosResumen, l => l.producto);
      const quedarseEnTodoJunto = async (mensaje: string | null) => {
        this.revertirATodoJunto();
        this.motivoModoServicio = textoSeQuedaEnTodoJunto(nombre);
        this.motivoEsRecomendacion = false; // NestoApp#245
        if (mensaje) {
          const alert = await this.alertCtrl.create({ header: 'No se puede cambiar el modo', message: mensaje, buttons: ['Ok'] });
          await alert.present();
        }
        this.recalcularPortesTrasServirJunto();
      };

      if (!aQuitar) {
        await quedarseEnTodoJunto(conAvisoTodoJunto(response.Mensaje));
        return;
      }

      const pregunta = await this.alertCtrl.create({
        header: 'Modo de servicio',
        message: textoOfrecerQuitarLineas(nombre, aQuitar.map(l => `${(l.producto ?? '').toString().trim()} ${l.texto || ''}`.trim())),
        buttons: [
          { text: 'No', role: 'cancel' },
          { text: 'Sí, quitarlas', role: 'confirm' }
        ]
      });
      await pregunta.present();
      const { role } = await pregunta.onDidDismiss();
      if (role !== 'confirm') {
        await quedarseEnTodoJunto(null);
        return;
      }

      const productos = aQuitar.map(l => l.producto);
      const sinEllas = await firstValueFrom(this.pedirValidacionServirJunto(nuevoModo, productos)).catch(() => null);
      if (!sinEllas?.PuedeDesmarcar) {
        await quedarseEnTodoJunto(textoNoSeHanQuitado(nombre, sinEllas?.Mensaje ?? response.Mensaje));
        return;
      }
      await this.confirmarSalidaDeTodoJunto(sinEllas, false, productos);
  }

  /**
   * @param productosAQuitar #232: las líneas que el vendedor ha aceptado quitar. Solo se quitan si
   * acepta también los avisos (si los cancela, vuelve a «Todo junto» con el pedido intacto).
   */
  private async confirmarSalidaDeTodoJunto(response: ValidarServirJuntoResponse, automatico: boolean, productosAQuitar: string[] = []): Promise<void> {
          // Avisos no-bloqueantes al salir de todo junto: comisión contra reembolso (NestoAPI#187)
          // y aparición de portes por líneas sobre pedido (NestoAPI#211). Se muestran juntos
          // en una sola confirmación; si el usuario cancela, se revierte el cambio de modo.
          const baseConServirJunto = this._selectorPlantillaVenta?.baseImponibleParaPortes || 0;
          const umbral = this.resultadoPortes?.ImporteMinimoPedidoSinPortes;
          const avisoPortes = PlantillaVentaComponent.construirAvisoPortesAlDesmarcar(
            response.BaseImponibleSinServirJunto, baseConServirJunto, umbral
          );
          const avisos: string[] = [];
          if (response.Aviso) avisos.push(response.Aviso);
          if (avisoPortes) avisos.push(avisoPortes);

          let cancelado = false;
          // NestoApp#185: en el recálculo automático los avisos no se preguntan (no lo ha pedido nadie).
          if (avisos.length > 0 && !automatico) {
            const confirm = await this.alertCtrl.create({
              header: 'Modo de entrega',
              message: avisos.join('\n\n'),
              buttons: [
                { text: 'Cancelar', role: 'cancel' },
                { text: 'Continuar', role: 'confirm' }
              ]
            });
            await confirm.present();
            const { role } = await confirm.onDidDismiss();
            if (role === 'cancel') {
              cancelado = true;
              this.revertirATodoJunto();
            }
          }
          if (!cancelado && productosAQuitar.length > 0 && this._selectorPlantillaVenta) {
            productosAQuitar.forEach(p => this._selectorPlantillaVenta.aplicarCantidades(p, 0, 0));
            this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
          }
          // Tras procesar el cambio (sea aceptado, revertido o sin avisos),
          // recalcular base de portes y el texto de portes a mostrar.
          this.recalcularPortesTrasServirJunto();
  }

  /**
   * Issue #122: tras cambiar "Servir Junto" hay que recalcular qué líneas cuentan
   * para la base de portes y volver a pedir los portes al servidor. Empujamos el
   * valor al selector explícitamente porque el @Input puede no haber propagado aún
   * cuando llegamos aquí (especialmente al MARCAR, donde no hay awaits previos).
   *
   * Issue #128: lo diferimos al siguiente microtask para no mutar estado leído por
   * la template durante el mismo ciclo de change detection del ionChange (NG0100).
   */
  private recalcularPortesTrasServirJunto(): void {
    Promise.resolve().then(() => {
      if (this._selectorPlantillaVenta) {
        // NestoApp#174: para portes cuentan como «servir junto» los modos de entrega única (1 y 4).
        this._selectorPlantillaVenta.servirJunto = esEntregaUnica(this.modoServicio);
        this._selectorPlantillaVenta.cargarResumen();
      }
      this.calcularPortes();
    });
  }

  /**
   * Issue #122 / NestoAPI#211: devuelve el aviso si al desmarcar "servir junto" el pedido pasa de
   * "portes pagados" a llevar gastos de envío, porque las líneas sobre pedido dejan de contar
   * para la base de portes. Cadena vacía si no hay que avisar. Función pura (testeable).
   */
  public static construirAvisoPortesAlDesmarcar(
    baseSinServirJunto: number | undefined,
    baseConServirJunto: number,
    umbral: number | undefined
  ): string {
    if (baseSinServirJunto === undefined || baseSinServirJunto === null) return '';
    if (umbral === undefined || umbral === null) return '';
    if (baseConServirJunto >= umbral && baseSinServirJunto < umbral) {
      return `Al desmarcar 'Servir junto', las líneas sobre pedido dejan de contar para portes y el pedido pasaría a llevar gastos de envío (base ${baseSinServirJunto.toFixed(2)}€ de ${umbral.toFixed(2)}€ necesarios para portes pagados). ¿Quieres continuar?`;
    }
    return '';
  }

  public actualizarRegalos(regalos: RegaloSeleccionado[]): void {
    this.regalosSeleccionados = regalos;
  }

  public async onRegalosInvalidados(productosIds: string[]): Promise<void> {
    if (productosIds.length === 0) return;

    // Buscar los nombres de los productos invalidados en la selección anterior
    const nombresProductos = this.regalosSeleccionados
      .filter(r => productosIds.includes(r.producto.ProductoId))
      .map(r => r.producto.ProductoNombre);

    // Limpiar los regalos invalidados del array
    this.regalosSeleccionados = this.regalosSeleccionados
      .filter(r => !productosIds.includes(r.producto.ProductoId));

    const mensaje = nombresProductos.length > 0
      ? `Se han eliminado los siguientes regalos porque ya no están disponibles con la configuración actual:\n\n${nombresProductos.join('\n')}`
      : `Se han eliminado ${productosIds.length} regalo(s) porque ya no están disponibles.`;

    const alert = await this.alertCtrl.create({
      header: 'Regalos actualizados',
      message: mensaje,
      buttons: ['Ok']
    });
    await alert.present();
  }

  @ViewChild(SelectorPlantillaVentaComponent)
  public _selectorPlantillaVenta: SelectorPlantillaVentaComponent;

  @ViewChild(SelectorClientesComponent)
  public _selectorClientes: SelectorClientesComponent;

  public async cargarProductos(cliente: any): Promise<void> {
      if (!this.clienteSeleccionado) {
          this.cargarProductosPlantilla(cliente);
      } else if (this.clienteSeleccionado && this.clienteSeleccionado !== cliente) {
          const alert: any = await this.alertCtrl.create({
              header: 'Cambiar cliente',
              message: '¿Desea cambiar de cliente y comenzar el pedido de nuevo?',
              buttons: [
                  {
                      text: 'No',
                      role: 'cancel',
                      handler: (): any => {
                          return;
                      },
                  },
                  {
                      text: 'Sí',
                      handler: (): any => {
                          this.cargarProductosPlantilla(cliente);
                      },
                  },
              ],
          });
          await alert.present();
      } else if (this.clienteSeleccionado === cliente) {
          this.siguientePantalla();
      }
  }

  // ---- NestoApp#309 / NestoAPI#912: regalo de bienvenida en el primer pedido de cada cliente ----

  /** El cliente («empresa/cliente») por el que ya se ha preguntado en este pedido: se pregunta UNA vez. */
  private regaloPrimerPedidoPreguntado: string | null = null;
  /** La propuesta que se ha añadido a la plantilla (null si no hay). */
  public regaloPrimerPedido: RegaloPrimerPedido | null = null;

  /**
   * Con la plantilla del cliente ya cargada, y solo en un pedido NUEVO, pregunta a la API si le toca el regalo de
   * bienvenida y, si viene, añade la línea (1 unidad al 100 %) con su motivo. Una vez por cliente y pedido: si el
   * vendedor la quita, no vuelve. 204, 404 o cualquier error: no se propone nada y no se enseña ningún error.
   */
  public async proponerRegaloPrimerPedido(): Promise<void> {
      const cliente = this.clienteSeleccionado;
      if (!cliente || this.pedidoEnEdicionNumero != null) {
          return;
      }
      const empresa = (cliente.empresa ?? '').toString().trim();
      const numero = (cliente.cliente ?? '').toString().trim();
      if (!empresa || !numero) {
          return;
      }
      const clave = empresa + '/' + numero;
      if (this.regaloPrimerPedidoPreguntado === clave) {
          return;
      }
      this.regaloPrimerPedidoPreguntado = clave;
      let regalo: RegaloPrimerPedido | null = null;
      try {
          regalo = await firstValueFrom(this.servicio.regaloPrimerPedido(empresa, numero, (cliente.contacto ?? '').toString().trim(), this.almacen));
      } catch {
          return;
      }
      // Mientras contestaba, el vendedor puede haber cambiado de cliente o haber abierto un pedido para modificar.
      if (!hayRegaloPrimerPedido(regalo) || this.clienteSeleccionado !== cliente || this.pedidoEnEdicionNumero != null) {
          return;
      }
      try {
          if (!this._selectorPlantillaVenta?.anadirRegaloBienvenida(regalo)) {
              return;
          }
          this.regaloPrimerPedido = regalo;
          if (this.productosResumen) {
              this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
          }
          this.firebaseAnalytics.logEvent('plantilla_venta_regalo_primer_pedido', { producto: regalo.Producto });
          const toast = await this.toastCtrl.create({ message: textoRegaloAnadido(regalo), duration: 6000, position: 'bottom', color: 'success' });
          await toast.present();
      } catch (error) {
          console.error('Error añadiendo el regalo de bienvenida:', error);
      }
  }

  private cargarProductosPlantilla(cliente: any): void {
      // NestoApp#309: otro cliente (o el mismo de nuevo): la línea del regalo se va con la plantilla y se vuelve a preguntar.
      this.regaloPrimerPedidoPreguntado = null;
      this.regaloPrimerPedido = null;
      this.clienteSeleccionado = cliente;
      if (!cliente.cifNif) {
          return;
      }
      this.swiper.allowSlideNext = true;
      this.siguientePantalla();
  }

  public haAvanzado() {
    this.indexActivo = this.swiper.activeIndex;
  }

  public async avanzar(): Promise<void> {
    this.indexActivo = this.swiper.activeIndex;
    const indexPrevio = this.swiper.previousIndex;
    if (this.indexActivo === 2 && indexPrevio === 1) {
        console.log("Resumen");
        this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
        // NestoApp#220: antes de nada, lo que Compras pide sustituir (puede cambiar las líneas).
        try {
            if (await this.comprobarSustitucionesProducto()) {
                this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
            }
        } catch (error) {
            console.error('Error comprobando sustituciones de productos:', error);
        }
        this.servicio.cargarListaPendientes(this.clienteSeleccionado.empresa, this.clienteSeleccionado.cliente).subscribe(
            data => {
                this.listaPedidosPendientes = data;
            },
            async error => {
                const alert = await this.alertCtrl.create({
                    header: 'Error',
                    message: 'No se ha podido comprobar si el cliente tiene pedidos pendientes:\n' + this.errorHandler.extractErrorDetail(error),
                    buttons: ['Ok'],
                });
                await alert.present();
            }
        ),
        () => {
        }
        this.ref.detectChanges();
        if (this.totalPedidoPlazosPago != this.totalPedido)
        {
            this.totalPedidoPlazosPago = this.totalPedido;
        }

        // NestoApp#185: si una de estas comprobaciones falla, no se puede llevar por delante el
        // recálculo de ofertas y modo de servicio de abajo (se quedaban los de la primera pasada).
        try {
            // Validar que los regalos seleccionados no excedan los Ganavisiones disponibles
            await this.validarRegalosSeleccionados();

            // Verificar si hay productos bonificables disponibles (antes de mostrar el slide)
            await this.verificarProductosBonificables();
        } catch (error) {
            console.error('Error comprobando regalos y bonificables al llegar al resumen:', error);
        }

        // NestoApp#169: al llegar al resumen (no en cada cambio de línea) se pregunta qué
        // ofertas se podrían aplicar y no se están aplicando.
        this.cargarSugerenciasOfertas();

        // NestoApp#184: y con qué modo de servicio nacería el pedido según su stock real.
        this.cargarModoServicioSugerido();

        // NestoApp#215: y qué día lo entregamos a la agencia.
        this.cargarFechaEntregaAgencia();

        // Actualizar slider para que reconozca la slide de regalos si aplica
        console.log("baseImponibleBonificable:", this.baseImponibleBonificable, "hayGanavisiones:", this.hayGanavisionesDisponibles, "productosBonificablesCount:", this.productosBonificablesCount);
        if (this.hayGanavisionesDisponibles) {
            setTimeout(() => {
                this.swiper.update();
            }, 100);
        }

        // Actualizar portes localmente (si ya tenemos resultado cacheado del API)
        this.actualizarTextoPortes();
    } else if (this.indexActivo === this.indexSlidePago && indexPrevio === this.indexSlideDireccion) {
        console.log("Finalizar");
        this.comprobarSiSePuedeServirPorGlovo();
        this.calcularPortes();
    }

    // Al entrar en el resumen desde cualquier otra slide (volviendo atrás), actualizar portes
    if (this.indexActivo === 2 && indexPrevio !== 1) {
        this.actualizarTextoPortes();
    }

    this.actualizarBloqueoAvanceSinDireccion();
  }

  /** NestoApp#220: productos por los que el vendedor ya dijo «No» en este pedido (no se vuelve a preguntar). */
  private sustitucionesRechazadas = new Set<string>();

  /**
   * NestoApp#220 (NestoAPI#581): por cada línea, si Compras pide servir otra referencia, se avisa
   * (sin bloquear) y se ofrece cambiarla. Devuelve true si se ha sustituido alguna.
   */
  public async comprobarSustitucionesProducto(): Promise<boolean> {
    const empresa = this.clienteSeleccionado?.empresa?.toString().trim();
    if (!empresa || !this._selectorPlantillaVenta) {
      return false;
    }
    const lineas = (this.productosResumen || [])
      .filter(l => l.producto && (+l.cantidad || 0) + (+l.cantidadOferta || 0) > 0)
      .filter(l => !this.sustitucionesRechazadas.has(l.producto.toString().trim()));
    const sustituciones = await Promise.all(lineas.map(l => firstValueFrom(
      this.servicio.leerSustitucion(empresa, l.producto.toString().trim(), (+l.cantidad || 0) + (+l.cantidadOferta || 0))
    ).catch(() => null)));

    let haySustituida = false;
    for (let i = 0; i < lineas.length; i++) {
      const sustitucion = sustituciones[i];
      if (!sustitucion?.ProductoSustituto) {
        continue;
      }
      const producto = lineas[i].producto.toString().trim();
      if (!(await this.preguntarSustitucion(sustitucion))) {
        this.sustitucionesRechazadas.add(producto);
        continue;
      }
      this.firebaseAnalytics.logEvent('plantilla_venta_sustituir_producto', { producto, sustituto: sustitucion.ProductoSustituto });
      if (await this._selectorPlantillaVenta.sustituirProducto(producto, sustitucion.ProductoSustituto)) {
        haySustituida = true;
      } else {
        const alerta = await this.alertCtrl.create({
          header: 'No se ha podido cambiar',
          message: `No se ha encontrado la ${sustitucion.ProductoSustituto.trim()}. Búscala y cámbiala a mano.`,
          buttons: ['Ok']
        });
        await alerta.present();
      }
    }
    return haySustituida;
  }

  private preguntarSustitucion(sustitucion: SustitucionProducto): Promise<boolean> {
    return new Promise<boolean>(async resolve => {
      const alerta = await this.alertCtrl.create({
        header: 'Compras pide otra referencia',
        message: preguntaSustitucion(sustitucion),
        cssClass: 'alerta-texto-con-saltos',
        backdropDismiss: false,
        buttons: [
          { text: 'No', role: 'cancel', handler: () => resolve(false) },
          { text: `Sí, poner la ${sustitucion.ProductoSustituto.trim()}`, handler: () => resolve(true) }
        ]
      });
      await alerta.present();
    });
  }

  /**
   * Issue #179: el FAB de siguiente ya se esconde sin dirección (sePuedeAvanzar), pero el gesto
   * de arrastre no, y así se llegaba a la slide de pago sin dirección y reventaba.
   */
  private actualizarBloqueoAvanceSinDireccion(): void {
    if (!this.swiper || this.indexActivo !== this.indexSlideDireccion) {
        return;
    }
    this.swiper.allowSlideNext = !!this.direccionSeleccionada;
  }
  
  /**
   * NestoApp#184 / NestoAPI#506: preselecciona el modo de servicio que sugiere el servidor según
   * el stock real de las líneas. Se llama al llegar al resumen, cuando ya se sabe qué lleva el
   * pedido, así que se recalcula cada vez que se vuelve atrás a tocar líneas. No pisa lo que el
   * vendedor haya elegido a mano (salvo que deje de tener sentido, #187) ni lo que traiga un borrador.
   */
  public cargarModoServicioSugerido(): void {
    if (this.borradorEnRestauracion || this.pedidoEnEdicionNumero != null) {
      return;
    }
    const pedido = this.prepararPedido();
    if (!pedido) {
      return;
    }
    this.servicio.modoServicioSugerido(pedido).subscribe(
      (sugerencia: ModoServicioSugerido) => {
        if (!sugerencia || !sugerencia.Modo) {
          return;
        }
        // NestoApp#187 / NestoAPI#518: qué modos se pueden elegir para este pedido.
        this.modosServicio = sugerencia.Modos?.length ? sugerencia.Modos : null;
        // Se guarda para que un cambio de dirección de entrega no vuelva a caer en el
        // respaldo local: a partir de aquí, el «por defecto» de este pedido es este.
        this.modoServicioSugeridoServidor = sugerencia.Modo;

        // NestoApp#269: un borrador antiguo no dice si el modo lo eligió el vendedor; si difiere
        // de la sugerencia, es que lo cambió a mano (es lo que tenía en pantalla al guardar).
        if (this.modoServicioDeBorradorSinOrigen != null) {
          if (this.modoServicioDeBorradorSinOrigen !== sugerencia.Modo) {
            this.modoServicioElegidoPorUsuario = true;
          }
          this.modoServicioDeBorradorSinOrigen = null;
        }

        if (this.modoServicioElegidoPorUsuario) {
          const elegido = this.modoServicio;
          if (this.esModoServicioPermitido(elegido)) {
            return; // manda el vendedor
          }
          // #187: su modo ya no tiene sentido con las líneas de ahora. Se pasa al sugerido
          // (que ya no es elección suya) y se le explica.
          const motivo = this.modosServicio?.find(m => m.Modo === elegido)?.Motivo;
          this.modoServicioElegidoPorUsuario = false;
          this.modoServicioCorregido = true; // NestoApp#250
          this.motivoModoServicio = `«${nombreModo(elegido)}» ya no tiene sentido para este pedido` +
            (motivo ? `: ${motivo}` : '.') + ` Se pasa a «${nombreModo(sugerencia.Modo)}».`;
          this.motivoEsRecomendacion = false; // NestoApp#245
          this.cambiarModoServicio(sugerencia.Modo, false);
          this.avisarCambioModoElegido(this.motivoModoServicio); // NestoApp#230
          return;
        }

        this.motivoModoServicio = sugerencia.Motivo || '';
        this.motivoEsRecomendacion = true; // NestoApp#245: es la recomendación del servidor
        this.modoServicioCorregido = false;
        // Se aplica por la misma puerta que el vendedor, así que salir de «todo junto» sigue
        // pasando por ValidarServirJunto; pero no cuenta como elección suya ni le saca diálogos (#185).
        this.cambiarModoServicio(sugerencia.Modo, false);
      },
      error => {
        // Sin sugerencia se queda el defecto de siempre: es una ayuda, no un bloqueo.
        console.log('No se ha podido calcular el modo de servicio sugerido', error);
      }
    );
  }

  /**
   * NestoApp#187 / NestoAPI#518: al guardar, la API rechaza un modo que ya no tiene sentido (el
   * stock ha cambiado mientras se montaba el pedido). Se enseña su mensaje y se preselecciona el
   * modo que sí vale, para que el vendedor vuelva a guardar. Devuelve false si el error es otro.
   */
  private async tratarModoServicioNoPermitido(error: any): Promise<boolean> {
    const rechazo = leerModoServicioNoPermitido(error);
    if (!rechazo) {
      return false;
    }
    if (rechazo.modosPermitidos.length > 0) {
      this.modosServicio = modosDesdePermitidos(rechazo.modosPermitidos);
    }
    this.modoServicioSugeridoServidor = rechazo.modoSugerido;
    this.modoServicioElegidoPorUsuario = false;
    this.modoServicioCorregido = true; // NestoApp#250
    this.motivoModoServicio = rechazo.mensaje;
    this.motivoEsRecomendacion = false; // NestoApp#245
    this.cambiarModoServicio(rechazo.modoSugerido, false);
    const alert = await this.alertCtrl.create({
      header: 'Modo de entrega',
      message: rechazo.mensaje,
      buttons: ['Ok']
    });
    await alert.present();
    return true;
  }

  /**
   * NestoApp#191 / NestoAPI#533: con picking (o albarán de hoy) la API no deja cambiar el modo del
   * pedido en edición. Se vuelve al modo guardado, para poder guardar el resto de cambios, y se
   * ofrece pedírselo a almacén. Devuelve false si el error es otro.
   */
  private async tratarModoConPicking(error: any): Promise<boolean> {
    const motivo = leerModoConPicking(error);
    if (!motivo) {
      return false;
    }
    const modoDeseado = this.modoServicio;
    if (this.modoServicioGuardadoEdicion !== null) {
      this.modoServicioSeleccionado = this.modoServicioGuardadoEdicion;
      if (this.direccionSeleccionada) {
        this.direccionSeleccionada.servirJunto = esTodoJunto(this.modoServicioGuardadoEdicion);
      }
      this.recalcularPortesTrasServirJunto();
    }
    this.motivoModoServicio = 'El pedido ya está en preparación: el modo de entrega solo lo puede cambiar almacén.';
    this.motivoEsRecomendacion = false; // NestoApp#245
    await this.solicitudCambioModo.ofrecer(motivo, this.clienteSeleccionado?.empresa, this.pedidoEnEdicionNumero, modoDeseado);
    return true;
  }

  /**
   * NestoApp#169 / NestoAPI#457: ofertas que el pedido podría aplicar y no está aplicando. Es
   * una ayuda, nunca un bloqueo: si la API falla o tarda, el pedido se cierra igual.
   */
  public sugerenciasOfertas: SugerenciaOferta[] = [];
  /** El plegable nace cerrado: en el resumen manda el pedido, no la sugerencia. */
  public verSugerenciasOfertas: boolean = false;
  /** Mientras llega la respuesta no se sabe si hay ofertas: se dice, para que no se pase de largo. */
  public calculandoSugerenciasOfertas: boolean = false;
  /** Para descartar la respuesta de un cálculo anterior que llegue tarde. */
  private peticionSugerenciasOfertas: number = 0;

  get textoSugerenciasOfertas(): string {
    if (this.calculandoSugerenciasOfertas) {
      return 'Calculando ofertas sin aplicar…';
    }
    return resumenSugerencias(this.sugerenciasOfertas);
  }

  public sePuedeAplicarSugerencia(sugerencia: SugerenciaOferta): boolean {
    return esAccionable(sugerencia);
  }

  public cargarSugerenciasOfertas(): void {
    const peticion = ++this.peticionSugerenciasOfertas;
    const pedido = this.prepararPedido();
    if (!pedido) {
      this.sugerenciasOfertas = [];
      this.calculandoSugerenciasOfertas = false;
      return;
    }
    // El recuento de la pasada anterior ya no vale: hasta que conteste, «Calculando…».
    this.calculandoSugerenciasOfertas = true;
    this.servicio.ofertasSugeridas(pedido).subscribe(
      (sugerencias: SugerenciaOferta[]) => {
        if (peticion !== this.peticionSugerenciasOfertas) {
          return;
        }
        this.sugerenciasOfertas = sugerencias || [];
        this.calculandoSugerenciasOfertas = false;
      },
      error => {
        if (peticion !== this.peticionSugerenciasOfertas) {
          return;
        }
        // Sin ruido: que no salgan las sugerencias no impide cerrar el pedido.
        console.log('No se han podido calcular las ofertas sugeridas', error);
        this.sugerenciasOfertas = [];
        this.calculandoSugerenciasOfertas = false;
      }
    );
  }

  /**
   * Aplica la sugerencia de un toque: pone en la línea las unidades cobradas y de regalo que
   * dice el servidor, o el descuento si es de una oferta escalonada ya alcanzada (#211). Las de
   * importe de pedido solo informan (no hay línea que tocar).
   */
  public async aplicarSugerenciaOferta(sugerencia: SugerenciaOferta): Promise<void> {
    if (!esAccionable(sugerencia) || !this._selectorPlantillaVenta) {
      return;
    }
    let aplicadas: SugerenciaOferta[];
    if (esAnadirRegaloCombinada(sugerencia)) {
      // #229: el regalo que falta de una oferta combinada es otra referencia.
      aplicadas = await this.anadirRegaloCombinada(sugerencia) ? [sugerencia] : [];
    } else if (esAmpliarCantidadCombinada(sugerencia)) {
      // #229: el regalo de la combinada es otra referencia: aquí solo faltan unidades de la que se paga.
      aplicadas = [sugerencia].filter(s => this._selectorPlantillaVenta.ponerCantidad(s.Producto, +s.CantidadSugerida));
    } else if (esDescuentoEscalonado(sugerencia)) {
      // #211: en el descuento escalonado ya están las unidades; lo que falta es el descuento. El tramo
      // se calcula con todas las unidades de la oferta, así que se pone en todas las líneas a las que
      // el servidor se lo sugiere (las ha validado juntas), no solo en la que se ha pulsado.
      aplicadas = this.sugerenciasOfertas.filter(s => esDescuentoEscalonado(s) && s.OfertaEscalonada === sugerencia.OfertaEscalonada)
          .filter(s => this._selectorPlantillaVenta.aplicarDescuento(s.Producto, +s.Descuento));
    } else {
      aplicadas = [sugerencia].filter(s => this._selectorPlantillaVenta.aplicarCantidades(
          s.Producto, +s.CantidadSugerida, +s.CantidadRegalo));
    }
    if (aplicadas.length === 0) {
      return;
    }
    this.firebaseAnalytics.logEvent('plantilla_venta_aplicar_oferta_sugerida',
      { producto: sugerencia.Producto, tipo: sugerencia.Tipo });
    this.sugerenciasOfertas = this.sugerenciasOfertas.filter(s => !aplicadas.includes(s));
    this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
    this.calcularPortes();
    // Al cambiar las unidades cambian las demás sugerencias (puede aparecer otra o caerse una),
    // así que se vuelven a pedir. Es una acción explícita del vendedor, no un cambio de línea.
    this.cargarSugerenciasOfertas();
  }

  /**
   * NestoApp#229 (NestoAPI#626, Nesto#524): añade las unidades de regalo de una oferta combinada. Si se
   * puede elegir entre varias referencias, pregunta cuál. Si el producto ya está en el pedido, las
   * unidades van como oferta de esa misma línea.
   */
  private async anadirRegaloCombinada(sugerencia: SugerenciaOferta): Promise<boolean> {
    let producto = sugerencia.Producto;
    const alternativas = (sugerencia.Alternativas || []).filter(a => !!a);
    if (alternativas.length > 1) {
      const elegida = await this.elegirReferenciaRegalo(alternativas, producto);
      if (!elegida) {
        return false;
      }
      producto = elegida;
    }
    let anadido = false;
    try {
      anadido = await this._selectorPlantillaVenta.anadirUnidadesOferta(producto, +sugerencia.CantidadRegalo);
    } catch (error) {
      await this.avisarRegalo(`No se ha podido añadir el regalo de la oferta: ${this.errorHandler.extractErrorMessage(error)}`);
      return false;
    }
    if (!anadido) {
      await this.avisarRegalo(`No se ha encontrado el producto ${producto.trim()}. Búsquelo a mano y póngale las unidades de regalo.`);
    }
    return anadido;
  }

  private async elegirReferenciaRegalo(alternativas: string[], porDefecto: string): Promise<string | null> {
    const alerta = await this.alertCtrl.create({
      header: 'Regalo de la oferta',
      message: '¿Qué referencia quiere de regalo?',
      inputs: alternativas.map(a => ({ type: 'radio' as const, label: a.trim(), value: a, checked: a === porDefecto })),
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Aceptar', role: 'confirm' }
      ]
    });
    await alerta.present();
    const { data, role } = await alerta.onDidDismiss();
    return role === 'confirm' ? (data?.values ?? null) : null;
  }

  private async avisarRegalo(mensaje: string): Promise<void> {
    const alerta = await this.alertCtrl.create({ header: 'Regalo de la oferta', message: mensaje, buttons: ['Ok'] });
    await alerta.present();
  }

  private comprobarSiSePuedeServirPorGlovo(){
    const pedido = this.prepararPedido();
    // Issue #179: sin dirección no hay nada que preguntar (y prepararPedido devuelve null).
    if (!pedido) {
        this.sePuedeServirPorGlovo = false;
        this.sePodriaServirConGlovoEnPrepago = false;
        this.costeGlovo = 0;
        this.direccionFormateada = "";
        this.almacenEntregaUrgente = "";
        return;
    }
    this.servicio.sePuedeServirPorGlovo(pedido).subscribe(
        data => {
            this.respuestaGlovo = data;
            if (this.respuestaGlovo) {
                console.log(this.respuestaGlovo);
                this.sePuedeServirPorGlovo = this.respuestaGlovo.condicionesPagoValidas;
                this.sePodriaServirConGlovoEnPrepago = true;
                this.costeGlovo = this.respuestaGlovo.coste;
                this.direccionFormateada= this.respuestaGlovo.direccionFormateada;
                this.almacenEntregaUrgente = this.respuestaGlovo.almacen;
            } else {
                this.sePuedeServirPorGlovo = false;
                this.sePodriaServirConGlovoEnPrepago = false;
                this.costeGlovo = 0;
                this.direccionFormateada = "";
                this.almacenEntregaUrgente = "";
            }
        },
        async error => {
            const alert = await this.alertCtrl.create({
                header: 'Error',
                message: 'No se ha podido comprobar si se puede servir por Glovo:\n' + this.errorHandler.extractErrorDetail(error),
                buttons: ['Ok'],
            });
            await alert.present();
        },
        () => {
        }
    );
  }

  public calcularPortes(): void {
    if (!this.direccionSeleccionada || !this.productosResumen || this.productosResumen.length === 0) {
      this.textoPortes = '';
      return;
    }

    if (!this.direccionSeleccionada.codigoPostal) {
      this.textoPortes = '';
      this.resultadoPortes = null;
      return;
    }

    const formaPago = this.extraerCodigoFormaPago();
    const plazosPago = this.extraerCodigoPlazosPago();

    const input = {
      CodigoPostal: this.direccionSeleccionada.codigoPostal || '',
      Ruta: this.servirPorGlovo ? 'GLV' : (this.direccionSeleccionada.ruta || ''),
      FormaPago: formaPago,
      PlazosPago: plazosPago,
      CCC: formaPago === 'RCB' ? this.direccionSeleccionada.ccc : null,
      PeriodoFacturacion: this.direccionSeleccionada.periodoFacturacion || 'NRM',
      NotaEntrega: false,
      EsTiendaOnline: false,
      EsPrecioPublicoFinal: false,
      Iva: this.direccionSeleccionada.iva || '',
      BaseImponibleProductos: this._selectorPlantillaVenta?.baseImponibleParaPortes || 0,
      AnadirPortes: this.almacen !== 'REI' && this.almacen !== 'ALC',
      NoCobrarComisionReembolso: this.noCobrarComisionReembolso,
      // NestoApp#205 / NestoAPI#571: si recoge en tienda, sin portes ni comisión de reembolso
      RecogeEnTienda: this.recogeEnTienda
    };

    this.servicio.calcularPortes(input).subscribe(
      (resultado: any) => {
        this.resultadoPortes = resultado;
        this.actualizarTextoPortes();
      },
      error => {
        console.error('Error calculando portes:', error);
        this.textoPortes = '';
      }
    );
  }

  private actualizarTextoPortes(): void {
    if (!this.resultadoPortes || !this.productosResumen || this.productosResumen.length === 0) {
      this.textoPortes = '';
      this.portesGratis = false;
      return;
    }

    // NestoApp#205: si recoge en tienda no hay portes ni comisión que enseñar
    if (this.recogeEnTienda) {
      this.portesGratis = true;
      this.textoPortes = TEXTO_PORTES_RECOGE_EN_TIENDA;
      return;
    }

    const baseParaPortes = this._selectorPlantillaVenta?.baseImponibleParaPortes || 0;
    const umbral = this.resultadoPortes.ImporteMinimoPedidoSinPortes;
    const importeFalta = umbral - baseParaPortes;

    if (importeFalta <= 0) {
      this.portesGratis = true;
      this.textoPortes = 'Pedido con portes pagados';
    } else {
      this.portesGratis = false;
      const portes = this.resultadoPortes.ImportePortes || 0;
      this.textoPortes = portes > 0
        ? `Portes: ${portes.toFixed(2)}€ (faltan ${importeFalta.toFixed(2)}€ para gratis)`
        : `Faltan ${importeFalta.toFixed(2)}€ para portes pagados`;
    }
  }

  public sePuedeAvanzar(): boolean {
    if (!this.swiper || this.indexActivo === undefined) {
        return false;
    }

    // Slide 0: Cliente
    if (this.indexActivo === 0) {
      return !!this.clienteSeleccionado;
    }
    // Slide 1: Productos
    if (this.indexActivo === 1) {
      return this._selectorPlantillaVenta?.hayAlgunProducto() ?? false;
    }
    // Slide 2: Resumen
    if (this.indexActivo === this.indexSlideResumen) {
      return this.productosResumen && this.productosResumen.length > 0;
    }
    // Slide 3: Regalos (si existe)
    if (this.hayGanavisionesDisponibles && this.indexActivo === this.indexSlideRegalos) {
      return true; // Siempre se puede avanzar desde regalos (son opcionales)
    }
    // Slide Dirección
    if (this.indexActivo === this.indexSlideDireccion) {
      return !!this.direccionSeleccionada;
    }

    return false;
  }

  public anteriorPantalla(): void {
    this.swiper.slidePrev();
  }

  public siguientePantalla(): void {
      this.swiper.slideNext();
  }

  public seleccionarCliente(cliente: any): void {
      // Issue #136: defensa contra emit con undefined desde selector-direcciones-entrega.
      // Sin guard, accedíamos a cliente.iva y reventábamos toda la pantalla.
      if (!cliente) return;
      this.direccionSeleccionada = cliente;
      this.iva = cliente.iva;
      this.cargarFechaEntregaAgencia(); // NestoApp#215: los días de servir son del contacto
      // Inicializar formaPago/plazosPago desde los defaults de la dirección
      // para que estén disponibles antes de llegar a la slide de pago
      if (cliente.formaPago) {
          this.formaPago = cliente.formaPago;
      }
      if (cliente.plazosPago) {
          this.plazosPago = cliente.plazosPago;
      }
      this.calcularPortes();
      this.actualizarBloqueoAvanceSinDireccion();
  }

  /**
   * Issue #179: avisa si todavía no hay dirección de entrega seleccionada. La slide de
   * direcciones no emite nada cuando el cliente no tiene ninguna o falla la carga, y así el
   * pedido no llegaba a montarse.
   */
  private async hayDireccionParaElPedido(): Promise<boolean> {
      if (this.direccionSeleccionada) {
          return true;
      }
      const alert = await this.alertCtrl.create({
          header: 'Falta la dirección de entrega',
          message: 'Vuelve atrás y elige una dirección de entrega antes de crear el pedido.',
          buttons: ['Ok'],
      });
      await alert.present();
      return false;
  }

  /**
   * Issues #179 y #182: monta el DTO del pedido. Devuelve null si todavía no hay cliente o
   * dirección (borrador que carga el resumen antes que las direcciones, cliente sin
   * direcciones, petición de direcciones fallida); antes reventaba la pantalla entera leyendo
   * .contacto de undefined. Los códigos de pago pueden llegar null o como objeto del selector,
   * así que se sacan con los extractores en vez de con .trim() a pelo.
   */
  private prepararPedido(): any {
      if (!this.clienteSeleccionado || !this.direccionSeleccionada) {
          return null;
      }
      const formaPago = this.extraerCodigoFormaPago() || null;
      const pedido: any = {
          'empresa': this.clienteSeleccionado.empresa?.trim() ?? null,
          'cliente': this.clienteSeleccionado.cliente?.trim() ?? null,
          'contacto': this.direccionSeleccionada.contacto,
          'fecha': this.hoy,
          'formaPago': formaPago,
          'plazosPago': this.extraerCodigoPlazosPago().trim() || null,
          'primerVencimiento': this.hoy, // se calcula en la API
          'iva': this.direccionSeleccionada.iva,
          'vendedor': this.direccionSeleccionada.vendedor,
          'comentarios': this.direccionSeleccionada.comentarioRuta,
          'comentarioPicking': this.clienteSeleccionado.comentarioPicking ? this.clienteSeleccionado.comentarioPicking.trim() : null,
          'avisarConImporteAlCogerPicking': !!this.clienteSeleccionado.avisarConImporteAlCogerPicking, // NestoApp#140

          'periodoFacturacion': this.direccionSeleccionada.periodoFacturacion,
          'ruta': this.servirPorGlovo ? "GLV" : this.direccionSeleccionada.ruta,
          'serie': 'NV', // calcular
          'ccc': formaPago === "RCB" ? this.direccionSeleccionada.ccc : null,
          'origen': this.clienteSeleccionado.empresa?.trim() ?? null,
          'contactoCobro': this.clienteSeleccionado.contacto?.trim() ?? null, // calcular
          'noComisiona': this.direccionSeleccionada.noComisiona,
          'mantenerJunto': this.direccionSeleccionada.mantenerJunto,
          // NestoApp#197: null si el vendedor no lo ha elegido (la API deriva de mantenerJunto y nunca rechaza).
          // NestoApp#242: y tampoco cuando la API oculta el selector (con «Todo junto»).
          'modoFacturacion': this.facturacionVisible ? this.modoFacturacionSeleccionado : null,
          // NestoApp#242: «Servir lo pendiente en cuanto haya stock», solo si se tocó o se eligió la facturación.
          'servirPendienteAlHaberStock': servirPendienteParaGuardar(this.opcionesModos, this.servirPendienteAlHaberStock,
              this.servirPendienteTocado, this.modoFacturacionSeleccionado !== null),
          // NestoApp#174: viaja el modo y el servirJunto derivado (solo el 1 es true), para
          // que un servidor sin migrar no cambie de comportamiento.
          'servirJunto': esTodoJunto(this.modoServicio),
          'modoServicio': this.modoServicio,
          // NestoApp#252 / NestoAPI#712: false pregunta por fechas a más de 60 días; true solo en el reintento.
          'ConfirmarFechaEntregaLejana': this.confirmarFechaLejana,
          // NestoApp#293: la elección «solo en stock» de la campaña; sin elección no viaja el campo.
          ...(this.campanaSoloEnStock ? { 'CampanaSoloEnStock': this.campanaSoloEnStock } : {}),
          'EsPresupuesto': this.esPresupuesto,
          // NestoApp#235 / NestoAPI#670: enlaza las sugerencias que se han enseñado con el pedido.
          'IdSesionSugerencias': this.sugerenciasProductos?.idSesion ?? null,
          'NoCobrarComisionReembolso': this.noCobrarComisionReembolso,
          // NestoApp#205 / NestoAPI#571: la API pone la ruta de recogida y quita portes y comisión; null = no tocar.
          'RecogeEnTienda': this.recogeEnTiendaParaGuardar(),
          'suPedido': this.suPedido ? this.suPedido.trim() : null,
          'Usuario': Configuracion.NOMBRE_DOMINIO + '\\' + this.usuario.nombre,
          'Lineas': [],
      };

      // NestoApp#257 / NestoAPI#753: solo si hay cursos y se ha preguntado; sin el campo la API manda el correo como siempre.
      if (this.enviarCorreoCursos !== null && this.hayCursosEnPedido) {
          pedido.EnviarCorreoCursos = this.enviarCorreoCursos;
      }

      // Issue #150: en modo edición, el número de pedido viaja en la cabecera para el PUT.
      if (this.pedidoEnEdicionNumero != null) {
          pedido.numero = this.pedidoEnEdicionNumero;
      }

      // NestoApp#250 / NestoAPI#704 (caso 929152): de dónde sale el modo que se graba (solo se registra). Al
      // editar un pedido, el modo es el guardado: solo se dice si el vendedor lo ha cambiado o lo corrigió la API.
      if (this.pedidoEnEdicionNumero == null || this.modoServicioElegidoPorUsuario || this.modoServicioCorregido) {
          pedido.OrigenModoServicio = origenModoServicio(this.modoServicioElegidoPorUsuario, this.modoServicioCorregido, this.modoServicioSugeridoServidor);
          pedido.ModoServicioSugerido = this.modoServicioSugeridoServidor;
      }

      let nuevaLinea: any = {};
      let lineaPedidoOferta: any = {};
      let ofertaLinea: number = 0;
      let ultimaOferta: number = 0;

      for (const linea of this.productosResumen) {
          ofertaLinea = linea.cantidadOferta ? ++ultimaOferta : 0;
          nuevaLinea = {
              'estado': this.esPresupuesto ? -3 : 1, // ojo, de parámetro. ¿Pongo 0 para tener que validar?
              'tipoLinea': 1, // Producto
              'producto': linea.producto,
              'texto': linea.texto,
              'Cantidad': linea.cantidad,
              'fechaEntrega': this.fechaEntrega,
              'PrecioUnitario': linea.precio,
              'DescuentoLinea': linea.descuento,
              'AplicarDescuento': linea.aplicarDescuento,
              'vistoBueno': 0, // calcular
              'Usuario': Configuracion.NOMBRE_DOMINIO + '\\' + this.usuario.nombre,
              'almacen': this.servirPorGlovo ? this.almacenEntregaUrgente : this.almacen,
              'iva': linea.iva,
              'delegacion': this.usuario.delegacion,
              'formaVenta': this.usuario.formaVenta,
              'oferta': ofertaLinea === 0 ? null : ofertaLinea,
          };
          // NestoApp#244 / NestoAPI#691: un curso lleva su evento y su modalidad; la API fija el precio y lo
          // saca a un pedido aparte (serie CV, prepago).
          if (linea.eventoId) {
              nuevaLinea.EventoId = linea.eventoId;
              nuevaLinea.ModalidadEvento = linea.modalidadEvento || null;
          }
          // Issue #150: en modo edición, adjuntar el id de la línea original (0 = nueva) y
          // conservar el picking para que el servidor identifique/proteja la línea en el PUT.
          const metaLinea = this.pedidoEnEdicionNumero != null ? this.edicionMetaLineas.get(linea.producto) : undefined;
          if (this.pedidoEnEdicionNumero != null) {
              nuevaLinea.id = metaLinea ? metaLinea.idLineaPago : 0;
              if (metaLinea?.pagoTienePicking) { nuevaLinea.picking = 1; }
              // NestoApp#302: una línea del pedido que no se ha tocado viaja con sus descuentos grabados (el de línea
              // y el de producto: campañas, muestras). Si se ha tocado, va como cualquier línea de la plantilla.
              const grabados = metaLinea?.idLineaPago ? camposGrabadosParaGuardar(linea, metaLinea.grabado, metaLinea.alCargar) : null;
              if (grabados) {
                  Object.assign(nuevaLinea, grabados);
              }
          }
          pedido.Lineas.push(nuevaLinea);

          linea.cantidadOferta = +linea.cantidadOferta;
          if (linea.cantidadOferta) {
              lineaPedidoOferta = Object.assign({}, nuevaLinea);
              lineaPedidoOferta.Cantidad = linea.cantidadOferta;
              // Issue #127: si la oferta se personaliza, la 2ª línea va con el precio/dto introducidos
              // y AplicarDescuento=false (el dto efectivo es exactamente descuentoOferta).
              if (linea.personalizarOferta) {
                  lineaPedidoOferta.PrecioUnitario = +linea.precioOferta || 0;
                  lineaPedidoOferta.DescuentoLinea = +linea.descuentoOferta || 0;
                  lineaPedidoOferta.AplicarDescuento = false;
                  delete lineaPedidoOferta.DescuentoProducto; // NestoApp#302: el efectivo es exactamente descuentoOferta
              } else {
                  lineaPedidoOferta.PrecioUnitario = 0;
              }
              lineaPedidoOferta.oferta = nuevaLinea.oferta;
              // Issue #150: la 2ª línea (oferta) tiene su propio id; sobrescribir el copiado del pago.
              if (this.pedidoEnEdicionNumero != null) {
                  lineaPedidoOferta.id = metaLinea?.idLineaOferta || 0;
                  lineaPedidoOferta.picking = metaLinea?.ofertaTienePicking ? 1 : 0;
              }
              pedido.Lineas.push(lineaPedidoOferta);
          }
      }

      // Añadir líneas de regalos (Ganavisiones)
      for (const regalo of this.regalosSeleccionados) {
          let textoRegalo = regalo.producto.ProductoNombre;
          if (textoRegalo.length > 40) {
              textoRegalo = textoRegalo.substring(0, 40);
          }
          textoRegalo += ' (BONIF)';

          const lineaRegalo = {
              'estado': this.esPresupuesto ? -3 : 1,
              'tipoLinea': 1,
              'producto': regalo.producto.ProductoId,
              'texto': textoRegalo,
              'Cantidad': regalo.cantidad,
              'fechaEntrega': this.fechaEntrega,
              'PrecioUnitario': regalo.producto.PVP,
              'DescuentoLinea': 1, // 100% descuento
              'AplicarDescuento': false,
              'vistoBueno': 0,
              'Usuario': Configuracion.NOMBRE_DOMINIO + '\\' + this.usuario.nombre,
              'almacen': this.servirPorGlovo ? this.almacenEntregaUrgente : this.almacen,
              'iva': regalo.producto.Iva,
              'delegacion': this.usuario.delegacion,
              'formaVenta': this.usuario.formaVenta,
              'oferta': null,
          };
          // Issue #150: id del regalo en modo edición (0 = nuevo).
          if (this.pedidoEnEdicionNumero != null) {
              const metaRegalo = this.edicionMetaRegalos.get(regalo.producto.ProductoId);
              (lineaRegalo as any).id = metaRegalo ? metaRegalo.idLinea : 0;
              if (metaRegalo?.tienePicking) { (lineaRegalo as any).picking = 1; }
          }
          pedido.Lineas.push(lineaRegalo);
      }

      // NestoApp#222: canje del cheque regalo. Basta el producto con cantidad 1; el servidor pone
      // cantidad −1, precio = importe, IVA y texto de la campaña, y comprueba el mínimo.
      if (this.usarChequeRegalo && this.puedeUsarChequeRegalo) {
          const ivaProducto = (this.productosResumen || []).find(l => l.iva)?.iva ?? this.direccionSeleccionada.iva;
          pedido.Lineas.push({
              'estado': this.esPresupuesto ? -3 : 1,
              'tipoLinea': 1,
              'producto': this.chequeRegalo.Producto,
              'texto': this.chequeRegalo.TextoLinea,
              'Cantidad': 1,
              'fechaEntrega': this.fechaEntrega,
              'PrecioUnitario': this.chequeRegalo.Importe,
              'DescuentoLinea': 0,
              'AplicarDescuento': false,
              'vistoBueno': 0,
              'Usuario': Configuracion.NOMBRE_DOMINIO + '\\' + this.usuario.nombre,
              'almacen': this.servirPorGlovo ? this.almacenEntregaUrgente : this.almacen,
              'iva': ivaProducto,
              'delegacion': this.usuario.delegacion,
              'formaVenta': this.usuario.formaVenta,
              'oferta': null,
              ...(this.pedidoEnEdicionNumero != null ? { id: 0 } : {})
          });
      }

      // NestoApp#217 (NestoAPI#613): basta el código; el servidor pone el resto de la línea y comprueba las reglas.
      const cupon = this.cuponAplicado;
      if (cupon) {
          pedido.Lineas.push({
              'estado': this.esPresupuesto ? -3 : 1,
              'tipoLinea': 1,
              'producto': cupon.Producto,
              'texto': cupon.TextoLinea,
              'CodigoCupon': cupon.Codigo,
              'Cantidad': -1,
              'fechaEntrega': this.fechaEntrega,
              'PrecioUnitario': 0,
              'DescuentoLinea': 0,
              'AplicarDescuento': false,
              'vistoBueno': 0,
              'Usuario': Configuracion.NOMBRE_DOMINIO + '\\' + this.usuario.nombre,
              'almacen': this.servirPorGlovo ? this.almacenEntregaUrgente : this.almacen,
              'delegacion': this.usuario.delegacion,
              'formaVenta': this.usuario.formaVenta,
              'oferta': null,
              ...(this.pedidoEnEdicionNumero != null ? { id: 0 } : {})
          });
      }

      console.log(pedido);
      return pedido;
  }

  /**
   * Issue #129: localiza líneas con oferta personalizada que no aporta beneficio
   * (precio efectivo de la unidad de oferta >= precio efectivo de la línea normal).
   * Lógica pura. Devuelve la lista de productos problemáticos para el aviso.
   */
  private detectarOfertasSinBeneficio(): { producto: string; texto: string }[] {
      const lineas = this.productosResumen || [];
      return lineas
          .filter(l => l.producto && +l.cantidad > 0)
          .filter(l => {
              if (!l.personalizarOferta) return false;
              if (!(+l.cantidadOferta > 0)) return false;
              const efectivoOferta = (+l.precioOferta || 0) * (1 - (+l.descuentoOferta || 0));
              const efectivoNormal = (+l.precio || 0) * (1 - (+l.descuento || 0));
              return efectivoOferta >= efectivoNormal;
          })
          .map(l => ({ producto: l.producto, texto: l.texto }));
  }

  /**
   * NestoApp#233 (Nesto#531): si el pedido sale por ruta desde Algete y alguna muestra nueva pide más
   * de lo que hay allí, se ofrece dejarla en lo que hay (o quitarla). Devuelve false si no se graba.
   * Las líneas ya grabadas de un pedido en edición no se miran: para esas manda el rechazo de la API.
   */
  public async ajustarMuestrasAAlgete(): Promise<boolean> {
      if (this.esPresupuesto || this.servirPorGlovo || !saleDeAlgetePorRuta(this.direccionSeleccionada?.ruta, this.almacen)) {
          return true;
      }
      const enEdicion = this.pedidoEnEdicionNumero != null;
      const muestras = muestrasPorEncimaDeAlgete(this.productosResumen,
          l => !enEdicion || !this.edicionMetaLineas.get(l.producto)?.idLineaPago);
      if (muestras.length === 0) {
          return true;
      }
      const alert = await this.alertCtrl.create({
          header: 'Muestras sin stock en Algete',
          message: textoMuestrasAlgete(muestras),
          buttons: [
              { text: 'No', role: 'cancel' },
              { text: 'Sí, grabar', role: 'confirm' }
          ]
      });
      await alert.present();
      const { role } = await alert.onDidDismiss();
      if (role !== 'confirm') {
          return false;
      }
      muestras.forEach(l => this._selectorPlantillaVenta?.aplicarCantidades(l.producto, Math.max(0, +l.cantidadDisponible || 0), +l.cantidadOferta || 0));
      if (this._selectorPlantillaVenta) {
          this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
      }
      return true;
  }

  /**
   * NestoApp#299: true desde que se pulsa «Crear pedido» hasta que la petición sale (o se abandona). Mientras, el botón
   * está desactivado y una segunda pulsación no hace nada. Caso real (25/11/26): con la pregunta del Black Friday
   * delante, dos pulsaciones abrían dos flujos; el primero creaba el pedido y vaciaba la plantilla y el segundo
   * llamaba a crearPedido con null (TypeError «reading 'CreadoSinPasarValidacion'»).
   */
  public enviandoPedido = false;

  /**
   * NestoApp#299: el pedido que se va a enviar; si la plantilla ya está vacía (el pedido se acaba de enviar), lo dice
   * y devuelve null en vez de mandar un null a la API.
   */
  private async pedidoParaEnviar(): Promise<any | null> {
      const pedido = this.prepararPedido();
      if (pedido) {
          return pedido;
      }
      const alert = await this.alertCtrl.create({
          header: 'Sin pedido que enviar',
          message: MENSAJE_SIN_PEDIDO_QUE_ENVIAR,
          buttons: ['Ok']
      });
      await alert.present();
      return null;
  }

  public async crearPedido(): Promise<void> {
      if (this.enviandoPedido) {
          return;
      }
      this.enviandoPedido = true;
      try {
          await this.crearPedidoSinReentrada();
      } finally {
          this.enviandoPedido = false;
      }
  }

  private async crearPedidoSinReentrada(): Promise<void> {
      // Issue #179: sin dirección de entrega no hay pedido que mandar; avisamos en vez de
      // enviar un DTO a medias (o reventar montándolo).
      if (!await this.hayDireccionParaElPedido()) {
          return;
      }

      // Issue #129: backstop "oferta sin beneficio" (regresión #127). El servidor lo rechazaría
      // (NestoAPI ValidadorOfertaSinBeneficio) pero avisamos antes para no llegar hasta allí.
      const sinBeneficio = this.detectarOfertasSinBeneficio();
      if (sinBeneficio.length > 0) {
          const productos = sinBeneficio.map(p => `${p.producto} - ${p.texto}`).join('\n');
          const alert = await this.alertCtrl.create({
              header: 'Oferta sin beneficio',
              message: `La oferta personalizada no aplica ningún descuento en:\n${productos}\n\nSi quieres todas las unidades a ese precio, mételas sin oferta.`,
              buttons: ['Ok']
          });
          await alert.present();
          return;
      }

      // NestoApp#233 (NestoAPI#649): por ruta desde Algete, las muestras solo con lo que hay allí.
      if (!await this.ajustarMuestrasAAlgete()) {
          return;
      }

      // NestoApp#252: cada guardado nuevo vuelve a preguntar por la fecha lejana.
      this.confirmarFechaLejana = false;
      // NestoApp#293: y por la campaña «solo en stock» (la elección solo vale para los reintentos de ESTE guardado).
      this.campanaSoloEnStock = null;

      // Issue #150: en modo edición se guarda con PUT (modificar), no con POST (crear/ampliar).
      if (this.pedidoEnEdicionNumero != null) {
          // NestoApp#293: al modificar solo se pregunta si este guardado añade producto o sube alguna cantidad.
          if (cambioQueImportaAlStockDeCampana(this.prepararPedido()?.Lineas, this.lineasAlCargarEdicion)) {
              await this.preguntarCampanaSoloEnStock();
          }
          await this.guardarPedidoModificado(false);
          return;
      }

      // NestoApp#257 / NestoAPI#753: con cursos, ¿se le manda al cliente el correo (según su forma de pago)?
      if (this.hayCursosEnPedido) {
          this.enviarCorreoCursos = await this.preguntarCorreoCursos();
      }

      if (!this.pedidoPendienteSeleccionado) {
        // NestoApp#275: solo al crear (no al ampliar ni al modificar) y una vez por creación
        await this.avisarCondicionesCampana();
        // NestoApp#293: después de la del contado, la de la campaña «solo en stock» (siempre al crear)
        await this.preguntarCampanaSoloEnStock();
        await this.ejecutarCreacion();
      } else {
        await this.prepararYEjecutarAmpliacion();
      }
  }

  /**
   * NestoApp#275: si el pedido lleva productos de una campaña que exige pago al contado (la feria online) y no va al
   * contado, la API lo dice y se pregunta. «Sí» cambia los plazos a los propuestos (la forma de pago no se toca); «No»
   * lo deja como estaba. Si la llamada falla, no se avisa: nunca impide crear.
   */
  private async avisarCondicionesCampana(): Promise<void> {
      let aviso: AvisoCondicionesCampana | null = null;
      try {
          const peticion = peticionAvisoCondicionesCampana(this.prepararPedido(), this.esTarjetaPrepago());
          if (!peticion) {
              return;
          }
          aviso = await firstValueFrom(this.servicio.avisoCondicionesCampana(peticion));
      } catch {
          return;
      }
      if (!hayQueAvisarCondicionesCampana(aviso)) {
          return;
      }
      const cambiar = await new Promise<boolean>(async resolve => {
          const alert = await this.alertCtrl.create({
              header: 'Pago al contado',
              message: aviso.Mensaje,
              backdropDismiss: false,
              buttons: [
                  { text: 'No', role: 'cancel', handler: () => resolve(false) },
                  { text: 'Sí', handler: () => resolve(true) }
              ]
          });
          await alert.present();
      });
      this.firebaseAnalytics.logEvent('plantilla_venta_aviso_campana', { campana: aviso.Campana, cambia: cambiar });
      if (cambiar) {
          this.plazosPagoProtegido = null;
          this.plazosPago = aviso.PlazosPagoPropuestos.trim();
      }
  }

  /**
   * NestoApp#293 / NestoAPI#889 (Black Friday 2026): la elección del vendedor para lo que no hay en stock de una campaña
   * «solo en stock». null = sin elección (no viaja). Se respeta en los reintentos del mismo guardado (crear sin validar,
   * fecha lejana, modo no permitido…) y se olvida al empezar otro guardado o al reinicializar.
   */
  private campanaSoloEnStock: EleccionCampanaSoloEnStock | null = null;
  /** Las líneas del pedido tal como se cargó para editar (Nº de orden y cantidad), para saber si un guardado sube algo. */
  private lineasAlCargarEdicion: { id: number; producto: string; Cantidad: number; tipoLinea: number }[] = [];

  /**
   * Antes de guardar se consulta a la API con el pedido tal como va a ir; si de algún producto de la campaña no hay
   * bastante, se pregunta como en Nesto: «Sí» (por defecto) quita el descuento a lo que no hay; «No» lo mantiene todo.
   * Si la llamada falla (o la API es anterior), no se pregunta y se guarda como siempre.
   */
  private async preguntarCampanaSoloEnStock(): Promise<void> {
      this.campanaSoloEnStock = null;
      let aviso: AvisoCampanaSoloEnStock | null = null;
      try {
          const pedido = this.prepararPedido();
          if (!pedido) {
              return;
          }
          aviso = await firstValueFrom(this.servicio.avisoCampanaSoloEnStock(pedido));
      } catch {
          return;
      }
      if (!hayQuePreguntarCampanaSoloEnStock(aviso)) {
          return;
      }
      const quitar = await new Promise<boolean>(async resolve => {
          const alert = await this.alertCtrl.create({
              header: TITULO_CAMPANA_SOLO_EN_STOCK,
              message: textoPreguntaCampanaSoloEnStock(aviso),
              backdropDismiss: false,
              buttons: [
                  { text: 'No', role: 'cancel', handler: () => resolve(false) },
                  { text: 'Sí', handler: () => resolve(true) }
              ]
          });
          await alert.present();
      });
      this.campanaSoloEnStock = quitar ? 'QuitarDescuento' : 'MantenerDescuento';
      this.firebaseAnalytics.logEvent('plantilla_venta_campana_solo_en_stock', { campana: aviso.Campana, quita: quitar });
  }

  /**
   * NestoApp#257: pregunta, de usted, si se le manda al cliente el correo de sus cursos. El texto depende de la
   * forma de pago (TRN: datos de la transferencia; EFC: pagar en la tienda; resto: enlace de tarjeta).
   */
  private async preguntarCorreoCursos(): Promise<boolean> {
      return new Promise<boolean>(async resolve => {
          const alert = await this.alertCtrl.create({
              header: 'Correo de los cursos',
              message: textoPreguntaCorreoCursos(this.extraerCodigoFormaPago()),
              backdropDismiss: false,
              buttons: [
                  { text: 'No, sin correo', role: 'cancel', handler: () => resolve(false) },
                  { text: 'Sí, mandarlo', handler: () => resolve(true) }
              ]
          });
          await alert.present();
      });
  }

  /**
   * NestoApp#264 / NestoAPI#764: avisos no bloqueantes del pedido recién grabado (p. ej. el cliente cierra su día
   * de reparto). Se enseñan después de la confirmación; sin avisos (o con una API anterior) no sale nada.
   */
  private async avisarAvisosGrabacion(avisos: any[] | null | undefined): Promise<void> {
      const texto = textoAvisosPedido(avisos);
      if (!texto) {
          return;
      }
      const alert = await this.alertCtrl.create({ header: 'Ojo con este pedido', message: texto, buttons: ['Entendido'] });
      await alert.present();
      await alert.onDidDismiss();
  }

  /** El POST de «Crear pedido» (también el reintento tras confirmar la fecha lejana, #252). */
  private async ejecutarCreacion(): Promise<void> {
        let numeroPedido: string;
        const loading: any = await this.loadingCtrl.create({
            message: 'Creando Pedido...',
        });
        const pedido = await this.pedidoParaEnviar(); // NestoApp#299
        if (!pedido) {
            return;
        }
        await loading.present();
        this.servicio.crearPedido(pedido).subscribe(
            async data => {
                this.firebaseAnalytics.logEvent("plantilla_venta_crear_pedido", {pedido: data.numero});
                numeroPedido = data.numero;
                // NestoApp#206: si el vendedor ha marcado descontar el saldo a favor, el enlace sale
                // por la diferencia; si lo cubre entero, no se manda. En ambos casos hay que aplicar
                // después ese saldo al pedido en el extracto (no se compensa solo).
                const saldoDescontado = this.descontarSaldoAFavor && this.saldoAFavor ? this.saldoAFavor.Total : 0;
                const importeEnlace = this.importeEnlacePago;
                const mandarEnlace = this.esTarjetaPrepago() && this.mandarCobroTarjeta && importeEnlace > 0;
                const avisoSaldo = this.esTarjetaPrepago() && this.mandarCobroTarjeta && saldoDescontado > 0
                  ? textoSaldoAFavorAplicado(numeroPedido, saldoDescontado, importeEnlace)
                  : '';
                if (mandarEnlace) {
                  // Se copian antes: la plantilla se reinicializa antes de que conteste el cobro.
                  const clienteCobro = this.clienteSeleccionado.cliente.trim();
                  const correoCobro = this.cobroTarjetaCorreo;
                  const movilCobro = this.cobroTarjetaMovil;
                  const descripcionPago = 'Pedido ' + numeroPedido + ' de Nueva Visión';
                  this.servicio.crearPago({
                    Empresa: this.clienteSeleccionado.empresa?.trim(),
                    Cliente: clienteCobro,
                    Contacto: this.direccionSeleccionada.contacto?.toString().trim(),
                    Importe: importeEnlace,
                    Descripcion: descripcionPago,
                    Correo: correoCobro,
                    Movil: movilCobro,
                    // NestoAPI#849: el enlace guarda su pedido, sin depender del concepto.
                    PedidoRelacionado: pedidoRelacionadoDelEnlace(numeroPedido)
                  }).subscribe(
                      async d => {
                          this.firebaseAnalytics.logEvent("plantilla_venta_mandar_cobro_tarjeta", {pedido: data.numero});
                          // NestoAPI#679: avisos al crear el enlace (p. ej. el pedido va contra reembolso).
                          const avisosEnlace = textoAvisosEnlacePago(d);
                          if (avisosEnlace) {
                            const alertAvisos = await this.alertCtrl.create({ header: 'Ojo con el enlace de pago', message: avisosEnlace, buttons: ['Entendido'] });
                            await alertAvisos.present();
                          }
                          if (this.usuario.motorPagos === 'NestoPago') {
                            // Motor NestoPago: mostrar URL de pago al usuario
                            const enlace = d.UrlPaginaPago;
                            const alertCobro = await this.alertCtrl.create({
                              header: 'Enlace de cobro',
                              message: enlace,
                              buttons: [
                                {
                                  text: 'Copiar',
                                  handler: () => {
                                    navigator.clipboard.writeText(enlace);
                                  }
                                },
                                { text: 'Cerrar' }
                              ]
                            });
                            await alertCobro.present();
                          } else {
                            // Motor Paygold: enviar también por P2F
                            this.servicio.mandarCobroTarjeta(
                              correoCobro,
                              movilCobro,
                              importeEnlace,
                              numeroPedido,
                              clienteCobro
                            ).subscribe(
                              () => {},
                              err => console.log('Error enviando por Paygold:', err)
                            );
                          }
                      },
                      e => {
                          console.log(e);
                      }
                  )
                }
                if (this.recogerProducto) {
                  this.servicio.crearEtiquetaPendiente(
                    this.clienteSeleccionado.empresa.trim(),
                    +numeroPedido,
                    AGENCIA_LA_ELIGE_EL_COMPARADOR,
                    1
                  ).subscribe(
                    () => console.log('Etiqueta pendiente con recogida creada para pedido', numeroPedido),
                    err => console.error('Error creando etiqueta pendiente:', err)
                  );
                }
                // NestoApp#244 / NestoAPI#691: si la API ha separado el curso en otro pedido, se dice.
                const pedidosCreados = textoPedidosCreados(numeroPedido, data.PedidosAdicionales);
                // NestoApp#281 / NestoAPI#864: si se puede pagar a plazos, se ofrece aquí mismo (tope de 3 s: nunca retrasa más).
                const empresaPedido = (data.empresa ?? this.clienteSeleccionado?.empresa ?? '1').toString().trim();
                const plazos = mandarEnlace ? null : await firstValueFrom(this.pagoAPlazos.disponible(empresaPedido, numeroPedido, 3000)).catch(() => null);
                const botonesCreado: any[] = ['Ok'];
                if (plazos?.Disponible) {
                    botonesCreado.push({
                        text: `Pagar a plazos (${(plazos.NombreProveedor || 'a plazos').trim()})`,
                        handler: () => { this.pagoAPlazos.ofrecer(empresaPedido, numeroPedido, plazos); }
                    });
                }
                const alert = await this.alertCtrl.create({
                    header: 'Creado',
                    message: (pedidosCreados ? pedidosCreados : 'Pedido ' + numeroPedido + ' creado correctamente') + (avisoSaldo ? '. ' + avisoSaldo : ''),
                    buttons: botonesCreado,
                });
                await alert.present();
                // Issue #173: si el pedido nace de un borrador cargado, ofrecer borrarlo al
                // cerrar la alerta. Se captura antes de reinicializar, que limpia el campo.
                const borradorOrigen = this.borradorOrigen;
                this.borradorOrigen = null;
                this.reinicializar();
                alert.onDidDismiss().then(async () => {
                    await this.avisarAvisosGrabacion(data.AvisosGrabacion); // NestoApp#264
                    await this.avisarCursosNoCreados(data.AvisosCursos);
                    this.preguntarBorrarBorrador(numeroPedido, borradorOrigen);
                });
            },
            async error => {
                await loading.dismiss();
                await this.manejarErrorCreacionPedido(error, false);
            },
            async () => {
                await loading.dismiss();
            }
        );
  }

  /** NestoApp#244: los cursos que la API no ha podido crear (y por qué), para inscribir desde el evento. */
  private async avisarCursosNoCreados(avisos: string[] | null | undefined): Promise<void> {
      if (!avisos?.length) {
          return;
      }
      const alert = await this.alertCtrl.create({ header: 'Cursos', message: avisos.join('\n\n'), buttons: ['Entendido'] });
      await alert.present();
      await alert.onDidDismiss();
  }

  private async prepararYEjecutarAmpliacion(): Promise<void> {
        // Issue #121: avisar si la ampliación lleva fechas de entrega que no coinciden con
        // las del pedido existente, para que el usuario no mezcle fechas sin darse cuenta.
        const ampliacion = await this.pedidoParaEnviar(); // NestoApp#299
        if (!ampliacion) {
          return;
        }
        try {
          const pedidoExistente: any = await firstValueFrom(
            this.pedidoVentaService.cargarPedido(this.clienteSeleccionado.empresa, this.pedidoPendienteSeleccionado)
          );
          const fechasExistente = (pedidoExistente?.Lineas || []).filter(l => l.tipoLinea === 1).map(l => l.fechaEntrega);
          const fechasAmpliacion = (ampliacion.Lineas || []).filter(l => l.tipoLinea === 1).map(l => l.fechaEntrega);
          const conflicto = PlantillaVentaComponent.detectarConflictoFechasUnion(
            this.pedidoPendienteSeleccionado, fechasExistente, fechasAmpliacion
          );
          if (conflicto.hayConflicto) {
            const unificar = await this.confirmarUnificarFechas(conflicto.mensaje);
            if (unificar) {
              for (const linea of ampliacion.Lineas) {
                linea.fechaEntrega = conflicto.fechaDestino;
              }
            }
          }
        } catch (e) {
          // Si falla la carga del pedido existente, seguimos con el flujo de unir
          // (el backend devolverá el error original, sin pisar el comportamiento previo).
          console.warn('No se pudo comprobar fechas del pedido existente:', e);
        }

        await this.ejecutarAmpliacion(ampliacion, false);
  }

  // ---- NestoApp#252 / NestoAPI#712: aviso al grabar con fecha de entrega a más de 60 días ----

  /** true solo en el reintento después de que el vendedor conteste «Sí». */
  private confirmarFechaLejana: boolean = false;

  /**
   * Si el error es la pregunta de fecha lejana, la enseña tal cual con «Sí» / «No». Devuelve true si hay
   * que repetir la petición (ya con la confirmación), false si el vendedor dijo «No» (se vuelve a la
   * edición sin más errores) y null si el error era otro.
   */
  private preguntarFechaLejana(error: any): Promise<boolean | null> {
    const aviso = leerFechaEntregaLejana(error);
    if (!aviso) {
      return Promise.resolve(null);
    }
    return new Promise<boolean>(async resolve => {
      const alert = await this.alertCtrl.create({
        header: 'Fecha de entrega',
        message: aviso.mensaje,
        buttons: [
          { text: 'No', role: 'cancel', handler: () => { this.confirmarFechaLejana = false; resolve(false); } },
          { text: 'Sí', handler: () => { this.confirmarFechaLejana = true; resolve(true); } }
        ]
      });
      alert.onDidDismiss().then(() => resolve(false));
      await alert.present();
    });
  }

  /**
   * Issue #156: ejecuta la unión (ampliación) de un pedido. Si el backend responde con un
   * error de validación de precios/descuentos y el usuario tiene permiso, ofrece
   * "¿Desea ampliar el pedido de todas formas?" y reintenta con CreadoSinPasarValidacion=true,
   * igual que hace el flujo de crear pedido. Requiere el fix de servidor NestoAPI#324.
   */
  private async ejecutarAmpliacion(ampliacion: any, yaForzado: boolean): Promise<void> {
    const loading: any = await this.loadingCtrl.create({
      message: yaForzado ? 'Ampliando Pedido (sin validar)...' : 'Ampliando Pedido...',
    });
    await loading.present();
    this.servicio.unirPedidos(this.clienteSeleccionado.empresa, this.pedidoPendienteSeleccionado, ampliacion, yaForzado).subscribe(
      async data => {
        this.firebaseAnalytics.logEvent(yaForzado ? "plantilla_venta_ampliar_pedido_forzado" : "plantilla_venta_ampliar_pedido", { pedido: data.numero });
        await loading.dismiss();
        const alert = await this.alertCtrl.create({
          header: 'Ampliado',
          message: 'Pedido ' + data.numero + ' ampliado correctamente',
          buttons: ['Ok'],
        });
        await alert.present();
        // Issue #173: la ampliación también consume el borrador cargado.
        const borradorOrigen = this.borradorOrigen;
        this.borradorOrigen = null;
        this.reinicializar();
        alert.onDidDismiss().then(() => this.preguntarBorrarBorrador(data.numero, borradorOrigen));
      },
      async error => {
        await loading.dismiss();
        await this.manejarErrorAmpliacionPedido(error, ampliacion, yaForzado);
      },
      async () => {
        await loading.dismiss();
      }
    );
  }

  /**
   * Issue #156: gestiona el error al ampliar. Espejo de manejarErrorCreacionPedido.
   */
  private async manejarErrorAmpliacionPedido(error: ProcessedApiError, ampliacion: any, yaForzado: boolean): Promise<void> {
    // NestoApp#252: la fecha de entrega va a más de 60 días: se pregunta y, con «Sí», se repite confirmada.
    const fechaLejana = await this.preguntarFechaLejana(error);
    if (fechaLejana === true) {
      await this.ejecutarAmpliacion(conConfirmacionFechaLejana(ampliacion, true), yaForzado);
      return;
    }
    if (fechaLejana === false) {
      return;
    }
    if (await this.tratarModoServicioNoPermitido(error)) {
      return;
    }
    const mensaje = this.errorHandler.extractErrorMessage(error);
    const esErrorValidacion = this.esErrorDeValidacion(error, mensaje);
    const puedeForzar = this.usuario.permitirCrearPedidoConErroresValidacion && !yaForzado;

    if (esErrorValidacion && puedeForzar) {
      const alert = await this.alertCtrl.create({
        header: 'Error de Validación',
        message: mensaje + '\n\n¿Desea ampliar el pedido de todas formas?',
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Ampliar sin validar', handler: () => { this.ejecutarAmpliacion(ampliacion, true); } }
        ]
      });
      await alert.present();
    } else {
      const alert = await this.alertCtrl.create({
        header: 'Error',
        subHeader: 'No se ha podido ampliar el pedido',
        message: mensaje,
        buttons: ['Ok'],
      });
      await alert.present();
    }
  }

  public hayAlgunProducto(): boolean {
      return false;
  }

  /**
   * Issue #121: comprueba si la ampliación lleva fechas de entrega que no coinciden con ninguna
   * del pedido existente al que se va a unir. Función pura (sin estado) para poder testarla.
   * Las fechas se comparan normalizadas a YYYY-MM-DD (se ignora la parte horaria).
   */
  public static detectarConflictoFechasUnion(
    numeroPedidoExistente: number,
    fechasExistente: (string | Date)[],
    fechasAmpliacion: (string | Date)[]
  ): { hayConflicto: boolean; fechaDestino?: string; mensaje?: string } {
    const normalizar = (f: string | Date): string => {
      const d = f instanceof Date ? f : new Date(f);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    const formatear = (iso: string): string => {
      const [y, m, d] = iso.split('-');
      return `${d}/${m}/${y.slice(-2)}`;
    };
    const unicas = (arr: (string | Date)[]) =>
      Array.from(new Set((arr || []).filter(f => !!f).map(normalizar))).sort();

    const existentes = unicas(fechasExistente);
    const ampliacion = unicas(fechasAmpliacion);

    if (existentes.length === 0) return { hayConflicto: false };

    const noCoinciden = ampliacion.filter(f => !existentes.includes(f));
    if (noCoinciden.length === 0) return { hayConflicto: false };

    const fechaDestinoSoloFecha = existentes[0];
    const fechaDestino = `${fechaDestinoSoloFecha}T00:00:00`;
    const fechaDestinoTxt = formatear(fechaDestinoSoloFecha);
    const noCoincidenTxt = noCoinciden.map(formatear).join(', ');
    const opciones = `\n(Sí: poner todas las líneas para el ${fechaDestinoTxt} / No: dejar cada línea con su fecha)`;

    let mensaje: string;
    if (existentes.length === 1) {
      mensaje = `Todas las líneas del pedido ${numeroPedidoExistente} tienen fecha de entrega para el ${fechaDestinoTxt}, pero hay líneas para el ${noCoincidenTxt} en la ampliación. ¿Desea poner todas para el ${fechaDestinoTxt}?` + opciones;
    } else {
      const existentesTxt = existentes.map(formatear).join(', ');
      mensaje = `El pedido ${numeroPedidoExistente} tiene líneas con fechas de entrega ${existentesTxt} y la ampliación añade líneas para el ${noCoincidenTxt}, que no coinciden. ¿Desea poner las líneas de la ampliación para el ${fechaDestinoTxt}?` + opciones;
    }

    return { hayConflicto: true, fechaDestino, mensaje };
  }

  private async confirmarUnificarFechas(mensaje: string): Promise<boolean> {
    return new Promise<boolean>(async resolve => {
      const alert = await this.alertCtrl.create({
        header: 'Fechas de entrega distintas',
        message: mensaje,
        buttons: [
          { text: 'No', role: 'cancel', handler: () => resolve(false) },
          { text: 'Sí', handler: () => resolve(true) }
        ]
      });
      await alert.present();
    });
  }

  public reinicializar(): void {
      this.regaloPrimerPedidoPreguntado = null; // NestoApp#309
      this.regaloPrimerPedido = null;
      this.campanaSoloEnStock = null; // NestoApp#293
      this.lineasAlCargarEdicion = [];
      this.clienteSeleccionado = null;
      this._selectorClientes.resetearFiltros();
      this.productosResumen = null;
      this.direccionSeleccionada = null;
      this.fechaEntrega = this.fechaMinima;
      this.swiper.slideTo(0);
      this.swiper.allowSlideNext = false;
      this.pedidoPendienteSeleccionado = undefined;
      this.listaPedidosPendientes = undefined;
      this.regalosSeleccionados = [];
      this.productosBonificablesCount = -1; // Resetear verificación de productos bonificables
      this.suPedido = '';
      this.suPedidoObligatorio = false; // NestoApp#255
      this.clienteSuPedidoObligatorio = null;
      this.enviarCorreoCursos = null; // NestoApp#257
      this.verDetalleFechaEntrega = false; // NestoApp#266
      this.resultadoPortes = null;
      this.textoPortes = '';
      this.portesGratis = false;
      this.noCobrarComisionReembolso = false;
      this.recogeEnTiendaMarcado = false; // NestoApp#205
      this.recogerProducto = false;
      this.sustitucionesRechazadas.clear(); // NestoApp#220
      this.fechaEntregaAgencia = null; // NestoApp#215
      this.peticionFechaEntregaAgencia++;
      // NestoApp#222
      this.chequeRegalo = null;
      this.usarChequeRegalo = false;
      this.clienteChequeRegalo = null;
      this.cupones = [];
      this.codigoCuponElegido = null;
      this.clienteCupones = null;
      // NestoApp#206
      this.saldoAFavor = null;
      this.descontarSaldoAFavor = false;
      // Issue #150: salir del modo edición.
      this.pedidoEnEdicionNumero = null;
      this.modoServicioGuardadoEdicion = null;
      this.edicionMetaLineas.clear();
      this.edicionMetaRegalos.clear();
      this.lineasEnAlbaranOFactura = 0;
      // Issue #173: la plantilla limpia deja de apuntar al borrador cargado.
      this.borradorOrigen = null;
      // NestoApp#174: el próximo pedido vuelve a nacer en el modo por defecto.
      this.modoServicioSeleccionado = null;
      this.claveDireccionModo = null; // NestoApp#230
      // NestoApp#169: las sugerencias son del pedido que se acaba de cerrar.
      this.sugerenciasOfertas = [];
      this.verSugerenciasOfertas = false;
      // NestoApp#184: el próximo pedido vuelve a aceptar la sugerencia del servidor.
      this.modoServicioElegidoPorUsuario = false;
      this.modoServicioDeBorradorSinOrigen = null; // NestoApp#269
      this.modoServicioSugeridoServidor = null;
      this.modosServicio = null;
      this.motivoModoServicio = '';
      // NestoApp#197
      this.modoFacturacionSeleccionado = null;
      this.modoFacturacionEdicion = null;
      this.sugerenciaFacturacion = null;
      this.huellaFacturacion = '';
      // NestoApp#242
      this.opcionesModos = null;
      this.servirPendienteAlHaberStock = false;
      this.servirPendienteTocado = false;
      // NestoApp#245 / #250 / #252
      this.motivoEsRecomendacion = false;
      this.modoServicioCorregido = false;
      this.confirmarFechaLejana = false;
  }
      
  get importePortesMostrar(): number {
      if (!this.resultadoPortes || this.portesGratis) return 0;
      return this.resultadoPortes.ImportePortes || 0;
  }

  get esContraReembolso(): boolean {
      return this.resultadoPortes?.EsContraReembolso === true;
  }

  get importeComisionReembolso(): number {
      return this.resultadoPortes?.ComisionReembolso || 0;
  }

  get permitirNoCobrarComisionReembolso(): boolean {
      return this.esContraReembolso && new Date() < new Date(2026, 8, 1); // Antes de 2026-09-01
  }

  get textoReembolso(): string {
      const comision = this.importeComisionReembolso;
      if (comision > 0) {
          return `Comisión contra reembolso: ${comision.toFixed(2)}€`;
      }
      return 'Pedido con pago contra reembolso';
  }

  get totalPedido(): number {
      // Issue #130: los getters expuestos al template tienen que ser robustos a estados
      // intermedios (sin dirección/selector aún). Cualquier excepción aquí se repite en
      // bucle por change detection y, con #123 activo, inunda ELMAH (1200 errores/min).
      if (!this.direccionSeleccionada || !this._selectorPlantillaVenta) return 0;
      const subtotal = this.direccionSeleccionada.iva ? this._selectorPlantillaVenta.totalPedido : this._selectorPlantillaVenta.baseImponiblePedido;
      let total = subtotal;
      const portes = this.importePortesMostrar;
      if (portes > 0) {
          const portesConIva = this.direccionSeleccionada.iva ? portes * 1.21 : portes;
          total += portesConIva;
      }
      const comision = this.noCobrarComisionReembolso ? 0 : this.importeComisionReembolso;
      if (comision > 0) {
          const comisionConIva = this.direccionSeleccionada.iva ? comision * 1.21 : comision;
          total += comisionConIva;
      }
      total -= this.descuentoChequeRegalo; // NestoApp#222
      total -= this.cuponAplicado?.Importe ?? 0; // NestoApp#217: el importe del cupón ya lleva el IVA
      return total;
  }

  get baseImponiblePedido(): number {
      return this._selectorPlantillaVenta?.baseImponiblePedido ?? 0;
  }

  get baseImponibleParaPortes(): number {
      return this._selectorPlantillaVenta?.baseImponibleParaPortes ?? 0;
  }

  public cambiarIVA(): void {
      if (!this.direccionSeleccionada) { return; } // Issue #179
      this.direccionSeleccionada.iva = this.direccionSeleccionada.iva ? undefined : this.iva;
      this.calcularPortes();
  }

  /*
  private ajustarFechaEntrega(fecha: Date): Promise<Date> {
      console.log("Ajustar fecha");
      fecha.setHours(fecha.getHours() - fecha.getTimezoneOffset() / 60);
      return new Promise<any>((resolve, reject) => {        
        this.servicio.calcularFechaEntrega(fecha, this.direccionSeleccionada ? this.direccionSeleccionada.ruta : "FW", this.almacen)
          .subscribe(
            data => {
                if (data && typeof data === 'string') {
                    // Convertir la cadena de fecha a un objeto Date
                    const fechaConvertida = new Date(data);
              
                    // Ajustar la fecha según sea necesario
                    fechaConvertida.setHours(fechaConvertida.getHours() - fechaConvertida.getTimezoneOffset() / 60);
              
                    return fechaConvertida;
                  } else {
                    throw new Error('El resultado no es una cadena de fecha válida.');
                  }
            },
            async error => {
              let alert = await this.alertCtrl.create({
                message: 'Error',
                subHeader: 'No se ha podido ajustar la fecha de entrega:\n' + this.errorHandler.extractErrorDetail(error),
                buttons: ['Ok'],
              });
              await alert.present();
              reject(error);
            }
          );
      });
  }
  */
  private ajustarFechaEntrega(fecha: Date): Promise<Date> {
    console.log("Ajustar fecha");
    fecha.setHours(fecha.getHours() - fecha.getTimezoneOffset() / 60);

    return new Promise<Date>((resolve, reject) => {
        this.servicio.calcularFechaEntrega(fecha, this.direccionSeleccionada ? this.direccionSeleccionada.ruta : "FW", this.almacen)
            .subscribe(
                data => {
                    if (data && typeof data === 'string') {
                        // Convertir la cadena de fecha a un objeto Date
                        const fechaConvertida = new Date(data);

                        // Ajustar la fecha según sea necesario
                        fechaConvertida.setHours(fechaConvertida.getHours() - fechaConvertida.getTimezoneOffset() / 60);

                        resolve(fechaConvertida);
                    } else {
                        reject(new Error('El resultado no es una cadena de fecha válida.'));
                    }
                },
                error => {
                    reject(error);
                }
            );
        });
    }

  public abrirDetalle(producto: any, almacen: string): void {
    // NestoApp#244: un curso no tiene detalle de cantidad y precio: se elige evento y modalidad.
    if (esLineaCurso(producto)) {
      this.elegirEventoCurso(producto);
      return;
    }
    this._selectorPlantillaVenta.abrirDetalle(producto, almacen);
  }

  // ---- NestoApp#244 / NestoAPI#691 (Nesto#543): vender cursos desde la plantilla ----

  public readonly avisoCursoPrepago = AVISO_CURSO_PREPAGO;

  /** Hay algún curso en el pedido: se avisa de que va aparte con prepago. */
  get hayCursosEnPedido(): boolean {
    return (this.productosResumen || []).some(l => esLineaCurso(l) && (+l.cantidad > 0));
  }

  public readonly avisoFormacionAparte = AVISO_FORMACION_APARTE;

  /**
   * NestoApp#290 (incidencia 1398): el pedido mezcla productos y formación sin evento: la API saca la formación a un
   * pedido aparte (serie CV). Solo formación es un único pedido, como siempre: no se avisa.
   */
  get hayFormacionAparte(): boolean {
    const lineas = (this.productosResumen || []).filter(l => (+l.cantidad > 0) || (+l.cantidadOferta > 0));
    return lineas.some(l => esLineaFormacion(l)) && lineas.some(l => !esLineaFormacion(l));
  }

  /** «Masterclass PDRN · sáb 15/11/2026 10:00 · Presencial en REI · Con cupón de productos: 100 €». */
  public textoCursoLinea(linea: any): string {
    return (linea?.textoEvento || '').toString();
  }

  /**
   * Al tocar un curso (en la búsqueda o en el resumen) se elige el evento (si hay varios) y siempre la
   * modalidad; la línea queda con 1 unidad al importe de la modalidad, sin descuentos. Si se cancela y la
   * línea no tenía evento, se quita del pedido.
   */
  public async elegirEventoCurso(linea: any): Promise<void> {
    if (!linea || !this.clienteSeleccionado) {
      return;
    }
    const empresa = (this.clienteSeleccionado.empresa || '1').toString().trim();
    let eventos: EventoCurso[] = [];
    try {
      eventos = await firstValueFrom(this.eventosService.leerEventosPorProducto(empresa, linea.producto));
    } catch (error) {
      eventos = [];
    }
    if (!eventos.length) {
      if (!linea.eventoId) {
        linea.cantidad = 0;
      }
      const aviso = await this.alertCtrl.create({
        header: 'Curso sin eventos',
        message: `Ahora mismo no hay ningún evento próximo con plazas para «${(linea.texto || linea.producto || '').toString().trim()}».`,
        buttons: ['Ok']
      });
      await aviso.present();
      this.refrescarTrasCurso();
      return;
    }
    const modal = await this.modalCtrl.create({
      component: ModalElegirCursoComponent,
      componentProps: { titulo: (linea.texto || linea.producto || '').toString().trim(), eventos, eventoId: linea.eventoId ?? null, modalidad: linea.modalidadEvento ?? null }
    });
    await modal.present();
    const { data, role } = await modal.onDidDismiss();
    if (role === 'elegido' && data?.evento && data?.modalidad) {
      this.aplicarCursoALinea(linea, data.evento, data.modalidad, data.texto);
    } else if (role === 'quitar' || !linea.eventoId) {
      linea.cantidad = 0;
      linea.cantidadOferta = 0;
    }
    this.refrescarTrasCurso();
  }

  /** La línea del curso: 1 unidad al importe de la modalidad, sin descuento ni oferta (la API lo comprueba). */
  public aplicarCursoALinea(linea: any, evento: EventoCurso, modalidad: ModalidadEventoCurso, texto?: string): void {
    linea.cantidad = 1;
    linea.cantidadOferta = 0;
    linea.precio = +modalidad.Importe || 0;
    linea.precioEstaModificado = true;
    linea.descuento = 0;
    linea.aplicarDescuento = false;
    linea.aplicarDescuentoFicha = false;
    linea.personalizarOferta = false;
    linea.eventoId = evento.Id;
    linea.modalidadEvento = modalidad.Modalidad;
    linea.textoEvento = texto || `${evento.Titulo} · ${modalidad.Nombre}: ${modalidad.Importe} €`;
    linea.esCurso = true;
    this.firebaseAnalytics.logEvent('plantilla_venta_elegir_curso', { producto: linea.producto, evento: evento.Id, modalidad: modalidad.Modalidad });
  }

  private refrescarTrasCurso(): void {
    if (this.productosResumen && this._selectorPlantillaVenta) {
      this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
      this.calcularPortes();
    }
    this.sugerenciasProductos.programar();
  }

  public esTarjetaPrepago(): boolean {
      return this.iva && this.formaPago == "TAR" && this.plazosPago == "PRE";
  }
/*
  public cargarCorreoYMovilTarjeta() {
      this.servicio.leerCliente(this.clienteSeleccionado.empresa, this.clienteSeleccionado.cliente, this.direccionSeleccionada.contacto)
      .subscribe(
        data => {
            var cliente = data;
            var telefonos = cliente.telefono.split("/");
            this.cobroTarjetaMovil = telefonos.find(x => x.startsWith("6") || x.startsWith("7") || x.startsWith("8"));
            var personaContacto = cliente.personasContacto.find(x => x.facturacionElectronica);
            if (personaContacto){
                this.cobroTarjetaCorreo = personaContacto.correoElectronico;
            }
            
            if (!this.cobroTarjetaCorreo){
                personaContacto = cliente.personasContacto.find(x => x.correoElectronico)
                if (personaContacto){
                    this.cobroTarjetaCorreo = personaContacto.correoElectronico;    
                }
            }
        },
        async error => {
            let alert = await this.alertCtrl.create({
                message: 'Error',
                subHeader: 'No se han podido cargar los datos del cliente:\n' + this.errorHandler.extractErrorDetail(error),
                buttons: ['Ok'],
            });
            await alert.present();
        }
    )    
  }
*/
  public async calcularFechaMinima(){
    const fecha = await this.ajustarFechaEntrega(this.hoySinHora);
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    this.fechaMinima = `${y}-${m}-${d}`;
    this.fechaEntrega = this.fechaMinima;
  }

  public async cargarCorreoYMovilTarjeta() {
    try {
      const data = await this.servicio.leerCliente(this.clienteSeleccionado.empresa, this.clienteSeleccionado.cliente, this.direccionSeleccionada.contacto).toPromise();
  
      const cliente = data;
      const telefonos = cliente.Telefono.split("/");
      this.cobroTarjetaMovil = telefonos.find(x => x.startsWith("6") || x.startsWith("7") || x.startsWith("8"));
  
      const personaContactoFacturacion = cliente.PersonasContacto.find(x => x.FacturacionElectronica);
      if (personaContactoFacturacion) {
        this.cobroTarjetaCorreo = personaContactoFacturacion.CorreoElectronico;
      }
  
      if (!this.cobroTarjetaCorreo) {
        const personaContactoCorreo = cliente.PersonasContacto.find(x => x.CorreoElectronico);
        if (personaContactoCorreo) {
          this.cobroTarjetaCorreo = personaContactoCorreo.CorreoElectronico;
        }
      }
    } catch (error) {
      const alert = await this.alertCtrl.create({
        message: 'Error',
        subHeader: 'No se han podido cargar los datos del cliente:\n' + this.errorHandler.extractErrorDetail(error),
        buttons: ['Ok'],
      });
      await alert.present();
    }
  }
  public noSePuedeCrearPedido(): boolean {
    // Issue #179: lo llama el [disabled] del botón en cada ciclo de change detection, así que
    // tiene que aguantar la slide de pago sin dirección (si no, ELMAH se llena en bucle).
    if (!this.direccionSeleccionada || !this.clienteSeleccionado || this.enviandoPedido) { // #299: ni mientras se envía
      return true;
    }
    return this.direccionSeleccionada.iva && ((!this.clienteSeleccionado.cifNif && !this.esPresupuesto) || !this.formaPago || !this.plazosPago);
  }

  /** NestoApp#189: con recibo bancario se enseña qué cuenta se va a cargar. */
  get esReciboBancario(): boolean {
    return this.extraerCodigoFormaPago() === 'RCB';
  }

  /** NestoApp#189: la cuenta viaja en la dirección de entrega (es lo que manda prepararPedido). */
  public cambiarCCC(numero: string): void {
    if (this.direccionSeleccionada) {
      this.direccionSeleccionada.ccc = numero;
    }
  }

  public cambiarFormaPago(nuevaFormaPago: string) {
    // Si hay un valor protegido del borrador, ignorar el evento del selector
    if (this.formaPagoProtegida) {
      if (nuevaFormaPago !== this.formaPagoProtegida) {
        return; // Ignorar - el selector está emitiendo su valor inicial
      }
      // Si coincide con el valor protegido, limpiar la protección
      this.formaPagoProtegida = null;
    }
    this.formaPago = nuevaFormaPago;
    this.calcularPortes();
    this.pedirModoFacturacionSugerido(); // NestoApp#241: al contado «Al completar» deja de valer
  }

  public cambiarPlazosPago(nuevosPlazos: string) {
    // Si hay un valor protegido del borrador, ignorar el evento del selector
    if (this.plazosPagoProtegido) {
      if (nuevosPlazos !== this.plazosPagoProtegido) {
        return; // Ignorar - el selector está emitiendo su valor inicial
      }
      // Si coincide con el valor protegido, limpiar la protección
      this.plazosPagoProtegido = null;
    }
    this.plazosPago = nuevosPlazos;
    this.comprobarSiSePuedeServirPorGlovo();
    this.calcularPortes();
    this.pedirModoFacturacionSugerido(); // NestoApp#197
  }

  public mandarCobroTarjeta: boolean;
  public cobroTarjetaCorreo: string;
  public cobroTarjetaMovil: string;

  // NestoApp#206 (Nesto#505): lo que el cliente tiene a su favor. Solo se informa; se descuenta del
  // enlace únicamente si el vendedor lo marca (puede ser una entrega a cuenta de otro pedido).
  public saldoAFavor: SaldoAFavor | null = null;
  public descontarSaldoAFavor: boolean = false;
  public readonly textoMovimientoAFavor = textoMovimientoAFavor;
  public readonly formatearEuros = formatearEuros;

  public alCambiarMandarCobroTarjeta(valor: boolean): void {
    this.mandarCobroTarjeta = valor;
    if (valor) {
      this.cargarSaldoAFavor();
    } else {
      this.descontarSaldoAFavor = false;
    }
  }

  public cargarSaldoAFavor(cliente: string = this.clienteSeleccionado?.cliente): void {
    this.saldoAFavor = null;
    this.descontarSaldoAFavor = false;
    const numero = (cliente || '').toString().trim();
    if (!numero) {
      return;
    }
    this.servicio.leerSaldoAFavor(numero).subscribe(saldo => {
      this.saldoAFavor = saldo && saldo.Total > 0 ? saldo : null;
    });
  }

  // NestoApp#222 (NestoAPI#593 c5): cheque regalo del cliente. Se enseña siempre que lo tenga;
  // solo se canjea si el vendedor lo marca (añade la línea del cheque y el servidor la normaliza).
  public chequeRegalo: ChequeRegaloCliente | null = null;
  public usarChequeRegalo: boolean = false;
  private clienteChequeRegalo: string | null = null;

  public cargarChequeRegalo(cliente: any): void {
    const clave = cliente?.cliente ? `${(cliente.empresa ?? '').toString().trim()}/${cliente.cliente.toString().trim()}` : null;
    if (clave === this.clienteChequeRegalo) {
      return;
    }
    this.clienteChequeRegalo = clave;
    this.chequeRegalo = null;
    this.usarChequeRegalo = false;
    if (!clave) {
      return;
    }
    this.servicio.leerChequeRegalo(cliente.empresa.toString().trim(), cliente.cliente.toString().trim()).subscribe(cheque => {
      if (clave === this.clienteChequeRegalo) {
        this.chequeRegalo = cheque;
      }
    });
  }

  // NestoApp#217 (NestoAPI#613): cupones del cliente. Se enseñan siempre; solo se aplica el que
  // elija el vendedor (uno por pedido).
  public cupones: CuponCliente[] = [];
  public codigoCuponElegido: string | null = null;
  private clienteCupones: string | null = null;

  /** NestoApp#255: si el cliente exige el P.O., para resaltar «Su pedido» antes de que la API lo rechace. */
  public cargarSuPedidoObligatorio(cliente: any): void {
    const clave = cliente?.cliente ? `${(cliente.empresa ?? '').toString().trim()}/${cliente.cliente.toString().trim()}` : null;
    if (clave === this.clienteSuPedidoObligatorio) {
      return;
    }
    this.clienteSuPedidoObligatorio = clave;
    this.suPedidoObligatorio = false;
    if (!clave) {
      return;
    }
    this.servicio.leerSuPedidoObligatorio(cliente.empresa.toString().trim(), cliente.cliente.toString().trim(),
        (cliente.contacto ?? '0').toString().trim()).subscribe(exige => {
      if (clave === this.clienteSuPedidoObligatorio) {
        this.suPedidoObligatorio = !!exige;
      }
    });
  }

  /** NestoApp#255: falta el P.O. de un cliente que lo exige (se resalta; la API lo rechaza igual). */
  get faltaSuPedidoObligatorio(): boolean {
    return this.suPedidoObligatorio && !(this.suPedido || '').trim();
  }

  /** NestoApp#256: la condición del cupón aplicado, con el mínimo que diga la API (0 = sin mínimo). */
  get textoPedidoMinimoCupon(): string {
    return textoPedidoMinimoCupon(this.cuponAplicado, importe => this.formatearEuros(importe));
  }

  public cargarCupones(cliente: any): void {
    const clave = cliente?.cliente ? `${(cliente.empresa ?? '').toString().trim()}/${cliente.cliente.toString().trim()}` : null;
    if (clave === this.clienteCupones) {
      return;
    }
    this.clienteCupones = clave;
    this.cupones = [];
    this.codigoCuponElegido = null;
    if (!clave) {
      return;
    }
    this.servicio.leerCupones(cliente.empresa.toString().trim(), cliente.cliente.toString().trim()).subscribe(cupones => {
      if (clave === this.clienteCupones) {
        this.cupones = cupones || [];
      }
    });
  }

  /** Al editar un pedido que ya lleva un cupón, no se puede poner otro (uno por pedido). */
  get cuponYaEnPedido(): boolean {
    return (this.productosResumen || []).some(l => esLineaCupon(l, this.cupones));
  }

  get cuponesParaAplicar(): CuponCliente[] {
    return this.cuponYaEnPedido ? [] : cuponesUsables(this.cupones);
  }

  get cuponAplicado(): CuponCliente | null {
    return this.cuponesParaAplicar.find(c => c.Codigo === this.codigoCuponElegido) ?? null;
  }

  /** Tocar el elegido lo quita: así se puede dejar sin cupón. */
  public elegirCupon(cupon: CuponCliente): void {
    this.codigoCuponElegido = this.codigoCuponElegido === cupon.Codigo ? null : cupon.Codigo;
  }

  /** La línea del cheque ya está en el pedido (al editar uno en el que se canjeó). */
  get chequeRegaloYaEnPedido(): boolean {
    return (this.productosResumen || []).some(l => esLineaChequeRegalo(l, this.chequeRegalo));
  }

  get puedeUsarChequeRegalo(): boolean {
    return !!this.chequeRegalo?.SePuedeUsar && !this.chequeRegaloYaEnPedido;
  }

  /** Lo que se descuenta del total que se enseña (con IVA si el pedido lo lleva). */
  get descuentoChequeRegalo(): number {
    if (!this.usarChequeRegalo || !this.puedeUsarChequeRegalo) {
      return 0;
    }
    return this.direccionSeleccionada?.iva ? this.chequeRegalo.Importe * 1.21 : this.chequeRegalo.Importe;
  }

  get faltaParaMinimoChequeRegalo(): number {
    if (!this.chequeRegalo) {
      return 0;
    }
    return faltaParaMinimoCheque(baseComputableCheque(this.productosResumen, this.chequeRegalo), this.chequeRegalo);
  }

  get hayPendienteDePago(): boolean {
    return hayPendienteDePago(this.saldoAFavor);
  }

  /** Por cuánto sale el enlace de pago. */
  get importeEnlacePago(): number {
    return importeEnlacePago(this.totalPedido, this.saldoAFavor, this.descontarSaldoAFavor);
  }

  private redondea(value) {
    return Number(Math.round(value * 100) / 100);
  }

  /**
   * Maneja errores de creación de pedido, permitiendo forzar si el usuario tiene permiso
   */
  private async manejarErrorCreacionPedido(error: ProcessedApiError, yaForzado: boolean): Promise<void> {
    // NestoApp#252: la fecha de entrega va a más de 60 días: se pregunta y, con «Sí», se repite confirmada.
    const fechaLejana = await this.preguntarFechaLejana(error);
    if (fechaLejana === true) {
      await (yaForzado ? this.crearPedidoForzado() : this.ejecutarCreacion());
      return;
    }
    if (fechaLejana === false) {
      return;
    }
    // NestoApp#197: el 400 de modo de facturación no permitido es texto plano; se enseña como
    // cualquier error y se vuelve a pedir la sugerencia para que el selector diga qué vale.
    this.pedirModoFacturacionSugerido(true);
    if (await this.tratarModoServicioNoPermitido(error)) {
      return;
    }
    const mensaje = this.errorHandler.extractErrorMessage(error);

    // Verificar si es un error de validación (formato nuevo o antiguo)
    const esErrorValidacion = this.esErrorDeValidacion(error, mensaje);
    const puedeForzar = this.usuario.permitirCrearPedidoConErroresValidacion && !yaForzado;

    if (esErrorValidacion && puedeForzar) {
      // Mostrar diálogo con opción de forzar
      const alert = await this.alertCtrl.create({
        header: 'Error de Validación',
        message: mensaje + '\n\n¿Desea crear el pedido de todas formas?',
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel'
          },
          {
            text: 'Crear sin validar',
            handler: () => {
              this.crearPedidoForzado();
            }
          }
        ]
      });
      await alert.present();
    } else if (esErrorValidacion && !this.usuario.permitirCrearPedidoConErroresValidacion && !this.pedidoPendienteSeleccionado) {
      // NestoApp#280 (Novedades 1258, como Nesto): quien no puede crearlo «de todos modos» puede pedir autorización
      // con el pedido tal cual. Sustituye al error de siempre; la plantilla se queda como estaba.
      const alert = await this.alertCtrl.create({
        header: TITULO_PEDIDO_NO_VALIDO,
        message: textoOfrecerAutorizacion(mensaje),
        buttons: [
          {
            text: 'Cerrar',
            role: 'cancel',
            handler: async () => {
              await this.ofrecerGuardarBorrador(mensaje);
            }
          },
          {
            text: TITULO_PEDIR_AUTORIZACION,
            handler: () => {
              this.pedirAutorizacionPedido();
            }
          }
        ]
      });
      await alert.present();
    } else {
      // Error normal, mostrar mensaje y ofrecer guardar borrador (Issue #77)
      const alert = await this.alertCtrl.create({
        header: 'Error',
        subHeader: 'No se ha podido crear el pedido',
        message: mensaje,
        buttons: [
          {
            text: 'Ok',
            handler: async () => {
              // Ofrecer guardar borrador después de cerrar el error
              await this.ofrecerGuardarBorrador(mensaje);
            }
          }
        ]
      });
      await alert.present();
    }
  }

  /**
   * NestoApp#280 / #290 (Novedades 1258, gemela de Nesto): pide autorización del pedido que la validación de ofertas y
   * descuentos ha rechazado. Comentario opcional; la API vuelve a validar, guarda el pedido tal cual y avisa a quien puede
   * autorizarlo. Al resolverse llega una push y se ve en «Autorizaciones de pedidos».
   */
  public async pedirAutorizacionPedido(): Promise<void> {
    const comentario = await new Promise<string | null>(async resolve => {
      const alert = await this.alertCtrl.create({
        header: TITULO_PEDIR_AUTORIZACION,
        message: PREGUNTA_COMENTARIO_AUTORIZACION,
        backdropDismiss: false,
        inputs: [{ name: 'comentario', type: 'textarea', placeholder: 'Comentario (opcional)', attributes: { maxlength: LONGITUD_MAXIMA_TEXTO_AUTORIZACION } }],
        buttons: [
          { text: 'Cancelar', role: 'cancel', handler: () => resolve(null) },
          {
            text: TITULO_PEDIR_AUTORIZACION,
            handler: (datos: any) => {
              if (falloTextoAutorizacion(datos?.comentario, false)) {
                return false;
              }
              resolve((datos?.comentario || '').toString().trim());
              return true;
            }
          }
        ]
      });
      await alert.present();
    });
    if (comentario == null) {
      return;
    }
    await this.enviarAutorizacionPedido(comentario);
  }

  public async enviarAutorizacionPedido(comentario: string): Promise<void> {
    const pedido = this.prepararPedido();
    if (!pedido) {
      return;
    }
    const loading = await this.loadingCtrl.create({ message: 'Pidiendo la autorización...' });
    await loading.present();
    let texto: string;
    let pedida = false;
    try {
      const solicitud = await firstValueFrom(this.autorizacionesPedido.pedir(pedido, comentario));
      pedida = true;
      texto = textoAutorizacionPedida(solicitud?.Destinatarios);
      this.firebaseAnalytics.logEvent('plantilla_venta_pedir_autorizacion', { id: solicitud?.Id });
    } catch (error) {
      pedida = esYaSolicitada(error);
      texto = pedida ? MENSAJE_YA_SOLICITADA : mensajeErrorAutorizacion(error);
    }
    await loading.dismiss();
    const botones: any[] = ['Ok'];
    if (pedida) {
      botones.push({ text: 'Ver mis solicitudes', handler: () => { this.nav.navigateForward('autorizaciones-pedido'); } });
    }
    const alert = await this.alertCtrl.create({ header: TITULO_PEDIR_AUTORIZACION, message: texto, buttons: botones });
    await alert.present();
  }

  /**
   * Crea el pedido forzando la validación
   */
  private async crearPedidoForzado(): Promise<void> {
    const loading = await this.loadingCtrl.create({
      message: 'Creando Pedido (sin validar)...',
    });
    const pedido = await this.pedidoParaEnviar(); // NestoApp#299
    if (!pedido) {
      return;
    }
    await loading.present();

    this.servicio.crearPedido(pedido, true).subscribe(
      async data => {
        this.firebaseAnalytics.logEvent("plantilla_venta_crear_pedido_forzado", { pedido: data.numero });
        const alert = await this.alertCtrl.create({
          header: 'Creado',
          message: 'Pedido ' + data.numero + ' creado correctamente',
          buttons: ['Ok']
        });
        await alert.present();
        await loading.dismiss();
        // Issue #173: mismo ofrecimiento que en el flujo normal de crear.
        const borradorOrigen = this.borradorOrigen;
        this.borradorOrigen = null;
        this.reinicializar();
        alert.onDidDismiss().then(async () => {
          await this.avisarAvisosGrabacion(data?.AvisosGrabacion); // NestoApp#264, #293: también al crear sin validar
          this.preguntarBorrarBorrador(data.numero, borradorOrigen);
        });
      },
      async error => {
        await loading.dismiss();
        // Ya no intentar forzar de nuevo
        await this.manejarErrorCreacionPedido(error, true);
      },
      async () => {
        await loading.dismiss();
      }
    );
  }

  /**
   * Issue #150: guarda el pedido en edición con PUT. Ante un error de validación de
   * precios/descuentos ofrece guardar de todas formas (como el flujo de crear); el bloqueo
   * de líneas con picking del servidor llega como error normal y se muestra tal cual.
   */
  private async guardarPedidoModificado(yaForzado: boolean, confirmaciones: ConfirmacionesModificacion = {}): Promise<void> {
      const loading: any = await this.loadingCtrl.create({
          message: yaForzado ? 'Modificando Pedido (sin validar)...' : 'Modificando Pedido...',
      });
      const pedido = await this.pedidoParaEnviar(); // NestoApp#299
      if (!pedido) {
          return;
      }
      // NestoApp#311 / #310: la app sabe preguntar por los productos repetidos y por el pedido que se queda sin líneas.
      pedido.AvisaRepetidos = true;
      if (confirmaciones.repetidos) {
          pedido.ConfirmarRepetidos = true;
      }
      if (confirmaciones.borrar) {
          pedido.SiQuedaSinLineas = SI_QUEDA_SIN_LINEAS_BORRAR;
      }
      if (confirmaciones.anularInscripciones) {
          pedido.ConfirmarAnularInscripcionesEventos = true;
      }
      await loading.present();
      this.servicio.modificarPedido(pedido, yaForzado).subscribe(
          async data => {
              this.firebaseAnalytics.logEvent(yaForzado ? 'plantilla_venta_modificar_pedido_forzado' : 'plantilla_venta_modificar_pedido', { pedido: this.pedidoEnEdicionNumero });
              await loading.dismiss();
              // NestoApp#310: se quedó sin líneas y el vendedor ha dicho que se borre: ya no existe.
              if (seHaBorradoAlGuardar(data)) {
                  const numero = this.pedidoEnEdicionNumero;
                  this.events.publish('pedidoBorrado', { empresa: (pedido.empresa || '').toString().trim(), numero: +numero });
                  const borrado = await this.alertCtrl.create({
                      header: 'Pedido borrado',
                      message: mensajePedidoBorradoAlGuardar(data, numero),
                      buttons: ['Ok'],
                  });
                  await borrado.present();
                  this.reinicializar();
                  return;
              }
              const alert = await this.alertCtrl.create({
                  header: 'Modificado',
                  message: 'Pedido ' + this.pedidoEnEdicionNumero + ' modificado correctamente',
                  buttons: ['Ok'],
              });
              await alert.present();
              this.reinicializar();
              // NestoApp#264: en el PUT los avisos vienen en Avisos, con la misma forma que AvisosGrabacion.
              alert.onDidDismiss().then(() => this.avisarAvisosGrabacion(data?.Avisos));
          },
          async error => {
              await loading.dismiss();
              await this.manejarErrorModificacionEnEdicion(error, yaForzado, confirmaciones);
          },
          async () => {
              await loading.dismiss();
          }
      );
  }

  private async avisarSinMas(header: string, message: string): Promise<void> {
      const alert = await this.alertCtrl.create({ header, message, buttons: ['Ok'] });
      await alert.present();
  }

  private preguntarSiNo(header: string, message: string, textoSi: string): Promise<boolean> {
      return new Promise<boolean>(async resolve => {
          const alert = await this.alertCtrl.create({
              header,
              message,
              backdropDismiss: false,
              buttons: [
                  { text: 'Cancelar', role: 'cancel', handler: () => resolve(false) },
                  { text: textoSi, handler: () => resolve(true) }
              ]
          });
          await alert.present();
      });
  }

  private async manejarErrorModificacionEnEdicion(error: ProcessedApiError, yaForzado: boolean, confirmaciones: ConfirmacionesModificacion = {}): Promise<void> {
      // NestoApp#311: una línea nueva de un producto que el pedido ya tenía. Nada guardado: se pregunta y, con «sí», se repite.
      const repetidos = leerProductosRepetidos(error);
      if (repetidos) {
          if (!repetidos.puedeConfirmar) {
              await this.avisarSinMas(TITULO_PRODUCTO_REPETIDO, repetidos.mensaje);
          } else if (await this.preguntarSiNo(TITULO_PRODUCTO_REPETIDO, repetidos.mensaje, TEXTO_ANADIR_REPETIDO)) {
              await this.guardarPedidoModificado(yaForzado, { ...confirmaciones, repetidos: true });
          }
          return;
      }
      // NestoApp#310 / NestoAPI#538: el pedido se queda sin líneas: o se borra o se deja como estaba.
      const sinLineas = leerPedidoSinLineas(error);
      if (sinLineas) {
          if (!sinLineas.puedeBorrarse) {
              await this.avisarSinMas(TITULO_PEDIDO_SIN_LINEAS, sinLineas.mensaje);
          } else if (await this.preguntarSiNo(TITULO_PEDIDO_SIN_LINEAS, preguntaPedidoSinLineas(this.pedidoEnEdicionNumero), 'Borrar')) {
              await this.guardarPedidoModificado(yaForzado, { ...confirmaciones, borrar: true });
          }
          return;
      }
      const conInscripciones = confirmaciones.borrar && !confirmaciones.anularInscripciones ? leerInscripcionesAlGuardar(error) : null;
      if (conInscripciones) {
          if (await this.preguntarSiNo(TITULO_PEDIDO_SIN_LINEAS, conInscripciones, 'Borrar y anular')) {
              await this.guardarPedidoModificado(yaForzado, { ...confirmaciones, anularInscripciones: true });
          }
          return;
      }
      // NestoApp#252: la fecha de entrega va a más de 60 días: se pregunta y, con «Sí», se repite confirmada.
      const fechaLejana = await this.preguntarFechaLejana(error);
      if (fechaLejana === true) {
          await this.guardarPedidoModificado(yaForzado, confirmaciones);
          return;
      }
      if (fechaLejana === false) {
          return;
      }
      this.pedirModoFacturacionSugerido(true); // NestoApp#197
      if (await this.tratarModoConPicking(error)) {
          return;
      }
      if (await this.tratarModoServicioNoPermitido(error)) {
          return;
      }
      const mensaje = this.errorHandler.extractErrorMessage(error);
      const esErrorValidacion = this.esErrorDeValidacion(error, mensaje);
      const puedeForzar = this.usuario.permitirCrearPedidoConErroresValidacion && !yaForzado;

      if (esErrorValidacion && puedeForzar) {
          const alert = await this.alertCtrl.create({
              header: 'Error de Validación',
              message: mensaje + '\n\n¿Desea modificar el pedido de todas formas?',
              buttons: [
                  { text: 'Cancelar', role: 'cancel' },
                  { text: 'Modificar sin validar', handler: () => { this.guardarPedidoModificado(true, confirmaciones); } }
              ]
          });
          await alert.present();
      } else {
          const alert = await this.alertCtrl.create({
              header: 'Error',
              subHeader: 'No se ha podido modificar el pedido',
              message: mensaje,
              buttons: ['Ok'],
          });
          await alert.present();
      }
  }

  /**
   * Detecta si un error es de validación de precios/descuentos
   * Soporta tanto el formato nuevo (con código) como el antiguo (por mensaje)
   */
  private esErrorDeValidacion(error: ProcessedApiError, mensaje: string): boolean {
    // Formato nuevo estructurado
    if (error.apiError?.error?.code === ApiErrorCode.PEDIDO_VALIDACION_FALLO) {
      return true;
    }

    // Formato antiguo: detectar por el mensaje
    const patronesValidacion = [
      'no se encuentra autorizado el descuento',
      'descuento no autorizado',
      'precio no válido',
      'oferta no válida',
      'validación'
    ];

    const mensajeLower = mensaje.toLowerCase();
    return patronesValidacion.some(patron => mensajeLower.includes(patron));
  }

  // ========================================
  // REGION: Borradores (Issue #77)
  // Nombres de métodos y propiedades como Nesto
  // ========================================

  /**
   * Crea un borrador desde el estado actual de la plantilla
   * Equivalente a CrearBorradorDesdeEstadoActual de Nesto
   */
  private crearBorradorDesdeEstadoActual(mensajeError?: string): BorradorPlantillaVenta {
    const lineasProducto = this.extraerLineasProducto();
    const lineasRegalo = this.extraerLineasRegalo();

    const borrador: BorradorPlantillaVenta = {
      id: this.borradorService.generarId(),
      fechaCreacion: new Date().toISOString(),
      usuario: this.usuario.nombre || '',
      mensajeError: mensajeError,

      // Datos del cliente
      empresa: this.clienteSeleccionado?.empresa || '',
      cliente: this.clienteSeleccionado?.cliente || '',
      contacto: this.direccionSeleccionada?.contacto || '',
      nombreCliente: this.clienteSeleccionado?.nombre || '',

      // Líneas
      lineasProducto: lineasProducto,
      lineasRegalo: lineasRegalo,

      // Configuración
      comentarioRuta: this.direccionSeleccionada?.comentarioRuta || '',
      esPresupuesto: this.esPresupuesto || false,
      formaPago: this.extraerCodigoFormaPago(),
      plazosPago: this.extraerCodigoPlazosPago(),

      // Entrega
      fechaEntrega: this.fechaEntrega || '',
      almacenCodigo: this.almacen || '',
      mantenerJunto: this.direccionSeleccionada?.mantenerJunto || false,
      modoFacturacion: this.modoFacturacionSeleccionado ?? undefined, // NestoApp#197: solo si es una elección
      servirJunto: esTodoJunto(this.modoServicio),
      modoServicio: this.modoServicio, // NestoApp#174
      modoServicioElegidoPorUsuario: this.modoServicioElegidoPorUsuario, // NestoApp#269
      comentarioPicking: this.clienteSeleccionado?.comentarioPicking || '',
      avisarConImporteAlCogerPicking: this.clienteSeleccionado?.avisarConImporteAlCogerPicking || false,
      recogerProducto: this.recogerProducto || false,
      suPedido: this.suPedido || '',

      // Total
      total: this.baseImponiblePedido || 0,

      // Campos específicos NestoApp
      servirPorGlovo: this.servirPorGlovo || false,
      recogeEnTienda: this.recogeEnTiendaMarcado, // NestoApp#205
      mandarCobroTarjeta: this.mandarCobroTarjeta || false,
      cobroTarjetaCorreo: this.cobroTarjetaCorreo || '',
      cobroTarjetaMovil: this.cobroTarjetaMovil || ''
    };

    return borrador;
  }

  /**
   * Extrae el código de forma de pago (puede ser string u objeto)
   */
  private extraerCodigoFormaPago(): string {
    if (!this.formaPago) return '';
    if (typeof this.formaPago === 'string') return this.formaPago;
    if (this.formaPago.formaPago) return this.formaPago.formaPago;
    return '';
  }

  /**
   * Extrae el código de plazos de pago (puede ser string u objeto)
   */
  private extraerCodigoPlazosPago(): string {
    if (!this.plazosPago) return '';
    if (typeof this.plazosPago === 'string') return this.plazosPago;
    if (this.plazosPago.plazoPago) return this.plazosPago.plazoPago;
    return '';
  }

  /**
   * Extrae las líneas de producto del selector
   */
  private extraerLineasProducto(): LineaPlantillaVenta[] {
    if (!this._selectorPlantillaVenta) return [];

    const datosIniciales = this._selectorPlantillaVenta.obtenerDatosIniciales();
    if (!datosIniciales) return [];

    return datosIniciales
      .filter(p => +p.cantidad !== 0 || +p.cantidadOferta !== 0)
      .map(p => ({
        producto: p.producto,
        texto: p.texto,
        cantidad: +p.cantidad || 0,
        cantidadOferta: +p.cantidadOferta || 0,
        precio: p.precio,
        descuento: p.descuento,
        aplicarDescuento: p.aplicarDescuento,
        iva: p.iva,
        grupo: p.grupo,
        familia: p.familia,
        subGrupo: p.subGrupo,
        tamanno: p.tamanno,
        unidadMedida: p.unidadMedida,
        urlImagen: p.urlImagen,
        aplicarDescuentoFicha: p.aplicarDescuentoFicha,
        // Issue #127: persistir la personalización de la oferta en el borrador.
        personalizarOferta: p.personalizarOferta || false,
        precioOferta: +p.precioOferta || 0,
        descuentoOferta: +p.descuentoOferta || 0,
        // NestoApp#244: el curso, con su evento y su modalidad.
        esCurso: esLineaCurso(p) || undefined,
        esFormacion: esLineaFormacion(p) || undefined, // NestoApp#290
        eventoId: p.eventoId || undefined,
        modalidadEvento: p.modalidadEvento || undefined,
        textoEvento: p.textoEvento || undefined
      }));
  }

  /**
   * Extrae las líneas de regalo seleccionadas
   */
  private extraerLineasRegalo(): LineaRegalo[] {
    return this.regalosSeleccionados.map(r => ({
      producto: r.producto.ProductoId,
      texto: r.producto.ProductoNombre,
      precio: r.producto.PVP,
      ganavisiones: r.producto.Ganavisiones,
      iva: r.producto.Iva || '',
      cantidad: r.cantidad,
      urlImagen: r.producto.UrlFoto
    }));
  }

  /**
   * Guarda un borrador manualmente (botón toolbar)
   * Equivalente a OnGuardarBorrador de Nesto
   */
  public async onGuardarBorrador(): Promise<void> {
    if (!this._selectorPlantillaVenta?.hayAlgunProducto()) {
      const alert = await this.alertCtrl.create({
        header: 'Sin productos',
        message: 'No hay productos para guardar en el borrador',
        buttons: ['Ok']
      });
      await alert.present();
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Guardando borrador...'
    });
    await loading.present();

    try {
      const borrador = this.crearBorradorDesdeEstadoActual();
      await this.borradorService.guardarBorrador(borrador);
      await loading.dismiss();

      this.firebaseAnalytics.logEvent('borrador_guardado_manual', { id: borrador.id });

      const alert = await this.alertCtrl.create({
        header: 'Borrador guardado',
        message: 'Se ha guardado el borrador correctamente',
        buttons: ['Ok']
      });
      await alert.present();
    } catch (error) {
      await loading.dismiss();
      const alert = await this.alertCtrl.create({
        header: 'Error',
        message: 'No se pudo guardar el borrador: ' + (error as Error).message,
        buttons: ['Ok']
      });
      await alert.present();
    }
  }

  /**
   * Guarda un borrador automáticamente (al salir o en error)
   * Equivalente a GuardarBorradorAutomatico de Nesto
   */
  public async guardarBorradorAutomatico(mensajeError?: string): Promise<void> {
    try {
      const borrador = this.crearBorradorDesdeEstadoActual(mensajeError);
      await this.borradorService.guardarBorrador(borrador);
      this.firebaseAnalytics.logEvent('borrador_guardado_auto', { id: borrador.id });

      const alert = await this.alertCtrl.create({
        header: 'Borrador guardado',
        message: 'Se ha guardado el borrador. Podrá recuperarlo desde el menú.',
        buttons: ['Ok']
      });
      await alert.present();
    } catch (error) {
      console.error('Error guardando borrador automático:', error);
    }
  }

  /**
   * Ofrece al usuario guardar un borrador después de un error
   */
  private async ofrecerGuardarBorrador(mensajeError: string): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Guardar borrador',
      message: '¿Desea guardar un borrador para intentarlo más tarde?',
      buttons: [
        {
          text: 'No',
          role: 'cancel'
        },
        {
          text: 'Guardar',
          handler: async () => {
            await this.guardarBorradorAutomatico(mensajeError);
          }
        }
      ]
    });
    await alert.present();
  }

  /**
   * Actualiza la lista de borradores
   * Equivalente a OnActualizarListaBorradores de Nesto
   */
  public async onActualizarListaBorradores(): Promise<void> {
    this.listaBorradores = await this.borradorService.obtenerBorradores();
  }

  /**
   * Abre el modal de lista de borradores
   */
  public async abrirMenuBorradores(): Promise<void> {
    await this.onActualizarListaBorradores();

    const modal = await this.modalCtrl.create({
      component: ModalListaBorradoresComponent,
      componentProps: {
        borradores: this.listaBorradores
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data?.accion === 'cargar') {
      await this.onCargarBorrador(data.id);
    }
  }

  /**
   * Restaura el estado de la plantilla desde un borrador (o un pedido convertido, #150).
   * Prepara los valores protegidos, la configuración básica y dispara la carga de productos;
   * las líneas se aplican en onProductosCargados una vez cargada la plantilla del cliente.
   */
  private aplicarBorradorParaRestaurar(borrador: BorradorPlantillaVenta): void {
    // Guardar borrador para aplicar después de cargar productos
    this.borradorEnRestauracion = borrador;
    this.borradorRestauradoEnProductos = false;

    // Establecer valores protegidos para ignorar eventos de los selectores
    this.formaPagoProtegida = borrador.formaPago || null;
    this.plazosPagoProtegido = borrador.plazosPago || null;

    // Preseleccionar contacto para el selector de direcciones
    this.contactoParaRestaurar = borrador.contacto || '';
    // Forzar actualización del binding antes de continuar
    this.ref.detectChanges();

    // Fase 1: Restaurar configuración básica
    this.almacen = borrador.almacenCodigo || this.usuario.almacen;
    this.esPresupuesto = borrador.esPresupuesto || false;
    this.fechaEntrega = borrador.fechaEntrega || this.fechaMinima;
    this.servirPorGlovo = borrador.servirPorGlovo || false;
    this.recogeEnTiendaMarcado = borrador.recogeEnTienda || false; // NestoApp#205
    this.mandarCobroTarjeta = borrador.mandarCobroTarjeta || false;
    this.cobroTarjetaCorreo = borrador.cobroTarjetaCorreo || '';
    this.cobroTarjetaMovil = borrador.cobroTarjetaMovil || '';
    if (this.mandarCobroTarjeta) {
      this.cargarSaldoAFavor(borrador.cliente); // NestoApp#206
    }

    // Fase 2: Cargar cliente (esto disparará la carga de productos)
    if (borrador.cliente) {
      const clienteParaCargar = {
        empresa: borrador.empresa,
        cliente: borrador.cliente,
        contacto: borrador.contacto,
        nombre: borrador.nombreCliente,
        cifNif: 'pendiente' // Para evitar alerta de datos faltantes
      };

      // La carga de productos se completará y llamará a onProductosCargados
      this.cargarProductosPlantilla(clienteParaCargar);
      this.ref.detectChanges();
    }
  }

  /**
   * Issue #150: carga un pedido existente en la plantilla en modo edición. Reutiliza el
   * mecanismo de restauración de borradores mapeando el PedidoParaPlantillaDTO a un borrador,
   * y guarda aparte los ids de línea y flags de picking para reconstruir el PUT al guardar.
   */
  private async cargarPedidoParaEdicion(empresa: string, numero: number): Promise<void> {
    const loading = await this.loadingCtrl.create({ message: 'Cargando pedido...' });
    await loading.present();

    this.servicio.cargarPedidoParaPlantilla(empresa, numero).subscribe(
      async (dto: any) => {
        this.pedidoEnEdicionNumero = dto.NumeroPedido;
        this.modoServicioGuardadoEdicion = modoEfectivo(dto.ModoServicio, !!dto.ServirJunto);
        // NestoApp#197: se enseña el guardado, pero no es una elección: si no se toca, viaja null.
        this.modoFacturacionEdicion = dto.ModoFacturacion ?? null;
        this.lineasEnAlbaranOFactura = dto.LineasEnAlbaranOFactura || 0;
        this.textoBotonCrearPedido = 'Modificar Pedido';

        // Guardar los ids de línea y el picking por producto para el PUT.
        this.edicionMetaLineas.clear();
        for (const l of (dto.Lineas || [])) {
          this.edicionMetaLineas.set(l.Producto, {
            idLineaPago: l.IdLineaPago,
            idLineaOferta: l.IdLineaOferta,
            pagoTienePicking: l.PagoTienePicking,
            ofertaTienePicking: l.OfertaTienePicking,
            grabado: leerDescuentosGrabados(l), // NestoApp#302
            alCargar: null
          });
        }
        this.edicionMetaRegalos.clear();
        for (const r of (dto.Regalos || [])) {
          this.edicionMetaRegalos.set(r.Producto, { idLinea: r.IdLinea, tienePicking: r.TienePicking });
        }
        // NestoApp#293: la foto de las líneas (Nº de orden y cantidad) para saber si un guardado añade o sube algo.
        this.lineasAlCargarEdicion = [];
        for (const l of (dto.Lineas || [])) {
          if (l.IdLineaPago) {
            this.lineasAlCargarEdicion.push({ id: l.IdLineaPago, producto: l.Producto, Cantidad: +l.Cantidad || 0, tipoLinea: 1 });
          }
          if (l.IdLineaOferta) {
            this.lineasAlCargarEdicion.push({ id: l.IdLineaOferta, producto: l.Producto, Cantidad: +l.CantidadOferta || 0, tipoLinea: 1 });
          }
        }
        for (const r of (dto.Regalos || [])) {
          if (r.IdLinea) {
            this.lineasAlCargarEdicion.push({ id: r.IdLinea, producto: r.Producto, Cantidad: +r.Cantidad || 0, tipoLinea: 1 });
          }
        }

        this.aplicarBorradorParaRestaurar(this.convertirDtoABorrador(dto));
        await loading.dismiss();
        this.firebaseAnalytics.logEvent('plantilla_venta_editar_pedido', { pedido: numero });

        await this.avisarLineasProtegidas(dto);
      },
      async error => {
        await loading.dismiss();
        this.pedidoEnEdicionNumero = null;
        const mensaje = this.errorHandler.extractErrorMessage(error);
        const alert = await this.alertCtrl.create({
          header: 'Error',
          subHeader: 'No se ha podido cargar el pedido para modificar',
          message: mensaje,
          buttons: ['Ok'],
        });
        await alert.present();
      }
    );
  }

  /** Mapea el PedidoParaPlantillaDTO (PascalCase) a la forma de borrador que reutiliza la carga. */
  private convertirDtoABorrador(dto: any): BorradorPlantillaVenta {
    return {
      id: '',
      fechaCreacion: '',
      usuario: this.usuario.nombre || '',
      empresa: dto.Empresa,
      cliente: dto.Cliente,
      contacto: dto.Contacto,
      nombreCliente: '',
      lineasProducto: (dto.Lineas || []).map((l: any) => ({
        producto: l.Producto,
        texto: l.Texto,
        cantidad: l.Cantidad,
        cantidadOferta: l.CantidadOferta,
        precio: l.Precio,
        // NestoApp#302: el descuento real (línea y producto compuestos), que es con el que se pinta y se calcula.
        descuento: descuentoAMostrar(l),
        aplicarDescuento: l.AplicarDescuento,
        iva: '',
        personalizarOferta: l.PersonalizarOferta || false,
        precioOferta: l.PrecioOferta || 0,
        descuentoOferta: l.DescuentoOferta || 0
      })),
      lineasRegalo: (dto.Regalos || []).map((r: any) => ({
        producto: r.Producto,
        texto: r.Texto,
        precio: 0,
        ganavisiones: 0,
        iva: '',
        cantidad: r.Cantidad
      })),
      esPresupuesto: dto.EsPresupuesto || false,
      formaPago: dto.FormaPago,
      plazosPago: dto.PlazosPago,
      fechaEntrega: dto.FechaEntrega ? dto.FechaEntrega.toString().substring(0, 10) : '',
      almacenCodigo: dto.Almacen,
      mantenerJunto: dto.MantenerJunto || false,
      servirJunto: dto.ServirJunto || false,
      modoServicio: dto.ModoServicio ?? undefined, // NestoApp#174: el GET ParaPlantilla ya lo trae
      comentarioPicking: dto.ComentarioPicking || '',
      recogerProducto: false,
      suPedido: '',
      total: 0,
      servirPorGlovo: false,
      // NestoApp#205: el pedido de la plantilla trae la ruta; se recoge si es de recogida (AM, ALC, REI)
      recogeEnTienda: dto.RecogeEnTienda ?? esRutaDeRecogida(dto.Ruta),
      mandarCobroTarjeta: false,
      cobroTarjetaCorreo: '',
      cobroTarjetaMovil: ''
    } as BorradorPlantillaVenta;
  }

  /** Issue #150 / NestoAPI#303: avisa de las líneas que no se pueden modificar desde la plantilla. */
  private async avisarLineasProtegidas(dto: any): Promise<void> {
    const conPicking = (dto.Lineas || []).filter((l: any) => l.PagoTienePicking || l.OfertaTienePicking)
      .map((l: any) => `${l.Producto} - ${l.Texto}`);
    const partes: string[] = [];
    if (this.lineasEnAlbaranOFactura > 0) {
      partes.push(`${this.lineasEnAlbaranOFactura} línea(s) ya en albarán o factura no se cargan y se conservarán tal cual.`);
    }
    if (conPicking.length > 0) {
      partes.push(`Hay líneas ya preparadas (picking) que no se pueden modificar ni quitar:\n${conPicking.join('\n')}`);
    }
    if (partes.length === 0) { return; }
    const alert = await this.alertCtrl.create({
      header: 'Aviso',
      message: partes.join('\n\n'),
      buttons: ['Ok'],
    });
    await alert.present();
  }

  /**
   * Carga un borrador y restaura el estado
   * Equivalente a OnCargarBorrador de Nesto
   */
  public async onCargarBorrador(id: string): Promise<void> {
    const loading = await this.loadingCtrl.create({
      message: 'Cargando borrador...'
    });
    await loading.present();

    try {
      const borrador = await this.borradorService.cargarBorrador(id);
      if (!borrador) {
        throw new Error('Borrador no encontrado');
      }

      // Issue #173: apuntar el borrador para ofrecer borrarlo cuando el pedido se cree.
      // Solo aquí: los pedidos convertidos del modo edición (#150) no pasan por este método.
      this.borradorOrigen = borrador;
      this.aplicarBorradorParaRestaurar(borrador);

      await loading.dismiss();
      this.firebaseAnalytics.logEvent('borrador_cargado', { id });

    } catch (error) {
      await loading.dismiss();
      this.borradorEnRestauracion = null;
      this.borradorOrigen = null;
      const alert = await this.alertCtrl.create({
        header: 'Error',
        message: 'No se pudo cargar el borrador: ' + (error as Error).message,
        buttons: ['Ok']
      });
      await alert.present();
    }
  }

  /**
   * Issue #173: al terminar un pedido que nació de un borrador cargado, ofrecer borrar el
   * borrador para que no se acumulen. No se borra en silencio: un borrador puede ser una
   * base que el vendedor quiere reutilizar. Los borradores guardados automáticamente al
   * fallar la creación no pasan por aquí (ese borrador es el que hay que conservar).
   */
  public async preguntarBorrarBorrador(numeroPedido: string, borrador: BorradorPlantillaVenta | null): Promise<void> {
    if (!borrador) {
      return;
    }
    const fecha = new Date(borrador.fechaCreacion);
    const dosDigitos = (n: number) => String(n).padStart(2, '0');
    const fechaTexto = isNaN(fecha.getTime()) ? '' :
      ` - ${dosDigitos(fecha.getDate())}/${dosDigitos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`;
    const lineas = borrador.lineasProducto?.length || 0;
    const descripcion = `${(borrador.cliente || '').trim()} - ${borrador.nombreCliente || 'Sin cliente'} (${lineas} ${lineas === 1 ? 'línea' : 'líneas'})${fechaTexto}`;

    const alert = await this.alertCtrl.create({
      header: 'Borrar borrador',
      message: `El pedido ${numeroPedido} se ha creado a partir del borrador «${descripcion}». ¿Quieres borrar el borrador?`,
      buttons: [
        { text: 'No', role: 'cancel' },
        {
          text: 'Sí, borrarlo',
          role: 'destructive',
          handler: async () => {
            await this.borradorService.eliminarBorrador(borrador.id);
            this.firebaseAnalytics.logEvent('borrador_eliminado_tras_pedido', { id: borrador.id, pedido: numeroPedido });
            await this.onActualizarListaBorradores();
          }
        }
      ]
    });
    await alert.present();
  }

  /**
   * Callback cuando el selector de productos termina de cargar
   * Se llama desde el evento productosCargados del selector
   */
  ngOnDestroy(): void {
    this.sugerenciasProductos.cancelar();
  }

  private datosSugerenciasProductos(): DatosSugerenciasProductos | null {
    const cliente = this.clienteSeleccionado;
    if (!cliente?.cliente) {
      return null;
    }
    return {
      empresa: cliente.empresa,
      cliente: cliente.cliente,
      contacto: this.direccionSeleccionada?.contacto ?? cliente.contacto,
      vendedor: this.usuario.vendedor,
      lineas: this._selectorPlantillaVenta?.obtenerDatosIniciales() || []
    };
  }

  /** NestoApp#235: la hoja inferior con las tarjetas; se queda abierta al añadir para seguir con las demás. */
  public async abrirSugerenciasProductos(): Promise<void> {
    if (this.abriendoSugerenciasProductos) {
      return;
    }
    this.abriendoSugerenciasProductos = true;
    try {
      this.firebaseAnalytics.logEvent('plantilla_venta_abrir_sugerencias_productos', { cliente: this.clienteSeleccionado?.cliente });
      // 2.25.1: si el teclado del buscador sale mientras se anima la hoja, esta se queda a medias
      // y la app no responde (ni «Cerrar»). Primero fuera el teclado, y que no vuelva a salir.
      this._selectorPlantillaVenta?.cancelarFoco();
      await this.keyboard.cerrar();
      const modal = await this.modalCtrl.create({
        component: SugerenciasProductosComponent,
        componentProps: {
          estado: this.sugerenciasProductos,
          anadir: (sugerencia: SugerenciaProducto) => this.anadirProductoSugerido(sugerencia)
        },
        breakpoints: [0, 0.6, 1],
        initialBreakpoint: 0.6
      });
      await modal.present();
    } finally {
      this.abriendoSugerenciasProductos = false;
    }
  }
  private abriendoSugerenciasProductos = false;

  /** Entra en la plantilla con 1 unidad más; luego se cambia la cantidad como en cualquier línea. */
  public async anadirProductoSugerido(sugerencia: SugerenciaProducto): Promise<boolean> {
    const linea = this._selectorPlantillaVenta ? await this._selectorPlantillaVenta.lineaDeProducto(sugerencia.Producto).catch(() => null) : null;
    if (!linea) {
      const alerta = await this.alertCtrl.create({
        header: 'Puede ofrecer',
        message: `No se ha encontrado el producto ${(sugerencia.Producto || '').trim()}. Búsquelo a mano, por favor.`,
        buttons: ['Ok']
      });
      await alerta.present();
      return false;
    }
    linea.cantidad = (+linea.cantidad || 0) + 1;
    this.firebaseAnalytics.logEvent('plantilla_venta_anadir_sugerencia_producto', { producto: sugerencia.Producto, motivo: sugerencia.Motivo });
    if (this.productosResumen) {
      this.productosResumen = this._selectorPlantillaVenta.cargarResumen();
    }
    this.sugerenciasProductos.programar();
    return true;
  }

  public onProductosCargados(): void {
    this.sugerenciasProductos.programar(); // NestoApp#235
    if (this.borradorEnRestauracion && !this.borradorRestauradoEnProductos) {
      this.borradorRestauradoEnProductos = true;
      this.aplicarLineasProductoBorrador();
      this.fotografiarLineasEdicion(); // NestoApp#302
      this.aplicarLineasRegaloBorrador();
      this.aplicarConfiguracionBorrador();
      // Limpiar estado de restauración después de aplicar todo
      this.borradorEnRestauracion = null;
    }
  }

  /**
   * NestoApp#302: recién cargado el pedido en edición, se guarda cómo ha quedado cada línea en la plantilla (precio,
   * descuento que se enseña y «aplicar descuento») para saber al guardar si el vendedor la ha tocado.
   */
  private fotografiarLineasEdicion(): void {
    if (this.pedidoEnEdicionNumero == null) {
      return;
    }
    const lineas = this._selectorPlantillaVenta?.obtenerDatosIniciales() || [];
    const mismo = (a: any, b: any) => (a ?? '').toString().trim() === (b ?? '').toString().trim();
    this.edicionMetaLineas.forEach((meta, producto) => {
      const linea = lineas.find(l => mismo(l.producto, producto));
      meta.alCargar = linea && meta.grabado ? fotoDeLinea(linea) : null;
      // Como Nesto («la cantidad no cuenta»): cambiar solo la cantidad de una línea del pedido no vuelve a pedir su
      // precio ni su descuento (una muestra al 100 % o una campaña ya acabada los perderían). Lo lee el detalle de la línea.
      if (linea && meta.alCargar) {
        linea.descuentosDelPedido = true;
      }
    });
  }

  /**
   * Aplica las líneas de producto del borrador
   */
  private aplicarLineasProductoBorrador(): void {
    if (!this.borradorEnRestauracion?.lineasProducto) return;

    const datosIniciales = this._selectorPlantillaVenta?.obtenerDatosIniciales();
    const productosNoEncontrados: string[] = [];

    for (const lineaBorrador of this.borradorEnRestauracion.lineasProducto) {
      // Buscar en plantilla del cliente
      const productoEncontrado = datosIniciales?.find(
        p => p.producto === lineaBorrador.producto
      );

      if (productoEncontrado) {
        // Aplicar cantidades y datos del borrador
        productoEncontrado.cantidad = lineaBorrador.cantidad;
        productoEncontrado.cantidadOferta = lineaBorrador.cantidadOferta;
        productoEncontrado.precio = lineaBorrador.precio;
        productoEncontrado.descuento = lineaBorrador.descuento;
        // Restaurar urlImagen si no tiene (para que se muestre en resumen)
        if (lineaBorrador.urlImagen && !productoEncontrado.urlImagen) {
          productoEncontrado.urlImagen = lineaBorrador.urlImagen;
        }
        // Issue #127: restaurar personalización de oferta.
        productoEncontrado.personalizarOferta = lineaBorrador.personalizarOferta || false;
        productoEncontrado.precioOferta = lineaBorrador.precioOferta || 0;
        productoEncontrado.descuentoOferta = lineaBorrador.descuentoOferta || 0;
        // NestoApp#290: la formación sin evento sigue siendo una línea normal (no se le pide evento).
        if (lineaBorrador.esFormacion) {
          productoEncontrado.esFormacion = true;
        }
        // NestoApp#244: el curso con su evento y modalidad.
        if (lineaBorrador.eventoId) {
          productoEncontrado.eventoId = lineaBorrador.eventoId;
          productoEncontrado.modalidadEvento = lineaBorrador.modalidadEvento;
          productoEncontrado.textoEvento = lineaBorrador.textoEvento;
          productoEncontrado.esCurso = true;
          productoEncontrado.aplicarDescuento = false;
        }
      } else {
        // Producto no está en la plantilla - agregarlo
        productosNoEncontrados.push(lineaBorrador.texto);
        this._selectorPlantillaVenta?.agregarProductoExterno(lineaBorrador);
      }
    }

    // Notificar si hubo productos fuera de plantilla
    if (productosNoEncontrados.length > 0) {
      this.mostrarAlertaProductosAgregados(productosNoEncontrados);
    }
  }

  /**
   * Aplica las líneas de regalo del borrador
   */
  private aplicarLineasRegaloBorrador(): void {
    if (!this.borradorEnRestauracion?.lineasRegalo?.length) return;

    // Crear regalos seleccionados desde el borrador
    // Se validarán contra la API cuando se cargue el slide de Ganavisiones
    const regalosParaRestaurar: RegaloSeleccionado[] = this.borradorEnRestauracion.lineasRegalo.map(lr => ({
      producto: {
        ProductoId: lr.producto,
        ProductoNombre: lr.texto,
        Ganavisiones: lr.ganavisiones,
        PVP: lr.precio,
        Iva: lr.iva,
        UrlFoto: lr.urlImagen,
        Stocks: [],
        StockTotal: 0
      },
      cantidad: lr.cantidad
    }));

    this.regalosSeleccionados = regalosParaRestaurar;
  }

  /**
   * NestoApp#269: al restaurar un borrador, el modo de servicio que el vendedor había elegido a
   * mano sigue siendo suyo (la sugerencia del servidor no lo pisa en silencio; si deja de tener
   * sentido salta la alerta de #187). Un borrador anterior no trae el dato: se apunta su modo para
   * compararlo con la sugerencia cuando llegue.
   */
  private restaurarOrigenModoServicio(borrador: BorradorPlantillaVenta): void {
    if (borrador.modoServicioElegidoPorUsuario !== undefined) {
      this.modoServicioElegidoPorUsuario = !!borrador.modoServicioElegidoPorUsuario;
      this.modoServicioDeBorradorSinOrigen = null;
    } else {
      this.modoServicioElegidoPorUsuario = false;
      this.modoServicioDeBorradorSinOrigen = borrador.modoServicio ?? null;
    }
    this.modoServicioCorregido = false;
  }

  /**
   * Aplica la configuración del borrador (formaPago, plazosPago, servirJunto, etc.)
   * Se debe llamar DESPUÉS de cargar el cliente/dirección para sobrescribir valores
   */
  private aplicarConfiguracionBorrador(): void {
    if (!this.borradorEnRestauracion) return;

    // Guardar referencia porque borradorEnRestauracion se limpia después
    const borrador = this.borradorEnRestauracion;

    // Restaurar fechaEntrega (fallback, también se hace en setter de direccionSeleccionada)
    if (borrador.fechaEntrega) {
      this.fechaEntrega = borrador.fechaEntrega;
    }

    // Restaurar flags y comentarios en direccionSeleccionada
    if (this.direccionSeleccionada) {
      // NestoApp#174: restaurar el modo de servicio; un borrador viejo solo trae el bool.
      if (borrador.modoServicio !== undefined || borrador.servirJunto !== undefined) {
        this.modoServicioSeleccionado = borrador.modoServicio ?? modoEfectivo(null, !!borrador.servirJunto);
        this.direccionSeleccionada.servirJunto = esTodoJunto(this.modoServicioSeleccionado);
        this.restaurarOrigenModoServicio(borrador);
      }
      if (borrador.mantenerJunto !== undefined) {
        this.direccionSeleccionada.mantenerJunto = borrador.mantenerJunto;
      }
      // NestoApp#197: un modo guardado en el borrador es una elección (la sugerencia no lo pisa);
      // un borrador anterior no lo trae y manda su mantenerJunto.
      if (borrador.modoFacturacion) {
        this.modoFacturacionSeleccionado = borrador.modoFacturacion;
        this.sincronizarMantenerJunto(borrador.modoFacturacion);
      }
      if (borrador.comentarioRuta) {
        this.direccionSeleccionada.comentarioRuta = borrador.comentarioRuta;
      }
    }

    // Restaurar comentarioPicking en clienteSeleccionado
    if (this.clienteSeleccionado && borrador.comentarioPicking) {
      this.clienteSeleccionado.comentarioPicking = borrador.comentarioPicking;
    }

    // Restaurar la casilla de aviso con importe al coger picking (Issue #140)
    if (this.clienteSeleccionado) {
      this.clienteSeleccionado.avisarConImporteAlCogerPicking = borrador.avisarConImporteAlCogerPicking || false;
    }

    // Restaurar recogerProducto (Issue #133)
    if (borrador.recogerProducto !== undefined) {
      this.recogerProducto = borrador.recogerProducto;
    }

    // Restaurar suPedido
    if (borrador.suPedido) {
      this.suPedido = borrador.suPedido;
    }

    // NO limpiar contactoParaRestaurar aquí - las direcciones pueden no estar cargadas aún
    // Se limpiará cuando la dirección correcta sea seleccionada

    // Restaurar forma de pago y plazos con delay para que los selectores terminen de emitir
    // Los selectores se cargan asíncronamente y pueden emitir eventos que sobrescriben estos valores
    // Guardamos el ID para poder cancelarlo si el usuario cambia de dirección manualmente
    this.timeoutRestauracionId = setTimeout(() => {
      if (borrador.formaPago && this.formaPago !== borrador.formaPago) {
        this.formaPago = borrador.formaPago;
      }
      if (borrador.plazosPago && this.plazosPago !== borrador.plazosPago) {
        this.plazosPago = borrador.plazosPago;
      }
      if (borrador.fechaEntrega && this.fechaEntrega !== borrador.fechaEntrega) {
        this.fechaEntrega = borrador.fechaEntrega;
      }
      this.timeoutRestauracionId = null;
    }, 1000);
  }

  /**
   * Muestra alerta de productos agregados desde borrador
   */
  private async mostrarAlertaProductosAgregados(productos: string[]): Promise<void> {
    const mensaje = productos.length === 1
      ? `El producto "${productos[0]}" no estaba en la plantilla del cliente y se ha añadido.`
      : `Los siguientes productos no estaban en la plantilla del cliente y se han añadido:\n\n${productos.join('\n')}`;

    const alert = await this.alertCtrl.create({
      header: 'Productos añadidos',
      message: mensaje,
      buttons: ['Ok']
    });
    await alert.present();
  }

  /**
   * Copia el JSON de un borrador al portapapeles
   * Equivalente a OnCopiarBorradorJson de Nesto
   */
  public async onCopiarBorradorJson(id: string): Promise<void> {
    try {
      const copiado = await this.borradorService.copiarBorradorJson(id);
      if (copiado) {
        const alert = await this.alertCtrl.create({
          header: 'Copiado',
          message: 'El JSON del borrador se ha copiado al portapapeles',
          buttons: ['Ok']
        });
        await alert.present();
        this.firebaseAnalytics.logEvent('borrador_json_copiado', { id });
      }
    } catch (error) {
      console.error('Error copiando JSON:', error);
    }
  }

  /**
   * Elimina un borrador
   * Equivalente a OnEliminarBorrador de Nesto
   */
  public async onEliminarBorrador(id: string): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar borrador',
      message: '¿Está seguro de eliminar este borrador?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            await this.borradorService.eliminarBorrador(id);
            this.firebaseAnalytics.logEvent('borrador_eliminado', { id });
            await this.onActualizarListaBorradores();
          }
        }
      ]
    });
    await alert.present();
  }

  // FIN REGION: Borradores
}
