import { Component, ViewChild, AfterViewInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Keyboard } from '../../services/keyboard.service';
import { NavController, AlertController, ToastController, NavParams } from '@ionic/angular';
import { Events } from 'src/app/services/events.service';
import { SelectorPlantillaVentaDetalleService } from './selector-plantilla-venta-detalle.service';
import { objetoDeQueryParam } from '../../utils/query-param';
import { aplicarStockDelAlmacen, colorStock, explicacionStock } from 'src/app/models/stock-almacen';

import { ORIGEN_DESCUENTO_OUTLET, leerMotivoDescuento } from 'src/app/models/motivo-descuento.model';

@Component({
    selector: 'selector-plantilla-venta-detalle',
    templateUrl: './selector-plantilla-venta-detalle.component.html',
    styleUrls: ['./selector-plantilla-venta-detalle.component.scss'],
    standalone: false
})
export class SelectorPlantillaVentaDetalleComponent implements AfterViewInit {

  constructor(
    private servicio: SelectorPlantillaVentaDetalleService, 
    nav: NavController, 
    alertCtrl: AlertController, 
    toastCtrl: ToastController, 
    private keyboard: Keyboard,
    private route: ActivatedRoute,
    public events: Events
    ) {
      this.nav = nav;
      this.producto = objetoDeQueryParam(this.route.snapshot.queryParams.producto);
      this.cliente = objetoDeQueryParam(this.route.snapshot.queryParams.cliente) || this.route.snapshot.queryParams.cliente;
      this.almacen = objetoDeQueryParam(this.route.snapshot.queryParams.almacen) || this.route.snapshot.queryParams.almacen;
      this.servicio = servicio;
      this.alertCtrl = alertCtrl;
      this.toastCtrl = toastCtrl;

      // Issue #155: en build Web, tras recargar el WebView, el producto puede llegar
      // como "[object Object]" y romper todo el constructor. Si se perdió, volvemos
      // atrás para que el vendedor reabra el detalle en vez de ver una pantalla rota.
      if (!this.producto) {
          this.nav.pop();
          return;
      }

      if (!this.producto.stockActualizado) {
          console.log("comprobar si existe el producto");
          this.comprobarSiExisteElProducto(this.producto, this.almacen);
      }
      // this.actualizarDescuento(this.producto.descuento * 100); // aquí se inicializaría con el descuento del cliente * 100
      if (this.producto.cantidad === 0 && this.producto.cantidadOferta === 0) {
          console.log("Actualizar cantidad");
          this.actualizarCantidad(this.producto);
      } 
      this.actualizarDescuento(this.producto.descuento * 100);
      // Issue #127: inicializar visualización del descuento de la oferta (si está personalizada).
      this.descuentoOfertaMostrar = ((this.producto.descuentoOferta || 0) * 100) + '%';
  }

  @ViewChild('txtCantidad') myTxtCantidad;

  ngAfterViewInit() {
    this.setFocus();
  }


  public setFocus(): void {
    setTimeout(() => {
      this.myTxtCantidad.setFocus();
      this.keyboard.show();
    }, 400);
  }


  private errorMessage: string;
  private nav: NavController;
  public producto: any;
  private cliente: any;
  public descuentoMostrar: string;
  public descuentoOfertaMostrar: string;
  private alertCtrl: AlertController;
  private toastCtrl: ToastController;
  public almacen: any;

  private comprobarSiExisteElProducto(producto: any, almacen: any): void {
      this.servicio.cargarStockProducto(this.producto, almacen).subscribe(
          data => {
              aplicarStockDelAlmacen(producto, data);
              producto.urlImagen = data.urlImagen;
          },
          error => { 
              this.errorMessage = <any>error;
              console.log("Error: " + error);
          }
      );
  }

