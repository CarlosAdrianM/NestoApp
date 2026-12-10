import { CodigosBarrasService } from '../../services/codigos-barras.service';
import { Component, EventEmitter, Input, OnDestroy, Output, ViewChild, OnChanges } from '@angular/core';
import { esLineaCurso, esLineaFormacion, vaEnPedidoAparte } from 'src/app/models/eventos.model';
import { Keyboard } from '../../services/keyboard.service';
import { AlertController, LoadingController, NavController, ToastController } from '@ionic/angular';
import { SelectorBase } from '../selectorbase/selectorbase.component';
import { SelectorPlantillaVentaService } from './selector-plantilla-venta.service';
import { FirebaseAnalytics } from 'src/app/services/firebase-analytics.service';
import { LineaPlantillaVenta } from 'src/app/models/borrador-plantilla-venta.model';
import { Usuario } from 'src/app/models/Usuario';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { catchError, defaultIfEmpty, tap } from 'rxjs/operators';
import { SelectorPlantillaVentaDetalleService } from '../selector-plantilla-venta-detalle/selector-plantilla-venta-detalle.service';
import { aplicarStockDelAlmacen, ponerDisponibleDelAlmacen } from 'src/app/models/stock-almacen';
import { RegaloPrimerPedido, camposRegaloPrimerPedido, hayRegaloPrimerPedido, lineaRegaloPrimerPedido } from 'src/app/models/regalo-primer-pedido.model';

@Component({
    selector: 'selector-plantilla-venta',
    templateUrl: './selector-plantilla-venta.component.html',
    styleUrls: ['./selector-plantilla-venta.component.scss'],
    standalone: false
})
export class SelectorPlantillaVentaComponent extends SelectorBase implements OnDestroy, OnChanges {

  @Input() public cliente: any;
  @Input() public estadoCliente: number;
  @Input() public almacen: any;
  @Input() public servirJunto: boolean = true;
  private loadingActivo: HTMLIonLoadingElement | null = null;

  // Output para notificar cuando los productos terminan de cargar (Issue #77)
  @Output() productosCargados = new EventEmitter<void>();
  /** NestoApp#244: al tocar un curso no se abre el detalle: la plantilla elige evento y modalidad. */
  @Output() cursoElegido = new EventEmitter<any>();
  /**
   * NestoApp#309: la plantilla del cliente ha terminado de cargar, con productos o sin ellos (el cliente nuevo no
   * tiene compras y productosCargados no se emite). Es cuando se puede añadir el regalo de bienvenida.
   */
  @Output() plantillaLista = new EventEmitter<void>();

  constructor(
      private servicio: SelectorPlantillaVentaService, 
      private alertCtrl: AlertController, 
      private loadingCtrl: LoadingController, 
      private nav: NavController,
      private keyboard: Keyboard,
      private firebaseAnalytics: FirebaseAnalytics,
      private usuario: Usuario,
      private toastCtrl: ToastController,
      private codigosBarras: CodigosBarrasService,
      private servicioDetalle: SelectorPlantillaVentaDetalleService) { super(); }

  @ViewChild('filtro') myProductoSearchBar;

  private temporizadorFoco: any = null;

  public setFocus(): void {
      this.cancelarFoco();
      this.temporizadorFoco = setTimeout(() => {
          this.temporizadorFoco = null;
          this.myProductoSearchBar.setFocus();
          this.keyboard.show();
      }, 500);
  }

  /** El foco pendiente no llega: se va a abrir algo encima y el teclado no debe salir (2.25.1). */
  public cancelarFoco(): void {
      if (this.temporizadorFoco) {
          clearTimeout(this.temporizadorFoco);
          this.temporizadorFoco = null;
      }
  }

  ngOnDestroy() {
    this.cancelarFoco();
    if (this.loadingActivo) {
      this.loadingActivo.dismiss().catch(() => {});
      this.loadingActivo = null;
    }
  }

