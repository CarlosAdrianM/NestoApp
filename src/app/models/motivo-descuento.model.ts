/**
 * NestoApp#307: de dónde sale el descuento que la API pone sola en una línea («Descuento por Outlet», «Descuento de la
 * campaña Black Friday»). Llega en `GET api/PlantillaVentas/CargarPrecio` y en `GET api/Productos` como `MotivoDescuento`
 * (texto listo para enseñar) y `OrigenDescuento` («Outlet», «Campana» o null), en PascalCase aunque el resto del DTO
 * vaya en minúscula. null con el descuento normal, sin descuento o con una API anterior. Solo informa: no cambia nada.
 */
export interface MotivoDescuento {
  texto: string;
  origen: string | null;
  esOutlet: boolean;
}

export const ORIGEN_DESCUENTO_OUTLET = 'Outlet';
export const ORIGEN_DESCUENTO_CAMPANA = 'Campana';

export function leerMotivoDescuento(respuesta: any): MotivoDescuento | null {
  const texto = ((respuesta?.MotivoDescuento ?? respuesta?.motivoDescuento) || '').toString().trim();
  if (!texto) {
    return null;
  }
  const origen = ((respuesta?.OrigenDescuento ?? respuesta?.origenDescuento) || '').toString().trim() || null;
  return { texto, origen, esOutlet: origen === ORIGEN_DESCUENTO_OUTLET };
}
