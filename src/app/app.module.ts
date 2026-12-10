import { APP_INITIALIZER, CUSTOM_ELEMENTS_SCHEMA, ErrorHandler, LOCALE_ID, NgModule } from '@angular/core';
import { GlobalErrorHandler } from './services/global-error-handler';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';

import { IonicModule, IonicRouteStrategy, NavParams } from '@ionic/angular';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { Usuario } from './models/Usuario';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { IonicStorageModule } from '@ionic/storage-angular';
import { Storage } from '@ionic/storage-angular'
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { CommonModule } from '@angular/common';
import { ProfileComponent } from './components/profile/profile/profile.component';
import { FormsModule } from '@angular/forms';
import { ProductoComponent } from './components/producto/producto.component';
import localeEs from '@angular/common/locales/es';
import { registerLocaleData } from '@angular/common';
import { ComisionesComponent } from './components/comisiones/comisiones.component';
import { SelectorVendedoresComponent } from './components/selector-vendedores/selector-vendedores.component';
import { ClienteComponent } from './components/cliente/cliente.component';
import { SelectorFormasPagoComponent } from './components/selector-formas-pago/selector-formas-pago.component';
import { SelectorPlazosPagoComponent } from './components/selector-plazos-pago/selector-plazos-pago.component';
import { SelectorCCCComponent } from './components/selector-ccc/selector-ccc.component';
import { ClientesMismoTelefonoComponent } from './components/cliente/clientes-mismo-telefono';
import { ModalPasarPedidosCambioFiscalComponent } from './components/cliente/modal-pasar-pedidos-cambio-fiscal.component';
import { QueEsDireccionComponent } from './components/cliente/direccion-alta/que-es-direccion.component';
import { BloqueDireccionAltaComponent } from './components/cliente/direccion-alta/bloque-direccion-alta.component';
import { SelectorAlmacenesComponent } from './components/selector-almacenes/selector-almacenes.component';
import { SelectorDireccionesEntregaComponent } from './components/selector-direcciones-entrega/selector-direcciones-entrega.component';
import { SelectorProductosComponent } from './components/selector-productos/selector-productos.component';
import { ComisionesDetalleComponent } from './components/comisiones-detalle/comisiones-detalle.component';
import { File } from '@awesome-cordova-plugins/file/ngx';
import { ExtractoClienteComponent, ModalEnviarEnlaceCobroComponent } from './components/extracto-cliente/extracto-cliente.component';
import { SelectorClientesComponent } from './components/selector-clientes/selector-clientes.component';
import { ListaProductosComponent } from './components/lista-productos/lista-productos.component';
import { ListaRapportsComponent } from './components/lista-rapports/lista-rapports.component';
import { RapportComponent } from './components/rapport/rapport.component';
import { ListaPedidosVentaComponent } from './components/lista-pedidos-venta/lista-pedidos-venta.component';
import { PedidoVentaComponent } from './components/pedido-venta/pedido-venta.component';
import { ModalElegirClienteComponent } from './components/pedido-venta/modal-elegir-cliente.component';
import { ModalInscribirEventoComponent } from './components/inscribir-evento/modal-inscribir-evento.component';
import { LineaVentaComponent } from './components/linea-venta/linea-venta.component';
import { NifIncorrectosComponent } from './components/nif-incorrectos/nif-incorrectos.component';
import { OfertasAutorizadasComponent } from './components/ofertas-autorizadas/ofertas-autorizadas.component';
import { SelectorPlantillaVentaComponent } from './components/selector-plantilla-venta/selector-plantilla-venta.component';
import { SelectorPlantillaVentaDetalleComponent } from './components/selector-plantilla-venta-detalle/selector-plantilla-venta-detalle.component';
import { PlantillaVentaComponent } from './components/plantilla-venta/plantilla-venta.component';
import { ModalListaBorradoresComponent } from './components/plantilla-venta/modal-lista-borradores.component';
import { ModalElegirCursoComponent } from './components/plantilla-venta/modal-elegir-curso.component';
import { VideoNovedadComponent } from './components/profile/video-novedad/video-novedad.component';
import { EventoComponent } from './components/evento/evento.component';
import { EventosComponent } from './components/eventos/eventos.component';
import { EnviosDevueltosComponent } from './components/envios-devueltos/envios-devueltos.component';
import { EnvioDevueltoComponent } from './components/envios-devueltos/envio-devuelto.component';
import { RecogidasComponent } from './components/recogidas/recogidas.component';
import { AutorizacionesPedidoComponent } from './components/autorizaciones-pedido/autorizaciones-pedido.component';
import { CodigoBarrasComponent } from './components/recogidas/codigo-barras.component';
import { GloboComponent } from './components/globo/globo.component';
import { GloboAnclaDirective } from './components/globo/globo-ancla.directive';
import { PedidosEnRiesgoComponent } from './components/pedidos-en-riesgo/pedidos-en-riesgo.component';
import { MiAlmacenComponent } from './components/mi-almacen/mi-almacen.component';
import { AdelantarCuponComponent } from './components/adelantar-cupon/adelantar-cupon.component';
import { VisorImagenComponent } from './components/visor-imagen/visor-imagen.component';
import { NovedadFeedbackComponent } from './components/profile/novedad-feedback/novedad-feedback.component';
import { CapturaAdjuntaComponent } from './components/profile/captura-adjunta/captura-adjunta.component';
import { SugerirCaracteristicaComponent } from './components/profile/sugerir-caracteristica/sugerir-caracteristica.component';
import { SugerenciasProductosComponent } from './components/plantilla-venta/sugerencias-productos/sugerencias-productos.component';
import { AyudaSugerenciasProductosComponent } from './components/plantilla-venta/sugerencias-productos/ayuda-sugerencias-productos.component';
import { SelectorRegalosComponent } from './components/selector-regalos/selector-regalos.component';
import { ModalResumenVentasComponent } from './components/resumen-ventas/modal-resumen-ventas.component';
import { UltimasVentasProductoClienteComponent } from './components/ultimas-ventas-producto-cliente/ultimas-ventas-producto-cliente.component';
import { CanDeactivateGuard } from './utils/can-deactivate-guard';
import { CacheModule } from "./services/cache.service";
import { IPublicClientApplication,
         PublicClientApplication,
         BrowserCacheLocation } from '@azure/msal-browser';