  /** NestoApp#284: el cliente todavía no tiene compras servidas (la plantilla sale vacía; se busca arriba). */
  public clienteSinCompras = false;
  public static readonly TEXTO_CLIENTE_SIN_COMPRAS =
      'Este cliente todavía no tiene compras. Busque los productos en el buscador de arriba.';
  public readonly textoClienteSinCompras = SelectorPlantillaVentaComponent.TEXTO_CLIENTE_SIN_COMPRAS;

  public async cargarDatos(cliente: any): Promise<void> {
      this.clienteSinCompras = false;
      this.quitarRegaloBienvenida(); // NestoApp#309: el regalo era del cliente anterior
      const loading = await this.loadingCtrl.create({
          message: 'Cargando Productos...',
      });
      this.loadingActivo = loading;

      await loading.present();

      this.servicio.getProductos(cliente).subscribe(
          async data => {
              if (data.length === 0) {
                await loading.dismiss();
                this.loadingActivo = null;
                // NestoApp#284: un cliente sin compras no es un error. Se dice en la lista vacía qué hacer.
                this.clienteSinCompras = true;
                this.setFocus();
                this.plantillaLista.emit(); // NestoApp#309
              } else {
                this.servicio.ponerStocks(data, this.almacen, false, this.usuario.almacenesPlantillaVenta.split(',')).subscribe(
                    async data => {
                        data = data.map(function (item): any {
                            const clone: any = Object.assign({}, item); // Objects are pass by referenced, hence, you need to clone object
                            clone.aplicarDescuentoFicha = clone.aplicarDescuento;
                            clone.esSobrePedido = clone.estado != 0;
                            // Issue #127: personalización de unidad de oferta (default = gratis).
                            clone.personalizarOferta = false;
                            clone.precioOferta = 0;
                            clone.descuentoOferta = 0;
                            return clone;
                        });
                        this.inicializarDatos(data);
                        // Emitir evento cuando los productos terminan de cargar (Issue #77)
                        this.productosCargados.emit();
                        this.plantillaLista.emit(); // NestoApp#309: después, para que un borrador ya tenga sus líneas
                    },
                    async error =>{
                        await loading.dismiss();
                        this.loadingActivo = null;
                        this.errorMessage = <any>error
                    },
                    async () => {
                        await loading.dismiss();
                        this.loadingActivo = null;
                        this.setFocus();
                    }
                )
              }
          },
          async error => {
              await loading.dismiss();
              this.loadingActivo = null;
              this.errorMessage = <any>error;
          },
      );
  }

  public colorFondo(producto: any): string {
      if (producto.estado === 4) return 'warning';
      if (producto.estado === 0) return '';
      return 'light';
  }

  public abrirDetalle(producto: any, almacen: any): void {
      if (this.agregarDato(producto)) {
          console.log("Agregado dato");
          producto.aplicarDescuentoFicha = producto.aplicarDescuento;
      }
      // NestoApp#244 / NestoAPI#691: un curso no tiene cantidad ni precio que tocar: evento y modalidad.
      if (esLineaCurso(producto)) {
          this.cursoElegido.emit(producto);
          return;
      }
      this.nav.navigateForward('selector-plantilla-venta-detalle', { queryParams: { producto: producto, cliente: this.cliente, almacen: almacen }});
  }

  public esCurso(producto: any): boolean {
      return esLineaCurso(producto);
  }

  /** NestoApp#290: formación sin evento; se mete como una línea normal y la API la saca a un pedido aparte. */
  public esFormacion(producto: any): boolean {
      return esLineaFormacion(producto);
  }

