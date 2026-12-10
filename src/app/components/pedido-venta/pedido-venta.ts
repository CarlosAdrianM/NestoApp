import { LineaVenta } from '../linea-venta/linea-venta';
import { ParametrosIva } from 'src/app/models/parametros-iva.model';
import { RetencionPedido } from 'src/app/models/retencion-pedido.model';

export class PedidoVenta {
    public empresa: string;
    public numero: number;
    public cliente: string;
    public contacto: string;
    public fecha: string; // Date
    public formaPago: string;
    public plazosPago: string;
    private _descuentoPP: number;
    public get DescuentoPP(): number {
        return this._descuentoPP;
    }
    public set DescuentoPP(value: number) {
        this._descuentoPP = value;
        for (const l of this.Lineas) {
            l.DescuentoPP = value;
        }
    }
    public primerVencimiento: string; // Date
    public iva: string;
    public vendedor: string;
    public comentarios: string;
    public comentarioPicking: string;
    // NestoApp#140 / NestoAPI#253: avisar por correo con el importe cuando el pedido coja picking.
    public avisarConImporteAlCogerPicking: boolean;
    public periodoFacturacion: string;
    public ruta: string;
    public serie: string;
    public ccc: string;
    public origen: string;
    public contactoCobro: string;
    public noComisiona: number;
    public vistoBuenoPlazosPago: boolean;
    public mantenerJunto: boolean;
    public servirJunto: boolean;
    /** NestoApp#174 / NestoAPI#482: modo de servicio (1..4). La API lo devuelve siempre al
     * leer; un pedido viejo sin él enseña el derivado de servirJunto. */
    public modoServicio: number;
    /** NestoApp#197 / NestoAPI#542: modo de facturación (1..3). La API lo devuelve siempre al leer;
     * al guardar se manda null si el vendedor no lo ha tocado (ver modos-facturacion.model). */
    public modoFacturacion: number | null;
    /** NestoApp#197: en una nota de entrega creada por la API, el pedido y el albarán de los que sale. */
    public pedidoOrigen?: number | null;
    public albaranOrigen?: number | null;
    /** NestoApp#254 / NestoAPI#698: la retención viva cuando modoServicio es 5; null si no está retenido. Solo lectura. */
    public retencion?: RetencionPedido | null;
    /**
     * NestoApp#242 / NestoAPI#688: «Servir lo pendiente en cuanto haya stock» (solo con facturación «Todo ahora»).
     * Al leer, siempre con valor cuando aplica; al guardar, null = no cambia.
     */
    public servirPendienteAlHaberStock?: boolean | null;
    /** NestoApp#250 / NestoAPI#704: de dónde sale el modo que se manda (solo se registra). */
    public OrigenModoServicio?: string;
    /** NestoApp#252 / NestoAPI#712: false pregunta por fechas a más de 60 días; true ya está confirmado. */
    public ConfirmarFechaEntregaLejana?: boolean;
    /**
     * NestoApp#205 / NestoAPI#571: se recoge en la tienda (ruta AM, ALC o REI). Al leer, siempre con valor; al guardar,
     * la API pone la ruta de recogida y quita portes y comisión (o los vuelve a poner). Una API anterior no lo manda.
     */
    public RecogeEnTienda?: boolean | null;
    /** NestoApp#285 / NestoAPI#873: versión (opaca) del pedido tal como se leyó. Se devuelve en el PUT: si otro lo ha
     * guardado entre medias, la API contesta 409 PEDIDO_CAMBIADO sin guardar nada. Una API anterior no la manda. */
    public Version?: string | null;
    /** NestoApp#296: hora del servidor del último cambio con nombre que ya trae este pedido. Se devuelve en el PUT. */
    public UltimaModificacion?: string | null;
    /** NestoApp#293 / NestoAPI#889: solo de entrada. «QuitarDescuento» o «MantenerDescuento»; sin elección no se manda. */
    public CampanaSoloEnStock?: string | null;
    /** NestoApp#287: solo de entrada. «PedidoNuevo» o «PedirAlmacen» al añadir productos a un pedido en preparación. */
    public AmpliacionEnPreparacion?: string | null;
    public EsPresupuesto: boolean;
    public notaEntrega: boolean;
    /** NestoApp#298 / NestoAPI#757: solo de lectura. En una nota, «Entrega» o «Recogida»; null si no es nota. El PUT lo ignora. */
    public tipoNotaEntrega?: string | null;
    public usuario: string;
    public suPedido: string;
    public noCobrarComisionReembolso: boolean;

    public Lineas: Array<LineaVenta>;

    // Parámetros de IVA cargados para este pedido
    public parametrosIva: ParametrosIva[] = [];
}
