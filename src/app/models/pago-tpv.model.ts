export interface SolicitudPagoTPV {
    Empresa?: string;
    Cliente: string;
    Contacto?: string;
    Importe: number;
    Descripcion: string;
    Correo: string;
    Movil?: string;
    Efectos?: EfectoAPagar[];
    /**
     * NestoAPI#849: el pedido que paga el enlace. La API lo guarda en el enlace (si existe y es del
     * cliente) en vez de adivinarlo del concepto; si no puede, crea el enlace igual y devuelve el
     * aviso `PedidoNoGuardado`. Una API anterior lo ignora.
     */
    PedidoRelacionado?: number;
}

export interface EfectoAPagar {
    ExtractoClienteId: number;
    Importe: number;
    Documento?: string;
    Efecto?: string;
    Contacto?: string;
    Vendedor?: string;
    FormaVenta?: string;
    Delegacion?: string;
    TipoApunte?: string;
}

export interface RespuestaIniciarPago {
    IdPago: number;
    UrlRedsys: string;
    Ds_SignatureVersion: string;
    Ds_MerchantParameters: string;
    Ds_Signature: string;
    TokenAcceso: string;
    UrlPaginaPago: string;
    /**
     * NestoAPI#679: avisos al generar el enlace (p. ej. el pedido va contra reembolso). Nunca
     * bloquean: el enlace ya está creado. Una API vieja no los manda.
     */
    Avisos?: AvisoEnlacePago[];
}

export interface AvisoEnlacePago {
    /** EnvioEnCaminoConReembolso | PedidoContraReembolso */
    Codigo: string;
    Texto: string;
}

/** Los textos de los avisos, uno por párrafo; vacío si no hay ninguno. */
export function textoAvisosEnlacePago(respuesta: RespuestaIniciarPago | null | undefined): string {
    return (respuesta?.Avisos || []).map(a => (a?.Texto || '').trim()).filter(t => !!t).join('\n\n');
}

/**
 * NestoAPI#849: el número de pedido que se manda en `PedidoRelacionado`. Sin número válido no se
 * manda nada (undefined no viaja en el JSON) y la API sigue sacándolo del concepto.
 */
export function pedidoRelacionadoDelEnlace(numeroPedido: number | string | null | undefined): number | undefined {
    const numero = Number(numeroPedido);
    return Number.isInteger(numero) && numero > 0 ? numero : undefined;
}