  public cargarResumen(): any[] {
      const productosResumen: any[] = [];
      this.baseImponiblePedido = 0;
      this.baseImponibleParaPortes = 0;
      for (const value of this.datosIniciales()) {
          if (+value.cantidad !== 0 || +value.cantidadOferta !== 0) {
              productosResumen.push(value);
              console.log("Nº elementos en resumen: " + productosResumen.length);
              value.esSobrePedido = !(value.estado == 0 ||(value.stockActualizado && value.cantidadDisponible >= +value.cantidad + value.cantidadOferta));
              if(!value.stockActualizado) {
                  value.colorSobrePedido = 'default';
              } else if (value.esSobrePedido) {
                  value.colorSobrePedido = 'danger';
              } else {
                  value.colorSobrePedido = 'none';
              }
              const importeLinea = value.cantidad * value.precio * (1 - value.descuento);
              // Issue #127: la unidad de oferta personalizada deja de ser gratis y aporta a los totales.
              const importeOferta = value.personalizarOferta
                  ? (+value.cantidadOferta) * (+value.precioOferta || 0) * (1 - (+value.descuentoOferta || 0))
                  : 0;
              this.baseImponiblePedido += importeLinea + importeOferta;
              // NestoApp#244: los cursos van en un pedido aparte y no cuentan para los portes.
              if (!this.esSobrePedidoParaPortes(value) && !vaEnPedidoAparte(value)) { // #290: ni la formación
                  this.baseImponibleParaPortes += importeLinea + importeOferta;
              }

          }
      }
      console.log("Productos resumen: " +  productosResumen.toString());
      return productosResumen;
  }

  // Issue #122: réplica de GestorPortes.CalcularBaseImponibleProductos (NestoAPI#211).
  // - Servir junto MARCADO: única entrega → ninguna línea es sobre pedido (todas cuentan).
  // - Servir junto DESMARCADO: estado 0 nunca es sobre pedido; las demás son sobre pedido
  //   si no hay stock suficiente en el almacén del pedido.
  private esSobrePedidoParaPortes(linea: any): boolean {
      if (this.servirJunto) return false;
      if (linea.estado === 0) return false;
      if (!linea.stockActualizado) return true;
      return linea.cantidadDisponible < (+linea.cantidad + linea.cantidadOferta);
  }

  public ngOnChanges(changes): void {
      if (changes.servirJunto && Object.keys(changes).length === 1) {
          return; // servirJunto solo afecta al cálculo de portes, no recargar productos
      }
      // Issue #166: cambiar SOLO el almacén con productos ya cargados re-estampa los stocks del
      // nuevo almacén conservando las cantidades, en vez de recargar la plantilla (que las
      // borraría). El resto de cambios (cliente, estadoCliente, carga inicial) sí recargan.
      if (changes.almacen && !changes.almacen.firstChange
          && Object.keys(changes).length === 1
          && this.datosIniciales().length > 0) {
          this.recalcularStocksPorCambioAlmacen();
          return;
      }
      if (this.estadoCliente != 5)
      {
          this.cargarDatos(this.cliente);
      } else {
          this.inicializarDatos([]);
      }
  }

