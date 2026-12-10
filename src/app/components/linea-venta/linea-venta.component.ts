import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FirebaseAnalytics } from 'src/app/services/firebase-analytics.service';
import { AlertController, NavController } from '@ionic/angular';
import { ProductoComponent } from '../producto/producto.component';
import { LineaVenta } from './linea-venta';
import { LineaVentaService } from './linea-venta.service';
import { ProcessedApiError } from 'src/app/models/api-error.model';
import { objetoDeQueryParam } from 'src/app/utils/query-param';
import { esLineaDePortes, TEXTO_PORTES_SOLO_LECTURA } from 'src/app/models/guardado-pedido.model';
import { MotivoDescuento, leerMotivoDescuento } from 'src/app/models/motivo-descuento.model';

@Component({
    selector: 'app-linea-venta',
    templateUrl: './linea-venta.component.html',
    styleUrls: ['./linea-venta.component.scss'],
    standalone: false
})
export class LineaVentaComponent implements OnInit {
    
  public linea: LineaVenta;
  private cliente: string;
  private contacto: string;
  public errorMessage: string;
  public descuentoCadena: string;
  cantidadAnterior: number; // lo usamos para ejecutar cambiarProducto solo si cambia la cantidad

constructor(
  private servicio: LineaVentaService, 
  private alertCtrl: AlertController, 
  private nav: NavController,
  private route: ActivatedRoute,
  private firebaseAnalytics: FirebaseAnalytics
  ) {
      this.linea = objetoDeQueryParam(this.route.snapshot.queryParams.linea);
      this.cliente = this.route.snapshot.queryParams.cliente;
      this.contacto = this.route.snapshot.queryParams.contacto;
      // Issue #155: en build Web, tras recargar el WebView, la línea puede llegar
      // como "[object Object]". Si se perdió, volvemos atrás en vez de reventar.
      if (!this.linea) {
          this.nav.pop();
          return;
      }
      this.actualizarDescuento(this.linea.DescuentoLinea * 100);
      this.cantidadAnterior = this.linea.Cantidad;
      this.cargarMotivoDescuento();
  }

  // ---- NestoApp#304: los portes son de solo lectura (caso 932043) ----
  public readonly textoPortesSoloLectura = TEXTO_PORTES_SOLO_LECTURA;

  get esPortes(): boolean {
      return esLineaDePortes(this.linea);
  }

  /** Solo las líneas de producto se buscan en api/Productos: una cuenta contable o un texto no es un producto. */
  private get esLineaDeProducto(): boolean {
      return this.linea.tipoLinea == null || Number(this.linea.tipoLinea) === 1;
  }

  // ---- NestoApp#307: de dónde sale el descuento («Descuento por Outlet», «Descuento de la campaña…») ----
  public motivoDescuento: MotivoDescuento | null = null;

  /**
   * Al abrir una línea que ya tiene descuento de producto, se pregunta el motivo (la consulta va por la caché). Solo se
   * enseña si el descuento que explica la API es el que tiene la línea. No cambia nada de la línea.
   */
  private cargarMotivoDescuento(): void {
      if (!this.esLineaDeProducto || !this.linea.Producto || !(this.linea.DescuentoProducto > 0)) {
          return;
      }
      this.servicio.getProducto(this.linea.Producto, this.cliente, this.contacto, this.linea.Cantidad).subscribe({
          next: data => {
              if (data && Math.abs((+data.descuento || 0) - this.linea.DescuentoProducto) < 0.0001) {
                  this.motivoDescuento = leerMotivoDescuento(data);
              }
          },
          error: () => { }
      });
  }

  @ViewChild('inputProducto') txtProducto: any;

  ngOnInit(): void {
    setTimeout(() => {
      this.txtProducto.setFocus();      
    }, 200);
  }

  submitted = false;
  onSubmit() { this.submitted = true; }

