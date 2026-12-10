/**
 * Sugerencia 1538 (Nesto 01/12/26): cuando el selector de clientes no encuentra a nadie, se ofrece el alta con lo
 * escrito en su campo. Nueve cifras (con espacios, guiones o +34) → teléfono; con @ → correo; si no, nombre. Un
 * número que no es un teléfono no se usa.
 */
export interface DatosAltaDesdeBusqueda {
  telefono?: string;
  correo?: string;
  nombre?: string;
}

export function datosAltaDesdeBusqueda(texto: string | null | undefined): DatosAltaDesdeBusqueda {
  const escrito = (texto ?? '').toString().trim();
  if (!escrito) {
    return {};
  }
  if (escrito.includes('@')) {
    return { correo: escrito };
  }
  if (/^[\d\s\-+().]+$/.test(escrito)) {
    const cifras = escrito.replace(/\D/g, '').replace(/^(0034|34)(?=\d{9}$)/, '');
    return /^\d{9}$/.test(cifras) ? { telefono: cifras } : {};
  }
  return { nombre: escrito };
}

/** «No se ha encontrado ningún cliente con «631932693».» */
export function textoSinClientes(filtro: string | null | undefined): string {
  return `No se ha encontrado ningún cliente con «${(filtro ?? '').toString().trim()}».`;
}
