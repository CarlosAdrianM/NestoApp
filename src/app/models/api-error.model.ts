/**
 * Modelo para errores estructurados de NestoAPI
 */
export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    timestamp: string;
    details?: ErrorDetails;
    stackTrace?: string;      // Solo en desarrollo
    innerException?: any;     // Solo en desarrollo
  };
}

export interface ErrorDetails {
  empresa?: string;
  pedido?: number;
  cliente?: string;
  usuario?: string;
  factura?: string;
  respuestaValidacion?: RespuestaValidacion;
  [key: string]: any;  // Datos adicionales específicos del contexto
}

export interface RespuestaValidacion {
  motivos?: string[];
  autorizado?: boolean;
  requiereConfirmacion?: boolean;
}

/**
 * Códigos de error conocidos de NestoAPI
 */
export enum ApiErrorCode {
  // Facturación
  FACTURACION_IVA_FALTANTE = 'FACTURACION_IVA_FALTANTE',
  FACTURACION_SIN_LINEAS = 'FACTURACION_SIN_LINEAS',
  FACTURACION_STORED_PROCEDURE_ERROR = 'FACTURACION_STORED_PROCEDURE_ERROR',
  FACTURACION_SERIE_INVALIDA = 'FACTURACION_SERIE_INVALIDA',

  // Pedidos
  PEDIDO_VALIDACION_FALLO = 'PEDIDO_VALIDACION_FALLO',
  PEDIDO_INVALIDO = 'PEDIDO_INVALIDO',
  PEDIDO_SIN_LINEAS = 'PEDIDO_SIN_LINEAS',
  PEDIDO_CLIENTE_NO_EXISTE = 'PEDIDO_CLIENTE_NO_EXISTE',
  PEDIDO_ESTADO_INVALIDO = 'PEDIDO_ESTADO_INVALIDO',
  PEDIDO_DESCUENTO_EXCEDIDO = 'PEDIDO_DESCUENTO_EXCEDIDO',
  PEDIDO_YA_PROCESADO = 'PEDIDO_YA_PROCESADO',
  MODO_SERVICIO_NO_PERMITIDO = 'MODO_SERVICIO_NO_PERMITIDO', // NestoAPI#518
  MODO_CON_PICKING = 'MODO_CON_PICKING', // NestoAPI#533
  FECHA_ENTREGA_LEJANA = 'FECHA_ENTREGA_LEJANA', // NestoAPI#712
  PEDIDO_CAMBIADO = 'PEDIDO_CAMBIADO', // NestoAPI#873 (NestoApp#285): otro lo ha guardado desde que se abrió
  PEDIDO_EN_PREPARACION = 'PEDIDO_EN_PREPARACION', // NestoApp#287: añadir productos a un pedido con picking vivo
  AMPLIACION_OPCION_NO_VALIDA = 'AMPLIACION_OPCION_NO_VALIDA', // NestoApp#287
  PEDIDO_NO_SE_PUEDE_BORRAR = 'PEDIDO_NO_SE_PUEDE_BORRAR', // NestoApp#305: mercancía o dinero en marcha
  PEDIDO_JUSTIFICA_INSCRIPCIONES_EVENTO = 'PEDIDO_JUSTIFICA_INSCRIPCIONES_EVENTO', // NestoAPI#732: pide confirmación al borrar
  PRODUCTOS_REPETIDOS = 'PRODUCTOS_REPETIDOS', // NestoApp#311: línea nueva de un producto que el pedido ya tenía

  // Clientes
  DIAS_CON_PICKING = 'DIAS_CON_PICKING', // NestoAPI#541

  // Traspasos
  TRASPASO_CLIENTE_ERROR = 'TRASPASO_CLIENTE_ERROR',
  TRASPASO_PRODUCTO_ERROR = 'TRASPASO_PRODUCTO_ERROR',
  TRASPASO_CUENTA_CONTABLE_ERROR = 'TRASPASO_CUENTA_CONTABLE_ERROR',

  // Genéricos
  BUSINESS_ERROR = 'BUSINESS_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR'
}

/**
 * Wrapper de error procesado por el interceptor
 */
export interface ProcessedApiError {
  isBusinessError: boolean;
  isServerError: boolean;
  /**
   * true cuando la request fue cancelada por el cliente (status 0, sin respuesta del servidor).
   * Típicamente ocurre por navegación, componente destruido o cambio de red en móvil.
   * No es un error funcional: NO debe mostrarse al usuario ni reportarse.
   */
  isCancelled: boolean;
  apiError?: ApiErrorResponse;
  originalError: any;
  statusCode: number;
}