  /**
   * Issue #166: al cambiar el almacén a mitad de pedido, releer los stocks del nuevo almacén y
   * fusionarlos en las líneas existentes (SIN reemplazar los objetos, para no perder las
   * cantidades introducidas ni el estado de cliente: personalización de oferta, descuentos y los
   * enlaces datosInicial/datosFiltrados). El endpoint PonerStock eco las líneas que recibe con el
   * stock estampado, así que conservan las cantidades.
   */
  private recalcularStocksPorCambioAlmacen(): void {
      const almacen = this.almacen;
      const lineas = this.datosIniciales();
      const almacenes = this.usuario.almacenesPlantillaVenta.split(',');
      this.servicio.ponerStocks(lineas, almacen, false, almacenes).subscribe(
          (data: any[]) => {
              const stockPorProducto = new Map<string, any>();
              ponerDisponibleDelAlmacen(data || [], almacen).forEach(l => stockPorProducto.set((l.producto ?? '').toString().trim(), l));
              for (const linea of lineas) {
                  const actualizada = stockPorProducto.get((linea.producto ?? '').toString().trim());
                  if (actualizada) {
                      linea.cantidadDisponible = actualizada.cantidadDisponible;
                      linea.stocks = actualizada.stocks;
                      linea.StockDisponibleTodosLosAlmacenes = actualizada.StockDisponibleTodosLosAlmacenes;
                  }
                  // NestoApp#277: PonerStock no devuelve stockActualizado ni colorStock, y el color de
                  // antes era del almacén anterior: la línea queda sin dato hasta pedir el del nuevo.
                  linea.stockActualizado = false;
                  linea.colorStock = undefined;
              }
              // Las líneas con cantidad piden el stock completo del almacén elegido (como el detalle);
              // las demás lo piden al abrirlas.
              const conCantidad = lineas.filter(l => (+l.cantidad || 0) + (+l.cantidadOferta || 0) > 0);
              forkJoin(conCantidad.map(linea =>
                  this.servicioDetalle.cargarStockProducto(linea, almacen).pipe(
                      tap(stock => aplicarStockDelAlmacen(linea, stock)),
                      catchError(() => of(null))
                  )
              )).pipe(defaultIfEmpty([])).subscribe(() => {
                  // Recalcular colores/sobre-pedido con los nuevos stocks.
                  this.cargarResumen();
                  this.avisarLineasSinStock(almacen, lineas);
              });
          },
          error => this.errorMessage = <any>error
      );
  }

  /** Issue #166: aviso NO bloqueante (toast con recuento) de líneas sin stock en el nuevo almacén. */
  private async avisarLineasSinStock(almacen: string, lineas: any[]): Promise<void> {
      const sinStock = lineas.filter(l =>
          (+l.cantidad + +l.cantidadOferta) > 0 &&
          l.stockActualizado &&
          l.cantidadDisponible < (+l.cantidad + +l.cantidadOferta)
      );
      const mensaje = sinStock.length > 0
          ? `Aviso: ${sinStock.length} producto(s) sin stock suficiente en ${almacen}`
          : `Stock actualizado para ${almacen}`;
      const toast = await this.toastCtrl.create({
          message: mensaje,
          duration: 3500,
          color: sinStock.length > 0 ? 'warning' : 'success',
          position: 'bottom'
      });
      await toast.present();
  }

  public fijarFiltroBuscarEnTodos(evento: any) {
      if (this.datosFiltrados && this.datosFiltrados.length>0) {
          this.fijarFiltro(evento);
      } else {
          this.buscarEnTodosLosProductos(this.myProductoSearchBar.value);
          this.setFocus();
          this.myProductoSearchBar.getInputElement().then(
            a => a.select()
          );
      }
  }

  public buscarContextual(filtro: any): void {
    filtro = filtro.toUpperCase();
    this.quitarTodosLosFiltros();
    this.annadirFiltro(filtro);
    this.firebaseAnalytics.logEvent("busqueda_contextual_plantilla", {cliente: this.cliente, filtro: filtro});
    this.servicio.buscarContextual(filtro, this.operador).subscribe(
        async data => {
            if (data.length === 0) {
                const alert: any = await this.alertCtrl.create({
                    header: 'Error',
                    message: 'No hay productos que coincidan con ' + filtro,
                    buttons: ['Ok'],
                });
                await alert.present();
            } else {
              this.servicio.ponerStocks(data, this.almacen, false, this.usuario.almacenesPlantillaVenta.split(',')).subscribe(
                  async data => {
                      data = data.map(function (item): any {
                          const clone: any = Object.assign({}, item); // Objects are pass by referenced, hence, you need to clone object
                          clone.aplicarDescuentoFicha = clone.aplicarDescuento;
                          clone.esSobrePedido = clone.estado != 0;
                          return clone;
                      });
                      this.inicializarDatosFiltrados(data);
                  },
                  error => this.errorMessage = <any>error
              )
            }
        },
        error => this.errorMessage = <any>error
    );
}