  public actualizarDescuento(dto: any): void {
      if(isNaN(dto)) {
          dto = (String(dto)).replace(/[^\d.-]/g, '');
      }
      
      this.linea.DescuentoLinea = dto / 100;
      this.descuentoCadena = dto + '%';
  }

  public cambiarCantidad(nuevoProducto: string) {
    if (this.cantidadAnterior == this.linea.Cantidad) {
      return;
    }
    this.cantidadAnterior = this.linea.Cantidad;
    // NestoApp#304: antes se vaciaba el producto para forzar la consulta y, si la API no lo encontraba (la cuenta de
    // portes no es un producto), la línea se quedaba SIN producto y así viajaba al guardar (caso 932043).
    if (this.esPortes || !this.esLineaDeProducto) {
      return;
    }
    this.cambiarProducto(nuevoProducto, true);
  }

  /** @param forzar vuelve a pedir precio y descuento aunque el producto sea el mismo (ha cambiado la cantidad). */
  public cambiarProducto(nuevoProducto: string, forzar: boolean = false): void {
    if (this.esPortes || (!forzar && nuevoProducto == this.linea.Producto))  {
      return;
    }
      this.servicio.getProducto(nuevoProducto, this.cliente, this.contacto, this.linea.Cantidad).subscribe(
          async data => {
              if (data.length === 0) {
                  const alert: any = await this.alertCtrl.create({
                      header: 'Error',
                      message: 'No existe el producto ' + nuevoProducto,
                      buttons: ['Ok'],
                  });
                  await alert.present();
              } else {
                  this.firebaseAnalytics.logEvent("cambiar_producto", {productoAnterior: this.linea.Producto, productoNuevo: nuevoProducto});
                  this.linea.Producto = nuevoProducto;
                  this.linea.PrecioUnitario = data.precio;
                  this.linea.texto = data.nombre;
                  this.linea.AplicarDescuento = data.aplicarDescuento;
                  this.linea.DescuentoProducto = data.descuento;
                  this.linea.DescuentoLinea = 0;
                  this.actualizarDescuento(0);
                  this.motivoDescuento = leerMotivoDescuento(data); // NestoApp#307
              }
          },
          async (error: ProcessedApiError) => {
              // Issue #124: si el código de barras está en varios productos, el backend
              // devuelve 409 con la lista de candidatos. Mostrar selector y reintentar
              // con el número del producto elegido.
              if (error?.statusCode === 409 && Array.isArray(error.originalError?.error)) {
                  const elegido = await this.elegirProductoCandidato(error.originalError.error);
                  if (elegido) {
                      this.cambiarProducto(elegido);
                  }
                  return;
              }
              this.errorMessage = <any>error;
          },
          () => {
              // loading.dismiss();
          }
      );
  }

  private async elegirProductoCandidato(candidatos: { producto: string; nombre: string }[]): Promise<string | null> {
    if (!candidatos || candidatos.length === 0) return null;
    return new Promise<string | null>(async resolve => {
      const alert = await this.alertCtrl.create({
        header: 'Código de barras compartido',
        message: 'Elige el producto:',
        inputs: candidatos.map((c, i) => ({
          name: 'producto',
          type: 'radio' as const,
          label: `${c.producto} - ${c.nombre}`,
          value: c.producto,
          checked: i === 0
        })),
        buttons: [
          { text: 'Cancelar', role: 'cancel', handler: () => resolve(null) },
          { text: 'Aceptar', handler: (value: string) => resolve(value || null) }
        ]
      });
      await alert.present();
    });
  }

  public abrirProducto(): void {
    this.firebaseAnalytics.logEvent("abrir_producto", {producto: this.linea.Producto});
    this.nav.navigateForward('producto', { queryParams: { empresa: "1", producto: this.linea.Producto }});
  }

  public seleccionarTexto(evento: any): void {
    const nativeInputEle = evento.target;
    nativeInputEle.getInputElement().then(
      a => a.select()
    )
  }
}
