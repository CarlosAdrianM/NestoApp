/**
 * NestoApp#296 / NestoAPI#873: lo que contesta `GET api/PedidosVenta/{empresa}/{numero}/Version` (sin leer el pedido)
 * y lo que llevan los `details` del 409 PEDIDO_CAMBIADO. Con ello la pantalla avisa ANTES de guardar de que el pedido
 * ya no es el que se abrió. PascalCase, como lo serializa la API.
 */
export interface VersionPedido {
  Version: string | null;
  /** El último cambio CON NOMBRE (sacar el picking no lo cambia). */
  Usuario?: string | null;
  Fecha?: string | null;
  /** Los pickings (≠ 0) de las líneas, ordenados y sin repetir. */
  Pickings?: number[] | null;
  /** Huella de lo que el vendedor puede cambiar: si es la misma, no han modificado el contenido (solo el picking). */
  HuellaContenido?: string | null;
  /** Solo en el aviso en tiempo real: «PickingSacado» / «PickingQuitado». */
  Motivo?: string | null;
}

/** Lo que tiene la pantalla desde que cargó el pedido. */
export interface PedidoEnPantalla {
  Version: string | null | undefined;
  HuellaContenido: string | null | undefined;
  Pickings: number[];
  /** `PedidoVentaDTO.UltimaModificacion` (hora del servidor): solo se nombra a alguien si su cambio es posterior. */
  UltimaModificacion?: string | null;
  /** El usuario de la app, para decir «Usted mismo». */
  usuario?: string | null;
}

export const MOTIVO_PICKING_SACADO = 'PickingSacado';
export const MOTIVO_PICKING_QUITADO = 'PickingQuitado';
export const TEXTO_RECARGUELO = 'Recárguelo antes de guardar.';
const SEGUNDOS_MARGEN_AUTORIA = 1;

/** Los pickings (≠ 0) de las líneas del pedido, ordenados y sin repetir, como los da la API. */
export function pickingsDelPedido(lineas: any[] | null | undefined): number[] {
  const pickings = (lineas || []).map(l => Number(l?.picking) || 0).filter(p => p !== 0);
  return Array.from(new Set(pickings)).sort((a, b) => a - b);
}

function sinDominio(usuario: string | null | undefined): string {
  const nombre = (usuario || '').toString().trim();
  return nombre.includes('\\') ? nombre.substring(nombre.lastIndexOf('\\') + 1) : nombre;
}

function hora(fecha: string | null | undefined): string {
  const encontrada = /T(\d{2}:\d{2})/.exec((fecha || '').toString());
  return encontrada ? encontrada[1] : '';
}

function esPosterior(fecha: string | null | undefined, referencia: string | null | undefined): boolean {
  if (!referencia) {
    return true; // API anterior: sin referencia, como antes
  }
  const cuando = new Date(fecha).getTime();
  const desde = new Date(referencia).getTime();
  if (isNaN(cuando) || isNaN(desde)) {
    return true;
  }
  return cuando > desde + SEGUNDOS_MARGEN_AUTORIA * 1000;
}

/** true si la versión que da la API ya no es la que tiene la pantalla. Sin alguna de las dos (API anterior), false. */
export function haCambiadoLaVersion(actual: VersionPedido | null | undefined, enPantalla: PedidoEnPantalla): boolean {
  return !!actual?.Version && !!enPantalla?.Version && actual.Version !== enPantalla.Version;
}

/** true si lo que ha cambiado NO es el contenido (misma huella): ha sido el picking. */
export function soloHaCambiadoElPicking(actual: VersionPedido | null | undefined, enPantalla: PedidoEnPantalla): boolean {
  return !!actual?.HuellaContenido && !!enPantalla?.HuellaContenido && actual.HuellaContenido === enPantalla.HuellaContenido;
}

/**
 * El aviso que se enseña (como Nesto): null si la versión es la misma. Con la misma huella de contenido no es una
 * modificación: «Almacén ha sacado el picking N de este pedido.». Solo se nombra a alguien si su cambio es posterior
 * a lo que cargó la pantalla; al propio usuario, «Usted mismo».
 */