  public buscarEnTodosLosProductos(filtro: any): void {
      filtro = (filtro ?? '').toString().toUpperCase();
      // NestoApp#262: un código de barras se cambia por la referencia del producto (uno; si hay varios se elige).
      if (this.codigosBarras.esCodigoBarras(filtro)) {
          this.codigosBarras.resolverProducto(filtro).then(producto => {
              if (producto) {
                  this.buscarEnTodosLosProductos(producto);
              }
          });
          return;
      }
      this.quitarTodosLosFiltros();
      this.annadirFiltro(filtro);
      this.firebaseAnalytics.logEvent("plantilla_buscar_en_todos_los_productos", {cliente: this.cliente, filtro: filtro});
      this.servicio.buscarProductos(filtro).subscribe(
          async data => {
              if (data.length === 0) {
                  const alert: any = await this.alertCtrl.create({
                      header: 'Error',
                      message: 'No hay productos que coincidan con ' + filtro,
                      buttons: ['Ok'],
                  });
                  await alert.present();
              } else {
                this.servicio.ponerStocks(data, this.almacen, false, this.usuario.almacenesPlantillaVenta.split(',')).subscribe(
                    async data => {
                        data = data.map(function (item): any {
                            const clone: any = Object.assign({}, item); // Objects are pass by referenced, hence, you need to clone object
                            clone.aplicarDescuentoFicha = clone.aplicarDescuento;
                            clone.esSobrePedido = clone.estado != 0;
                            // Issue #127: personalización de unidad de oferta (default = gratis).
                            clone.personalizarOferta = false;
                            clone.precioOferta = 0;
                            clone.descuentoOferta = 0;
                            return clone;
                        });
                        this.inicializarDatosFiltrados(data);
                    },
                    error => this.errorMessage = <any>error
                )
              }
          },
          error => this.errorMessage = <any>error
      );
  }

  public hayAlgunProducto() {
      const datos = this.datosIniciales();
      if (!datos) {
          return false;
      }
      const tieneCantidad = (item) => (+item.cantidad !== 0 || +item.cantidadOferta !== 0);
      return datos.some(tieneCantidad);
  }

  /**
   * Método público para acceder a los datos iniciales
   * Se usa para restaurar borradores (Issue #77)
   */
  public obtenerDatosIniciales(): any[] {
      return this.datosIniciales();
  }

  /**
   * NestoApp#169: pone en la línea de un producto las unidades cobradas y de regalo que sugiere
   * el servidor (NestoAPI#457). Devuelve false si el producto no está en la plantilla cargada,
   * para que el que llama no dé por aplicada una sugerencia que no se ha aplicado.
   */
  public aplicarCantidades(producto: string, cantidad: number, cantidadOferta: number): boolean {
      const linea = (this.datosIniciales() || []).find(d => d.producto?.trim() === producto?.trim());
      if (!linea) {
          return false;
      }
      linea.cantidad = cantidad;
      linea.cantidadOferta = cantidadOferta;
      return true;
  }

  /**
   * NestoApp#211: pone en la línea de un producto el descuento de una oferta escalonada que ya
   * alcanza el pedido (NestoAPI#457, corte 3). Como en la comprobación del servidor, la línea pasa
   * a aplicar descuento. Las unidades no se tocan.
   */
  public aplicarDescuento(producto: string, descuento: number): boolean {
      const linea = (this.datosIniciales() || []).find(d => d.producto?.trim() === producto?.trim());
      if (!linea) {
          return false;
      }
      linea.aplicarDescuento = true;
      linea.descuento = descuento;
      return true;
  }