  public actualizarCantidad(producto: any): void {
      // NestoApp#309 (como Nesto 1.10.76.0): la línea del regalo de bienvenida es una unidad al 100 % y no se
      // recalcula: pedir el precio a la API le pisaría el descuento y dejaría de ser un regalo. Con 0 se quita.
      if (producto?.esRegaloBienvenida) {
          producto.cantidad = +producto.cantidad > 0 ? 1 : 0;
          producto.cantidadOferta = 0;
          this.seleccionarColorStock(producto);
          return;
      }
      if (producto.cantidadOferta > 0) {
          console.log("No aplicar descuento");
          producto.aplicarDescuento = false;
          this.descuentoMostrar = "0";
          producto.descuento = 0;
          this.actualizarDescuento(0);
      } else {
          console.log("Guardamos aplicar descuento ficha");
          producto.aplicarDescuento = producto.aplicarDescuentoFicha;
      }

      this.servicio.actualizarPrecioProducto(producto, this.cliente).subscribe(
          data => {
              // NestoApp#307: de dónde sale el descuento («Descuento por Outlet»…). Solo informa; con oferta no hay descuento.
              const motivo = leerMotivoDescuento(data);
              producto.motivoDescuento = motivo && data.aplicarDescuento ? motivo.texto : null;
              producto.origenDescuento = motivo && data.aplicarDescuento ? motivo.origen : null;
              // NestoApp#302: la línea viene de un pedido ya grabado: su precio y su descuento son los del pedido y no
              // se recalculan al cambiar la cantidad (el vendedor sí puede cambiarlos a mano).
              if (producto.descuentosDelPedido) {
                  return;
              }
              if (!this.producto.precioEstaModificado && producto.precio !== data.precio) {
                  console.log("Actualizamos precio");
                  producto.precio = data.precio;
              }
              if (producto.aplicarDescuento !== data.aplicarDescuento) {
                  producto.aplicarDescuento = data.aplicarDescuento;
                  console.log("Aplicar descuento es diferente");
                  if (!producto.aplicarDescuento && producto.descuento !== 0) {
                      producto.descuento = 0;
                      console.log("Hay descuento y lo actualizamos a cero");
                      this.actualizarDescuento(0);
                  }
              }
              if (producto.aplicarDescuento && producto.descuento !== data.descuento) {
                  producto.descuento = data.descuento;
                  console.log("Hay descuento y lo actualizamos con valor");
                  this.actualizarDescuento(producto.descuento * 100);
              }
              // if (producto.descuento < producto.descuentoProducto || !producto.aplicarDescuento) {
              //this.actualizarDescuento(producto.aplicarDescuento ? producto.descuentoProducto * 100 : 0);
              // }
          },
          error => { 
              this.errorMessage = <any>error;
              console.log("Error: " + error);
          }
      );

      this.seleccionarColorStock(producto);
  }

  public actualizarPrecio(): void {
      // Esto lo hacemos porque guarda el precio como string y da error
      this.producto.precio = +this.producto.precio;
      this.producto.precioEstaModificado = true;
  }

  private seleccionarColorStock(producto: any): void {
      producto.colorStock = colorStock(producto);
  }

  /** NestoApp#307: el motivo solo se enseña mientras la línea lleva descuento. */
  get motivoDescuento(): string {
      return +this.producto?.descuento > 0 ? (this.producto.motivoDescuento || '') : '';
  }

  get descuentoEsDeOutlet(): boolean {
      return this.producto?.origenDescuento === ORIGEN_DESCUENTO_OUTLET;
  }

  public actualizarDescuento(descuento: number): void {
      this.producto.descuento = descuento / 100;
      this.descuentoMostrar = descuento + '%';
  }

  // Issue #127: gestión de la oferta personalizada (precio + dto sobre la unidad de oferta).
  public actualizarOferta(): void {
      if (!this.producto.personalizarOferta) {
          this.producto.precioOferta = 0;
          this.producto.descuentoOferta = 0;
          this.descuentoOfertaMostrar = '0%';
      } else if (this.producto.precioOferta == null || this.producto.precioOferta === 0) {
          this.producto.precioOferta = +this.producto.precio || 0;
      }
  }