export function textoPedidoCambiado(actual: VersionPedido | null | undefined, enPantalla: PedidoEnPantalla): string | null {
  if (!haCambiadoLaVersion(actual, enPantalla)) {
    return null;
  }
  if (soloHaCambiadoElPicking(actual, enPantalla)) {
    const ahora = (actual.Pickings || []).map(Number);
    const antes = enPantalla.Pickings || [];
    const nuevos = ahora.filter(p => !antes.includes(p));
    const quitados = antes.filter(p => !ahora.includes(p));
    // Sin Motivo (lo vemos por GET Version) no se sabe quién: Usuario es el último cambio con nombre, no quien sacó el picking.
    const quien = actual.Motivo ? (sinDominio(actual.Usuario) || 'Almacén') : 'Almacén';
    if (actual.Motivo === MOTIVO_PICKING_QUITADO || (!actual.Motivo && nuevos.length === 0 && quitados.length > 0)) {
      const cual = quitados.length > 0 ? `el picking ${quitados.join(', ')}` : 'el picking';
      return `${quien} ha quitado ${cual} de este pedido. ${TEXTO_RECARGUELO}`;
    }
    if (actual.Motivo === MOTIVO_PICKING_SACADO || nuevos.length > 0) {
      const cual = nuevos.length > 0 ? `el picking ${nuevos.join(', ')}` : 'el picking';
      return `${quien} ha sacado ${cual} de este pedido. ${TEXTO_RECARGUELO}`;
    }
    return `Este pedido ha cambiado desde que usted lo abrió, aunque no su contenido. ${TEXTO_RECARGUELO}`;
  }
  const autor = sinDominio(actual.Usuario);
  if (autor && actual.Fecha && esPosterior(actual.Fecha, enPantalla.UltimaModificacion)) {
    const aLas = hora(actual.Fecha) ? ` a las ${hora(actual.Fecha)}` : '';
    if (autor.toLowerCase() === sinDominio(enPantalla.usuario).toLowerCase()) {
      return `Usted mismo ha modificado este pedido${aLas} desde otra ventana o con otra acción. ${TEXTO_RECARGUELO}`;
    }
    return `${autor} ha modificado este pedido${aLas}. ${TEXTO_RECARGUELO}`;
  }
  return `Este pedido ha cambiado desde que usted lo abrió. ${TEXTO_RECARGUELO}`;
}

/**
 * Nesto 6bd62ed3 (Carlos 04/12/26, «yo no he modificado nada»): a quién se puede NOMBRAR como autor del cambio. `Usuario` y
 * `Fecha` son el último cambio CON NOMBRE, que puede estar ya en lo que cargó la pantalla: solo vale si es posterior a
 * `UltimaModificacion`, si lo que ha cambiado es el contenido (no el picking) y si no es el propio usuario. Si no, null
 * (las preguntas dirán «Otra persona» y la banda no lleva nombre).
 */
export function autorDelCambio(actual: VersionPedido | null | undefined, enPantalla: PedidoEnPantalla): string | null {
  if (!haCambiadoLaVersion(actual, enPantalla) || soloHaCambiadoElPicking(actual, enPantalla)) {
    return null;
  }
  const autor = sinDominio(actual.Usuario);
  if (!autor || !actual.Fecha || !esPosterior(actual.Fecha, enPantalla.UltimaModificacion)) {
    return null;
  }
  return autor.toLowerCase() === sinDominio(enPantalla.usuario).toLowerCase() ? null : autor;
}

/** El nombre que viene en el 409 solo se usa si no es el del propio usuario (la API ya lo deja en null si no es posterior). */
export function otroQueLoCambio(usuarioDelError: string | null | undefined, usuarioDeLaApp: string | null | undefined): string | null {
  const autor = sinDominio(usuarioDelError);
  return autor && autor.toLowerCase() !== sinDominio(usuarioDeLaApp).toLowerCase() ? autor : null;
}

/**
 * Tras una acción PROPIA que no recarga el pedido (pago a plazos, etiqueta de recogida…): ¿se puede dar por buena la versión
 * nueva sin avisar? Solo si lo que el vendedor puede cambiar sigue igual (misma huella) y los pickings son los mismos; si no,
 * el aviso de siempre. Así no sale «ha cambiado desde que usted lo abrió» por algo que acaba de hacer él.
 */
export function sePuedeAdoptarLaVersion(actual: VersionPedido | null | undefined, enPantalla: PedidoEnPantalla): boolean {
  if (!haCambiadoLaVersion(actual, enPantalla) || !soloHaCambiadoElPicking(actual, enPantalla)) {
    return false;
  }
  const ahora = (actual.Pickings || []).map(Number).sort((a, b) => a - b);
  const antes = [...(enPantalla.Pickings || [])].map(Number).sort((a, b) => a - b);
  return ahora.length === antes.length && ahora.every((p, i) => p === antes[i]);
}

/** La más reciente de las dos fechas (ISO); para poner al día `UltimaModificacion` al adoptar una versión. */
export function fechaMasReciente(a: string | null | undefined, b: string | null | undefined): string | null {
  const ta = new Date(a).getTime(), tb = new Date(b).getTime();
  if (isNaN(ta)) {
    return isNaN(tb) ? null : b;
  }
  return isNaN(tb) || ta >= tb ? a : b;
}

/** Los `details` del 409 PEDIDO_CAMBIADO como VersionPedido (traen Version, Usuario, Fecha, Pickings y HuellaContenido). */
export function versionDelError(error: any): VersionPedido | null {
  const d = error?.apiError?.error?.details;
  if (!d) {
    return null;
  }
  return {
    Version: d.Version ?? d.version ?? null,
    Usuario: d.Usuario ?? d.usuario ?? null,
    Fecha: d.Fecha ?? d.fecha ?? null,
    Pickings: d.Pickings ?? d.pickings ?? null,
    HuellaContenido: d.HuellaContenido ?? d.huellaContenido ?? null
  };
}