  /**
   * NestoApp#220 (NestoAPI#581): Compras pide servir otra referencia mientras no haya stock. Pasa las
   * unidades (y las de oferta) del original al sustituto y deja el original a cero. Si el sustituto
   * no está en la plantilla del cliente, se busca como cuando el vendedor lo busca en todos los
   * productos, así que entra con su precio. Devuelve false si no se ha podido sustituir.
   */
  /**
   * La línea de la plantilla de un producto. Si el cliente no lo tiene en su plantilla, se busca como
   * cuando el vendedor lo busca en todos los productos (entra con su precio, a cero unidades).
   * Null si no existe.
   */
  public async lineaDeProducto(numero: string): Promise<any | null> {
      const mismo = (a: any, b: any) => (a ?? '').toString().trim() === (b ?? '').toString().trim();
      let linea = this.datosIniciales().find(d => mismo(d.producto, numero));
      if (linea) {
          return linea;
      }
      const encontrados: any[] = await firstValueFrom(this.servicio.buscarProductos(numero)).catch(() => []);
      const producto = (encontrados || []).find(p => mismo(p.producto, numero));
      if (!producto) {
          return null;
      }
      linea = {
          ...producto,
          cantidad: 0,
          cantidadOferta: 0,
          aplicarDescuentoFicha: producto.aplicarDescuento,
          esSobrePedido: producto.estado != 0,
          personalizarOferta: false,
          precioOferta: 0,
          descuentoOferta: 0
      };
      this.agregarDato(linea);
      return linea;
  }

  /** NestoApp#229: el regalo de una oferta combinada va como unidades de oferta (a precio 0), sumadas a las que hubiera. */
  public async anadirUnidadesOferta(producto: string, unidades: number): Promise<boolean> {
      const linea = await this.lineaDeProducto(producto);
      if (!linea) {
          return false;
      }
      linea.cantidadOferta = (+linea.cantidadOferta || 0) + unidades;
      return true;
  }

  /** NestoApp#229: sube las unidades cobradas sin tocar las de oferta. */
  public ponerCantidad(producto: string, cantidad: number): boolean {
      const linea = (this.datosIniciales() || []).find(d => d.producto?.trim() === producto?.trim());
      if (!linea) {
          return false;
      }
      linea.cantidad = cantidad;
      return true;
  }

  public async sustituirProducto(original: string, sustituto: string): Promise<boolean> {
      const mismo = (a: any, b: any) => (a ?? '').toString().trim() === (b ?? '').toString().trim();
      const lineaOriginal = this.datosIniciales().find(d => mismo(d.producto, original));
      if (!lineaOriginal) {
          return false;
      }
      const lineaSustituto = await this.lineaDeProducto(sustituto);
      if (!lineaSustituto) {
          return false;
      }
      lineaSustituto.cantidad = (+lineaSustituto.cantidad || 0) + (+lineaOriginal.cantidad || 0);
      lineaSustituto.cantidadOferta = (+lineaSustituto.cantidadOferta || 0) + (+lineaOriginal.cantidadOferta || 0);
      lineaOriginal.cantidad = 0;
      lineaOriginal.cantidadOferta = 0;
      return true;
  }

  public ponerStocks(ordenar: boolean): void {
      this.servicio.ponerStocks(this.datosFiltrados, this.almacen, ordenar, this.usuario.almacenesPlantillaVenta.split(',')).subscribe(
          async data => {
              this.datosFiltrados = data;
          },
          error => this.errorMessage = <any>error
      )
  }

  public soloConStock() {
    this.datosFiltrados = this.datosFiltrados.filter(d => {
      if (d.stocks && d.stocks.length > 0) {
        return d.stocks.some(s => s.cantidadDisponible > 0);
      }
      return d.cantidadDisponible > 0;
    });
  }

  public ordenarPorNombre() {
    this.datosFiltrados = [...this.datosFiltrados].sort((a, b) =>
      (a.texto || '').localeCompare(b.texto || '', 'es')
    );
  }

  operador: 'OR' | 'AND' = 'OR';
  mostrarOpciones = false;

  seleccionarOperador(op: 'OR' | 'AND') {
    this.operador = op;
    this.mostrarOpciones = false;
    this.firebaseAnalytics.logEvent("plantilla_seleccionar_operador", {operador: op, cliente: this.cliente});
  }