import { MsalModule,
         MsalService,
         MSAL_INSTANCE } from '@azure/msal-angular';
import { OAuthSettings } from '../oauth';
import { AlertsComponent } from '../app/alerts/alerts.component';
import { ResumenVentasComponent } from './components/resumen-ventas/resumen-ventas.component';
import { ImporteOTextoPipe } from './pipes/importe-o-texto.pipe';
import { TrozosMencionPipe } from './pipes/trozos-mencion.pipe';
import { BuzonNotificacionesComponent } from './components/buzon-notificaciones/buzon-notificaciones.component';
import { TextareaMencionesComponent } from './components/profile/textarea-menciones/textarea-menciones.component';


registerLocaleData(localeEs);

const storage = new Storage();

export function initializeStorage(storage: Storage) {
  return () => storage.create();
}

let msalInstance: IPublicClientApplication | undefined = undefined;

export function MSALInstanceFactory(): IPublicClientApplication {
  msalInstance = msalInstance ?? new PublicClientApplication({
    auth: {
      clientId: OAuthSettings.appId,
      redirectUri: OAuthSettings.redirectUri,
      postLogoutRedirectUri: OAuthSettings.redirectUri
    },
    cache: {
      cacheLocation: BrowserCacheLocation.LocalStorage,
    }
  });

  return msalInstance;
}


@NgModule({ declarations: [
        AppComponent,
        ProfileComponent,
        ProductoComponent,
        ComisionesComponent,
        SelectorVendedoresComponent,
        ClienteComponent,
        ClientesMismoTelefonoComponent,
        ModalPasarPedidosCambioFiscalComponent,
        QueEsDireccionComponent,
        BloqueDireccionAltaComponent,
        SelectorFormasPagoComponent,
        SelectorPlazosPagoComponent,
        SelectorCCCComponent,
        SelectorAlmacenesComponent,
        SelectorDireccionesEntregaComponent,
        SelectorProductosComponent,
        ComisionesDetalleComponent,
        ExtractoClienteComponent,
        ModalEnviarEnlaceCobroComponent,
        SelectorClientesComponent,
        ListaProductosComponent,
        ListaRapportsComponent,
        RapportComponent,
        ListaPedidosVentaComponent,
        PedidoVentaComponent,
        LineaVentaComponent,
        NifIncorrectosComponent,
        OfertasAutorizadasComponent,
        SelectorPlantillaVentaComponent,
        SelectorPlantillaVentaDetalleComponent,
        PlantillaVentaComponent,
        ModalListaBorradoresComponent,
        ModalElegirCursoComponent,
        VideoNovedadComponent,
        EventoComponent,
        EventosComponent,
        EnviosDevueltosComponent,
        EnvioDevueltoComponent,
        RecogidasComponent,
        AutorizacionesPedidoComponent, // NestoApp#280
        CodigoBarrasComponent,
        GloboComponent,
        GloboAnclaDirective,
        PedidosEnRiesgoComponent,
        MiAlmacenComponent,
        AdelantarCuponComponent,
        VisorImagenComponent,
        NovedadFeedbackComponent,
        CapturaAdjuntaComponent,
        SugerirCaracteristicaComponent,
        SugerenciasProductosComponent,
        AyudaSugerenciasProductosComponent,
        UltimasVentasProductoClienteComponent,
        AlertsComponent,
        ResumenVentasComponent,
        SelectorRegalosComponent,
        ModalResumenVentasComponent,
        ModalElegirClienteComponent,
        ModalInscribirEventoComponent,
        ImporteOTextoPipe,
        TrozosMencionPipe,
        BuzonNotificacionesComponent,
        TextareaMencionesComponent
    ],
    bootstrap: [AppComponent],
    schemas: [CUSTOM_ELEMENTS_SCHEMA], imports: [BrowserModule,
        IonicModule.forRoot({ innerHTMLTemplatesEnabled: true }),
        AppRoutingModule,
        IonicStorageModule.forRoot(),
        CommonModule,
        FormsModule,
        CacheModule.forRoot({ keyPrefix: 'NestoApp' }),
        MsalModule], providers: [
        { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
        { provide: LOCALE_ID, useValue: 'es' },
        Usuario,
        JwtHelperService,
        NavParams,
        File,
        CanDeactivateGuard,
        {
            provide: MSAL_INSTANCE,
            useFactory: MSALInstanceFactory
        },
        MsalService,
        {
            provide: APP_INITIALIZER,
            useFactory: initializeStorage,
            deps: [Storage],
            multi: true
        },
        {
            provide: HTTP_INTERCEPTORS,
            useClass: AuthInterceptor,
            multi: true
        },
        { provide: ErrorHandler, useClass: GlobalErrorHandler },
        provideHttpClient(withInterceptorsFromDi())
    ] })
export class AppModule {}