  public actualizarDescuentoOferta(descuento: any): void {
      let dto = descuento;
      if (isNaN(dto)) {
          dto = String(dto).replace(/[^\d.-]/g, '');
      }
      const num = +dto || 0;
      this.producto.descuentoOferta = num / 100;
      this.descuentoOfertaMostrar = num + '%';
  }

  /**
   * Issue #129: la unidad de oferta personalizada debe ser estrictamente más barata
   * que la línea normal del mismo producto. Si no, no aporta beneficio y el pedido
   * sería una "falsa oferta" (regresión de #127). El servidor también la rechazaría
   * (NestoAPI ValidadorOfertaSinBeneficio), pero avisamos en cliente para no llegar.
   */
  public ofertaSinBeneficio(): boolean {
      return SelectorPlantillaVentaDetalleComponent.ofertaSinBeneficio(this.producto);
  }

  public static ofertaSinBeneficio(producto: any): boolean {
      if (!producto?.personalizarOferta) return false;
      if (!(+producto.cantidadOferta > 0)) return false;
      const efectivoOferta = (+producto.precioOferta || 0) * (1 - (+producto.descuentoOferta || 0));
      const efectivoNormal = (+producto.precio || 0) * (1 - (+producto.descuento || 0));
      return efectivoOferta >= efectivoNormal;
  }

  public seleccionarTexto(evento: any): void {
    const nativeInputEle = evento.target;
    nativeInputEle.getInputElement().then(
      a => a.select()
    )
  }

  public abrirUltimasVentas(): void {
      this.nav.navigateForward('ultimas-ventas-producto-cliente', { queryParams: { producto: this.producto.producto, cliente: this.cliente }});
  }

  /**
   * Las unidades de oferta no se tocan si la ficha del producto no admite descuento ni en el regalo de bienvenida (#309).
   * Devuelve siempre un booleano: con `disabled="{{...}}"` un undefined se pintaba como '' y para Ionic disabled="" es
   * «deshabilitado», así que desde la 2.30.1 nadie podía poner oferta (14/12/2026).
   */
  public ofertaBloqueada(producto: any): boolean {
      return !producto?.aplicarDescuentoFicha || !!producto?.esRegaloBienvenida;
  }

  public sePuedeHacerDescuento(producto: any): boolean {
      if (producto?.esRegaloBienvenida) {
          return false; // NestoApp#309: ni el precio ni el descuento del regalo se tocan
      }
      return (producto.cantidadOferta === 0 || producto.cantidadOferta === "0") && !!producto.aplicarDescuento && producto.subGrupo.toLowerCase() !== 'otros aparatos';
  }

  public async mostrarStock(producto: any): Promise<void> {
      let texto: string;

      if (producto.stock == 0) {
          texto = 'No hay stock de este producto'
      } else if (producto.stock == producto.cantidadDisponible) {
          texto = 'Hay ' + producto.stock + ' unidades en stock y todas están disponibles.'
      } else {
          texto = 'Hay ' + producto.stock + ' unidades en stock, pero solo ' + producto.cantidadDisponible + ' están disponibles.'
      }
      // Nesto 02/12/26: qué significa el color de la línea (verde, amarillo, azul, oscuro o rojo).
      const explicacion = explicacionStock(producto);
      if (explicacion) {
          texto += '\n\n' + explicacion;
      }

      const alert = await this.alertCtrl.create({
          header: 'Stock',
          message: texto,
          cssClass: 'alerta-texto-con-saltos',
          buttons: ['OK']
      });
      await alert.present();
  }

  public abrirProducto(): void {
    this.nav.navigateForward('producto', { queryParams: { empresa: "1", producto: this.producto.producto }});
  }

  /**
   * Issue #183: el refresco del carrito colgaba del (click) de la flecha de atrás, así que
   * salir con el botón atrás de Android dejaba el resumen desactualizado. En el ciclo de vida
   * de la página se dispara se salga por donde se salga (flecha, atrás o gesto).
   */
  public ionViewWillLeave() {
    this.events.publish('carritoModificado');
  }
}