  get totalPedido(): number {
      // Hay que calcularlo bien
      return this._baseImponiblePedido * 1.21;
  }

  private _baseImponiblePedido: number = 0;
  get baseImponiblePedido(): number {
      return this._baseImponiblePedido;
  }
  set baseImponiblePedido(value: number) {
      this._baseImponiblePedido = value;
  }

  private _baseImponibleParaPortes: number = 0;
  get baseImponibleParaPortes(): number {
      return this._baseImponibleParaPortes;
  }
  set baseImponibleParaPortes(value: number) {
      this._baseImponibleParaPortes = value;
  }

  /**
   * NestoApp#309 / NestoAPI#912: añade a la plantilla la línea del regalo de bienvenida (1 unidad al 100 %), con su
   * motivo. Si el producto ya está en la plantilla sin unidades, se usa esa línea; si ya lleva unidades (un borrador
   * que lo traía), no se toca. Devuelve true si la ha puesto.
   */
  public anadirRegaloBienvenida(regalo: RegaloPrimerPedido): boolean {
    if (!hayRegaloPrimerPedido(regalo)) {
      return false;
    }
    const numero = regalo.Producto.toString().trim();
    const linea = this.datosIniciales().find(d => (d.producto ?? '').toString().trim() === numero);
    if (linea) {
      if ((+linea.cantidad || 0) + (+linea.cantidadOferta || 0) > 0) {
        return false;
      }
      Object.assign(linea, camposRegaloPrimerPedido(regalo));
      return true;
    }
    this.agregarDato(lineaRegaloPrimerPedido(regalo));
    return true;
  }

  /** NestoApp#309: al cargar otro cliente, la línea del regalo del anterior se va (aunque el nuevo no tenga compras). */
  private quitarRegaloBienvenida(): void {
    const datos = this.datosIniciales();
    for (let i = datos.length - 1; i >= 0; i--) {
      if (datos[i]?.esRegaloBienvenida) {
        datos.splice(i, 1);
      }
    }
    if (this.datosFiltrados && this.datosFiltrados !== datos && this.datosFiltrados.some(d => d?.esRegaloBienvenida)) {
      this.datosFiltrados = this.datosFiltrados.filter(d => !d?.esRegaloBienvenida);
    }
  }

  /**
   * Añade un producto externo que no está en la plantilla del cliente
   * Se usa para restaurar borradores con productos que ya no están en el histórico (Issue #77)
   */
  public agregarProductoExterno(lineaBorrador: LineaPlantillaVenta): void {
    const productoNuevo = {
      producto: lineaBorrador.producto,
      texto: lineaBorrador.texto,
      cantidad: lineaBorrador.cantidad,
      cantidadOferta: lineaBorrador.cantidadOferta || 0,
      precio: lineaBorrador.precio,
      descuento: lineaBorrador.descuento,
      aplicarDescuento: lineaBorrador.aplicarDescuento,
      iva: lineaBorrador.iva,
      grupo: lineaBorrador.grupo,
      familia: lineaBorrador.familia,
      subGrupo: lineaBorrador.subGrupo,
      urlImagen: lineaBorrador.urlImagen,
      tamanno: lineaBorrador.tamanno,
      unidadMedida: lineaBorrador.unidadMedida,
      aplicarDescuentoFicha: lineaBorrador.aplicarDescuentoFicha ?? lineaBorrador.aplicarDescuento,
      esSobrePedido: true,  // Productos externos siempre como "sobre pedido"
      esProductoExterno: true,  // Flag para identificar
      stockActualizado: false,
      estado: 1,  // Estado diferente de 0 para marcar como sobre pedido
      // Issue #127: restaurar personalización de oferta desde el borrador.
      personalizarOferta: lineaBorrador.personalizarOferta || false,
      precioOferta: lineaBorrador.precioOferta || 0,
      descuentoOferta: lineaBorrador.descuentoOferta || 0
    };

    this.agregarDato(productoNuevo);
  }
}
