import { Component, OnInit, ViewChild } from '@angular/core';
import { FileOpener } from 'src/app/services/file-opener.service';
import { FirebaseAnalytics } from 'src/app/services/firebase-analytics.service';
import { NavController, AlertController, LoadingController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { SelectorBase } from '../selectorbase/selectorbase.component';
import { ListaPedidosVentaService } from './lista-pedidos-venta.service';
import { PedidoVentaService } from '../pedido-venta/pedido-venta.service';
import { esFechaSinDeterminar, textoFechaEntrega } from 'src/app/utils/fechas';
import { numerosRetenidos } from 'src/app/models/retencion-pedido.model';
import { Usuario } from 'src/app/models/Usuario';
import { EnviosAgenciasService } from 'src/app/services/envios-agencias.service';
import { enviosDevueltosSinContestar, textoDevueltosSinContestar } from 'src/app/models/envio-devuelto.model';
import { AutorizacionesPedidoService } from 'src/app/services/autorizaciones-pedido.service';
import { AutorizacionPedido, esDelUsuario, solicitudesPendientes, textoClienteAutorizacion, textoQuienYCuando } from 'src/app/models/autorizacion-pedido.model';
import { textoNotaEntrega } from 'src/app/models/nota-entrega.model';
import { Events } from 'src/app/services/events.service';
import {
    esApiSinBusquedaDePedidos, esRespuestaDeBusqueda, mensajeErrorBusquedaPedidos, sePuedeBuscarEnTodos, textoResultadoBusqueda,
    textoSinResultadosBusqueda
} from 'src/app/models/busqueda-pedidos.model';
import { RetencionPorFalta, retencionesPendientes, textoAvisoRetenidosPorFalta } from 'src/app/models/retencion-por-falta.model';

@Component({
    selector: 'app-lista-pedidos-venta',
    templateUrl: './lista-pedidos-venta.component.html',
    styleUrls: ['./lista-pedidos-venta.component.scss'],
    standalone: false
})
export class ListaPedidosVentaComponent extends SelectorBase implements OnInit {
    // private listaPedidos: any[];
    private nav: NavController;
    private servicio: ListaPedidosVentaService;
    private alertCtrl: AlertController;
    private loadingCtrl: LoadingController;
    private _estaFiltradoPendientes: boolean;
    get estaFiltradoPendientes(): boolean {
        return this._estaFiltradoPendientes;
    }
    set estaFiltradoPendientes(value: boolean) {
        if (this._estaFiltradoPendientes != value) {
            this._estaFiltradoPendientes = value;
            if (value && this.estaFiltradoPresupuestos) {
                this.estaFiltradoPresupuestos = false;
            }
            if (value) {
                this.datosFiltrados = this.datosFiltrados.filter((e)=> e.tienePendientes);
            } else {
                this.datosFiltrados = this.datosIniciales();
                this._estaFiltradoPicking = false;
            }    
        }        
    }
    private _estaFiltradoPicking: boolean;
    get estaFiltradoPicking(): boolean {
        return this._estaFiltradoPicking;
    }
    set estaFiltradoPicking(value: boolean) {
        if (this._estaFiltradoPicking != value) {
            this._estaFiltradoPicking = value;
            if (value && this.estaFiltradoPresupuestos) {
                this.estaFiltradoPresupuestos = false;
            }
            if (value) {
                this.datosFiltrados = this.datosFiltrados.filter((e)=> e.tienePicking);
            } else {
                this.datosFiltrados = this.datosIniciales();
                this._estaFiltradoPendientes = false;
            }    
        }   
    }
    private _estaFiltradoPresupuestos: boolean;
    get estaFiltradoPresupuestos(): boolean {
        return this._estaFiltradoPresupuestos;
    }
    set estaFiltradoPresupuestos(value: boolean) {
        if (value != this._estaFiltradoPresupuestos) {
            if (value && this.estaFiltradoPendientes) {
                this.estaFiltradoPendientes = false;
            }
            if (value && this.estaFiltradoPicking) {
                this.estaFiltradoPicking = false;
            }
            this._estaFiltradoPresupuestos = value;
            this.cargarDatos();    
        }
    }

    constructor(
        servicio: ListaPedidosVentaService, 
        nav: NavController, 
        alertCtrl: AlertController, 
        loadingCtrl: LoadingController, 
        private fileOpener: FileOpener,
        private firebaseAnalytics: FirebaseAnalytics,
        private pedidoVentaService: PedidoVentaService,
        private enviosAgencias: EnviosAgenciasService,
        private usuario: Usuario,
        private autorizacionesPedido: AutorizacionesPedidoService,
        private events: Events
        ) {
        super();
        this.servicio = servicio;
        this.nav = nav;
        this.alertCtrl = alertCtrl;
        this.loadingCtrl = loadingCtrl;
        this.cargarDatos();
        // NestoApp#305: el detalle avisa al borrar un pedido; se quita de la lista sin volver a pedirla.
        this.suscripcionPedidoBorrado = this.events.subscribe('pedidoBorrado', (borrado: any) => this.quitarPedidoBorrado(borrado));
    }

    private suscripcionPedidoBorrado: { unsubscribe(): void };

    ngOnDestroy(): void {
        this.suscripcionPedidoBorrado?.unsubscribe();
    }

    // ---- Sugerencia 1557 (gemela de Nesto 42253ac4): buscar también entre los pedidos ya servidos ----
    // La lista solo trae los pedidos pendientes. La búsqueda va a GET PedidosVenta/Buscar, que decide el alcance con el token:
    // un vendedor solo recibe los de su cartera y los que creó. Aquí no hay forma de buscar en los de otro vendedor.

    /** El resultado en pantalla (null = se ven mis pedidos, como siempre). */
    public resultadoBusqueda: any[] | null = null;
    public textoBuscado = '';
    public buscando = false;
    /** Una API anterior (404/405): se deja de ofrecer sin enseñar ningún error. */
    public busquedaNoDisponible = false;

    /** Lo que pinta la lista: el resultado de la búsqueda (con las casillas de Pendientes y Picking filtrando sobre él) o mis pedidos. */
    get pedidosALaVista(): any[] {
        if (this.resultadoBusqueda === null) {
            return this.datosFiltrados;
        }
        return this.resultadoBusqueda.filter(p => (!this.estaFiltradoPendientes || p.tienePendientes) && (!this.estaFiltradoPicking || p.tienePicking));
    }

    get viendoBusqueda(): boolean {
        return this.resultadoBusqueda !== null;
    }

    get textoResultadoBusqueda(): string {
        return this.viendoBusqueda ? textoResultadoBusqueda(this.textoBuscado, this.resultadoBusqueda.length) : '';
    }

    /** Se ofrece con un texto que la API admite (cifras, o 3 letras o más) y mientras no se esté viendo ya ese resultado. */
    public puedeBuscarEnTodos(texto: any): boolean {
        const t = (texto ?? '').toString().trim();
        return !this.busquedaNoDisponible && !this.buscando && sePuedeBuscarEnTodos(t)
            && !(this.viendoBusqueda && this.textoBuscado.toUpperCase() === t.toUpperCase());
    }

    public async buscarEnTodos(texto: any): Promise<void> {
        const t = (texto ?? '').toString().trim();
        if (this.buscando || this.busquedaNoDisponible || !sePuedeBuscarEnTodos(t)) {
            return;
        }
        this.buscando = true;
        this.firebaseAnalytics.logEvent('lista_pedidos_buscar_en_todos', {});
        try {
            const pedidos = await firstValueFrom(this.servicio.buscarEnTodos(t));
            if (!esRespuestaDeBusqueda(pedidos)) {
                this.busquedaNoDisponible = true; // una API anterior contestó otra cosa por la ruta por convención
                return;
            }
            this.textoBuscado = t;
            this.resultadoBusqueda = pedidos;
            if (pedidos.length === 0) {
                const alert = await this.alertCtrl.create({ header: 'Sin pedidos', message: textoSinResultadosBusqueda(t), buttons: ['Ok'] });
                await alert.present();
                this.volverAMisPedidos();
            } else {
                this.cargarRetenidos();
            }
        } catch (error) {
            if (esApiSinBusquedaDePedidos(error)) {
                this.busquedaNoDisponible = true;
                return;
            }
            const alert = await this.alertCtrl.create({ header: 'No se ha podido buscar', message: mensajeErrorBusquedaPedidos(error), buttons: ['Ok'] });
            await alert.present();
        } finally {
            this.buscando = false;
        }
    }

    public volverAMisPedidos(): void {
        this.resultadoBusqueda = null;
        this.textoBuscado = '';
    }

    /** Al borrar el filtro se vuelve a mis pedidos; lo demás, como siempre. */
    public filtrarBusqueda(searchbar: any): void {
        if (this.viendoBusqueda && !(searchbar?.target?.value || '').toString().trim()) {
            this.volverAMisPedidos();
        }
        super.filtrarBusqueda(searchbar);
    }

    public quitarPedidoBorrado(borrado: { empresa?: string; numero?: number }): void {
        const numero = +borrado?.numero;
        if (!numero) {
            return;
        }
        const empresa = (borrado.empresa || '').trim();
        const esElBorrado = (p: any) => +p?.numero === numero && (!empresa || !p?.empresa || (p.empresa + '').trim() === empresa);
        const base: any = this;
        for (const lista of ['datos', 'datosInicial', 'datosFiltrados', 'resultadoBusqueda']) {
            if (Array.isArray(base[lista])) {
                base[lista] = base[lista].filter((p: any) => !esElBorrado(p));
            }
        }
    }

    public mostrarImagenes: boolean = false;

    /** NestoApp#254 / NestoAPI#698: los pedidos retenidos ahora mismo, para marcarlos en la lista. */
    public retenidos: Set<number> = new Set<number>();

    public cargarRetenidos(): void {
        this.pedidoVentaService.cargarRetenidos('1').subscribe(lista => this.retenidos = numerosRetenidos(lista));
    }

    /** NestoApp#273: los envíos devueltos o con incidencia del vendedor que esperan respuesta (volver a enviar o abonar). */
    public devueltosSinContestar = 0;

    get textoDevueltosSinContestar(): string {
        return textoDevueltosSinContestar(this.devueltosSinContestar);
    }

    /** Sin sondeo: al cargar la lista y al volver a ella. Si falla (o la API es anterior), no se enseña nada. */
    public cargarDevueltosSinContestar(): void {
        const vendedor = (this.usuario?.vendedor || '').trim();
        this.enviosAgencias.leerDevueltos().subscribe({
            next: envios => this.devueltosSinContestar = enviosDevueltosSinContestar(envios, vendedor && vendedor !== 'Sin Vendedor' ? vendedor : null).length,
            error: () => this.devueltosSinContestar = 0
        });
    }

    public abrirDevueltos(): void {
        this.firebaseAnalytics.logEvent('lista_pedidos_abrir_devueltos', { sinContestar: this.devueltosSinContestar });
        this.nav.navigateForward('envios-devueltos');
    }

    /** NestoApp#279 / NestoAPI#858: los pedidos «todo junto» retenidos por una falta que puede decidir, del plazo más cercano. */
    public retenidosPorFalta: RetencionPorFalta[] = [];

    get textoRetenidosPorFalta(): string {
        return textoAvisoRetenidosPorFalta(this.retenidosPorFalta);
    }

    /** Sin sondeo, como los devueltos: al cargar la lista y al volver a ella. */
    public cargarRetenidosPorFalta(): void {
        this.pedidoVentaService.leerRetenidosPorFalta().subscribe(
            lista => this.retenidosPorFalta = retencionesPendientes(lista).filter(r => r.PuedeDecidir)
        );
    }

    /** Abre el de plazo más cercano; al volver, el aviso cuenta los que quedan. */
    public abrirRetenidoPorFalta(): void {
        const primero = this.retenidosPorFalta[0];
        if (!primero) {
            return;
        }
        this.firebaseAnalytics.logEvent('lista_pedidos_abrir_retenido_falta', { pendientes: this.retenidosPorFalta.length });
        this.nav.navigateForward('pedido-venta', { queryParams: { empresa: (primero.Empresa || '1').trim(), numero: +primero.Pedido } });
    }

    /**
     * NestoApp#306 (sugerencia 1523, gemela de Nesto#657): los pedidos mandados a autorizar todavía no existen como pedido y
     * «desaparecían». Sus solicitudes Pendientes (las del vendedor y las que la API le deja autorizar) se enseñan aquí, aparte
     * de los pedidos: sin número, fuera de filtros, recuentos y totales. Al tocarla se abre en «Autorizaciones de pedidos».
     */
    public pendientesAutorizacion: AutorizacionPedido[] = [];

    /** Sin sondeo: al cargar la lista y al volver a ella. Si falla (o la API es anterior), la lista de pedidos sale igual. */
    public cargarPendientesAutorizacion(): void {
        this.autorizacionesPedido.leer(true, false).subscribe({
            next: lista => this.pendientesAutorizacion = solicitudesPendientes(lista),
            error: () => this.pendientesAutorizacion = []
        });
    }

    /** No son pedidos: con los filtros de presupuestos o de picking no pintan nada. */
    get verPendientesAutorizacion(): boolean {
        return this.pendientesAutorizacion.length > 0 && !this.estaFiltradoPresupuestos && !this.estaFiltradoPicking;
    }

    public textoClienteSolicitud(solicitud: AutorizacionPedido): string {
        return textoClienteAutorizacion(solicitud);
    }

    public textoQuienSolicitud(solicitud: AutorizacionPedido): string {
        return textoQuienYCuando(solicitud, esDelUsuario(solicitud, this.usuario?.nombre));
    }

    public abrirSolicitud(solicitud: AutorizacionPedido): void {
        this.firebaseAnalytics.logEvent('lista_pedidos_abrir_pendiente_autorizacion', { id: solicitud.Id });
        this.nav.navigateForward('autorizaciones-pedido', { queryParams: { id: solicitud.Id } });
    }

    /** NestoApp#298: «Nota de entrega» / «Nota de recogida» / «Nota de cobro» si la lista lo trae; '' en un pedido normal. */
    public textoNota(pedido: any): string {
        return textoNotaEntrega(pedido);
    }

    ionViewWillEnter(): void {
        this.cargarDevueltosSinContestar();
        this.cargarRetenidosPorFalta();
        this.cargarPendientesAutorizacion();
    }

    public estaRetenido(pedido: any): boolean {
        return !!pedido && this.retenidos.has(+pedido.numero);
    }

    /** NestoApp#240: «21/10/2026» con cuatro cifras, o «Sin fecha» para las notas de entrega sin determinar (31/12/2099). */
    public textoFecha(fecha: any): string {
        return textoFechaEntrega(fecha);
    }

    public sinFecha(pedido: any): boolean {
        return esFechaSinDeterminar(pedido?.fecha);
    }

    @ViewChild('filtro') selectorPedidos: any;

    ngOnInit(): void {
      setTimeout(()=>{
        this.selectorPedidos.setFocus();
      },500)
    }


    public abrirPedido(pedido: any): void {
        this.nav.navigateForward('pedido-venta',{ queryParams: { empresa: pedido.empresa, numero: pedido.numero }});
    }

    public abrirPedidoNumero(numeroPedido: any): void {
        this.nav.navigateForward('pedido-venta', {queryParams:{ empresa: "1", numero: +numeroPedido }});
    }

    // Issue #150: abre el pedido en la plantilla de venta en modo edición (Nesto#397 Parte 2).
    public modificarConPlantilla(pedido: any): void {
        this.firebaseAnalytics.logEvent("modificar_pedido_con_plantilla", { empresa: pedido.empresa, pedido: pedido.numero });
        this.nav.navigateForward('plantilla-venta', { queryParams: { empresa: pedido.empresa, numero: pedido.numero }});
    }

    public async cargarDatos(): Promise<void> {
        const loading: any = await this.loadingCtrl.create({
            message: 'Cargando Pedidos...',
        });

        await loading.present();

        this.servicio.cargarLista(this.estaFiltradoPresupuestos).subscribe(
            async data => {
                if (data.length === 0) {
                    const alert = await this.alertCtrl.create({
                        header: 'Error',
                        message: 'No hay ningún pedido pendiente de servir',
                        buttons: ['Ok'],
                    });
                    await alert.present();
                } else {
                    this.inicializarDatos(data);
                    this.cargarRetenidos(); // NestoApp#254
                }
            },
            async error => {
                await loading.dismiss();
                this.errorMessage = <any>error;
            },
            async () => {
                await loading.dismiss();
            }
        );
    }

    public async mostrarFiltros() {
        const alert = await this.alertCtrl.create({
          header: 'Seleccione los filtros',
          inputs: [{
            type: 'checkbox',
            label: 'Presupuestos',
            value: 'presupuestos',
            checked: this.estaFiltradoPresupuestos,
            handler: data => { 
                this.firebaseAnalytics.logEvent("lista_pedidos_filtro", {filtro: "presupuestos", valor: data.checked});
                this.estaFiltradoPresupuestos = data.checked
            }
          },
          {
            type: 'checkbox',
            label: 'Pendientes',
            value: 'pendientes',
            checked: this.estaFiltradoPendientes,
            handler: data => { 
                this.firebaseAnalytics.logEvent("lista_pedidos_filtro", {filtro: "pendientes", valor: data.checked});
                this.estaFiltradoPendientes = data.checked
            }
          },
          {
            type: 'checkbox',
            label: 'Picking',
            value: 'picking',
            checked: this.estaFiltradoPicking,
            handler: data => { 
                this.firebaseAnalytics.logEvent("lista_pedidos_filtro", {filtro: "picking", valor: data.checked});
                this.estaFiltradoPicking = data.checked
            }
          }],
          buttons: [
            {text:'OK'}
          ]
        });

        await alert.present();
    }

    public async descargarPedido(event: Event, pedido: any): Promise<void> {
        event.stopPropagation();
        const loading: any = await this.loadingCtrl.create({
            message: this.mostrarImagenes ? 'Generando PDF con imágenes...' : 'Generando PDF pedido...',
        });

        await loading.present();

        this.servicio.descargarPedido(pedido.empresa, pedido.numero, this.mostrarImagenes).then(
            async (rutaArchivo: string) => {
                this.firebaseAnalytics.logEvent("descargar_pedido", {empresa: pedido.empresa, pedido: pedido.numero});
                await loading.dismiss();
                try {
                    await this.fileOpener.open(rutaArchivo, 'application/pdf');
                } catch (errorOpen) {
                    const msgOpen = errorOpen?.message || errorOpen?.body || JSON.stringify(errorOpen);
                    const alertOpen = await this.alertCtrl.create({
                        header: 'No se pudo abrir el PDF',
                        message: 'El archivo se descargó pero no se pudo abrir: ' + msgOpen,
                        buttons: ['Ok']
                    });
                    await alertOpen.present();
                }
            },
            async error => {
                await loading.dismiss();
                this.errorMessage = <any>error;
                const msg = error?.message || error?.body || error?.http_status || error?.code || JSON.stringify(error);
                const alert = await this.alertCtrl.create({
                    header: 'Error al descargar el pedido',
                    message: msg,
                    buttons: ['Ok']
                });
                await alert.present();
            }
        );
    }
}
