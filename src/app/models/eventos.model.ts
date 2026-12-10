/**
 * NestoApp#217 (gemela de NestoAPI#611, corte 1): inscribir clientes en eventos (cursos) desde el
 * campo y mandarles el enlace de pago. Sin pedido: la inscripción queda Reservada hasta que se paga
 * y caduca a los 7 días (o el día del evento). PascalCase, como lo serializa NestoAPI.
 */
export interface Evento {
  Id: number;
  Empresa: string;
  Titulo: string;
  Fecha: string;
  ImporteSenal: number;
  Activo: boolean;
  /** REI / ALC: la tienda donde es el evento. */
  Almacen?: string | null;
  ProductoCurso?: string | null;
  /** null = sin límite. */
  Plazas?: number | null;
  PlazasOcupadas?: number;
  Lugar?: string | null;
  /** El texto largo (no «Descripcion»: el EventoModel de Nesto ya usa ese nombre). */
  DescripcionLarga?: string | null;
  // NestoApp#247 (NestoAPI#690/#692): lo que enseña la ficha del evento que abre la push de anuncio.
  /** «HH:mm» o null. */
  HoraInicio?: string | null;
  HoraFin?: string | null;
  Ponente?: string | null;
  /** «Presencial» u «Online». */
  Formato?: string | null;
  /** La señal NO reembolsable (sin cupón). */
  ImporteSenalNoReembolsable?: number;
  Gratuito?: boolean;
  /** «Reembolsable», «NoReembolsable» o «Gratuita». */
  Modalidades?: string[];
  ImagenUrl?: string | null;
}

/**
 * NestoApp#244 / NestoAPI#691 (Nesto#543): un evento futuro de un curso que se puede vender desde la
 * plantilla (GET api/Eventos/PorProducto), con las modalidades y su importe.
 */
export interface ModalidadEventoCurso {
  /** «Reembolsable» o «NoReembolsable». */
  Modalidad: string;
  /** «Con cupón de productos» o «Sin cupón». */
  Nombre: string;
  Importe: number;
}

export interface EventoCurso {
  Id: number;
  Titulo: string;
  Fecha: string;
  HoraInicio: string | null;
  /** REI o ALC. */
  Almacen: string | null;
  /** «Presencial» u «Online». */
  Formato: string | null;
  /** 999 = sin límite. */
  PlazasLibres: number;
  Modalidades: ModalidadEventoCurso[];
}

export const PLAZAS_SIN_LIMITE = 999;
/** Lo que dice el aviso al grabar un pedido con cursos (NestoAPI#691: van en un pedido aparte, prepago). */
export const AVISO_CURSO_PREPAGO = 'El curso va en un pedido aparte con prepago: se cobra por adelantado y el cliente recibe el enlace de pago de la inscripción. Los cursos se facturan aparte y no cuentan para portes, Ganavisiones ni ofertas.';

/** NestoApp#290: lo que dice el resumen cuando el pedido mezcla productos y formación sin evento. */
export const AVISO_FORMACION_APARTE = 'La formación va en un pedido aparte: se factura aparte y no cuenta para portes, Ganavisiones ni cupones.';

/** Los nombres que enseñan TNV y Nesto para cada modalidad. */
export function nombreModalidadEvento(modalidad: string | null | undefined): string {
  switch ((modalidad || '').trim()) {
    case 'Reembolsable': return 'Con cupón de productos';
    case 'NoReembolsable': return 'Sin cupón';
    case 'Gratuita': return 'Plaza sin coste';
    default: return (modalidad || '').trim();
  }
}

/** «Con cupón de productos: 100 €». */
export function textoModalidadCurso(modalidad: ModalidadEventoCurso): string {
  return `${modalidad.Nombre || nombreModalidadEvento(modalidad.Modalidad)}: ${formatearImporte(modalidad.Importe)}`;
}

function formatearImporte(importe: number): string {
  const valor = +importe || 0;
  const texto = Number.isInteger(valor) ? String(valor) : valor.toFixed(2).replace('.', ',');
  return `${texto} €`;
}

/** «Online» o «Presencial en REI» (o solo «Presencial» sin tienda). */
export function textoFormatoEvento(formato: string | null | undefined, almacen: string | null | undefined): string {
  const online = (formato || '').trim().toLowerCase() === 'online';
  const tienda = (almacen || '').trim();
  if (online) {
    return 'Online';
  }
  return tienda ? `Presencial en ${tienda}` : 'Presencial';
}

/** «Quedan 5 plazas», «Queda 1 plaza», «Sin límite de plazas» o «Sin plazas». */
export function textoPlazasLibres(plazasLibres: number | null | undefined): string {
  if (plazasLibres === null || plazasLibres === undefined || plazasLibres >= PLAZAS_SIN_LIMITE) {
    return 'Sin límite de plazas';
  }
  if (plazasLibres <= 0) {
    return 'Sin plazas';
  }
  return plazasLibres === 1 ? 'Queda 1 plaza' : `Quedan ${plazasLibres} plazas`;
}

/** NestoApp#247: las modalidades de un evento con su importe, a partir del EventoDTO (strings + señales). */
export function modalidadesConImporte(evento: Evento): ModalidadEventoCurso[] {
  const modalidades = (evento?.Modalidades || []).map(m => (m || '').trim()).filter(m => !!m);
  return modalidades.map(m => ({
    Modalidad: m,
    Nombre: nombreModalidadEvento(m),
    Importe: m === 'Reembolsable' ? +(evento.ImporteSenal || 0) : m === 'NoReembolsable' ? +(evento.ImporteSenalNoReembolsable || 0) : 0
  }));
}

/**
 * NestoApp#244 (decisión de Carlos, 22/10/26): los cursos van en un pedido aparte y su importe NO cuenta
 * para nada del pedido de productos (portes, Ganavisiones, regalos, ofertas, cupones). Una línea es un
 * curso si viene marcada EsCurso (búsqueda), lleva evento o es del grupo CUR.
 */
export const GRUPO_CURSOS = 'CUR';

/**
 * NestoApp#290 (incidencia 1398, NestoAPI «Formación sin evento»): formación del grupo CUR que no es de ningún evento
 * (90324, las MF…). La búsqueda la trae con EsFormacion = true y EsCurso = false: se mete como una línea normal (sin
 * evento ni modalidad) y al guardar la API la separa sola en un pedido aparte de la serie CV.
 */
export function esLineaFormacion(linea: any): boolean {
  return !!linea && (linea.EsFormacion === true || linea.esFormacion === true);
}

export function esLineaCurso(linea: any): boolean {
  if (!linea || esLineaFormacion(linea)) {
    return false;
  }
  return linea.EsCurso === true || linea.esCurso === true || !!linea.eventoId
    || (linea.grupo || '').toString().trim().toUpperCase() === GRUPO_CURSOS;
}

/** Cursos y formación: van en un pedido aparte y no cuentan para portes, Ganavisiones, regalos, ofertas ni cupones. */
export function vaEnPedidoAparte(linea: any): boolean {
  return esLineaCurso(linea) || esLineaFormacion(linea);
}

/**
 * NestoApp#257 (gemela de NestoAPI#753, sugerencia 899): al guardar un pedido con cursos se pregunta si se le manda
 * al cliente el correo de sus cursos. El texto depende de la forma de pago del pedido: con TRN la API manda los datos
 * de la transferencia; con EFC, que lo pague en la tienda; con el resto, el enlace para pagar con tarjeta.
 * Mismos textos que Nesto.
 */
export function textoPreguntaCorreoCursos(formaPago: string | null | undefined): string {
  const forma = (formaPago || '').toString().trim().toUpperCase();
  if (forma === 'TRN') {
    return '¿Le mandamos al cliente un correo con sus cursos y los datos para pagarlos por transferencia (cuenta, concepto e importe)?';
  }
  if (forma === 'EFC') {
    return '¿Le mandamos al cliente un correo con sus cursos diciéndole que los paga en la tienda?';
  }
  return '¿Le mandamos al cliente un correo con sus cursos y el enlace para pagarlos con tarjeta?';
}

export function sinLineasCurso<T>(lineas: T[] | null | undefined): T[] {
  return (lineas || []).filter(l => !vaEnPedidoAparte(l));
}

export const MOTIVO_PEDIDO_FORMACION = 'Formación';

/**
 * «Se han creado dos pedidos: N (productos) y M (curso). Los cursos se facturan aparte.» Con formación sin evento
 * (NestoApp#290, Motivo «Formación»): «… y M (formación). La formación se factura aparte.»
 */
export function textoPedidosCreados(numeroPrincipal: number | string, pedidosAdicionales: { Numero: number; Motivo?: string }[] | null | undefined): string | null {
  const adicionales = (pedidosAdicionales || []).filter(p => p && p.Numero);
  if (adicionales.length === 0) {
    return null;
  }
  const esFormacion = (p: { Motivo?: string }) => (p.Motivo || '').trim().toLowerCase() === MOTIVO_PEDIDO_FORMACION.toLowerCase();
  const cursos = adicionales.filter(p => !esFormacion(p)).map(p => p.Numero);
  const formacion = adicionales.filter(esFormacion).map(p => p.Numero);
  if (formacion.length === 0) {
    return `Se han creado dos pedidos: ${numeroPrincipal} (productos) y ${cursos.join(', ')} (curso). Los cursos se facturan aparte.`;
  }
  if (cursos.length === 0) {
    return `Se han creado dos pedidos: ${numeroPrincipal} (productos) y ${formacion.join(', ')} (formación). La formación se factura aparte.`;
  }
  return `Se han creado varios pedidos: ${numeroPrincipal} (productos), ${cursos.join(', ')} (curso) y ${formacion.join(', ')} (formación). `
    + 'Los cursos y la formación se facturan aparte.';
}

export type FormaPagoInscripcion = 'Tarjeta' | 'Transferencia' | 'Efectivo';

export interface InscribirEvento {
  Empresa: string;
  Cliente: string;
  Contacto?: string;
  /** Obligatorio. */
  Origen: 'NestoApp';
  FormaPago?: FormaPagoInscripcion;
  /** Solo con Tarjeta (o sin forma de pago). Por defecto, sí. */
  GenerarEnlacePago?: boolean;
  Correo?: string;
  /** NestoAPI#690: Reembolsable, NoReembolsable o Gratuita. Sin ella, la API elige (Gratuita en un evento gratuito). */
  Modalidad?: string;
  /** NestoAPI#811: cuántas personas vienen (ocupa esas plazas). Sin él, 1. */
  Asistentes?: number;
}

export interface InscripcionEvento {
  Id: number;
  EventoId: number;
  Evento: string;
  FechaEvento: string;
  Almacen: string | null;
  Empresa: string;
  Cliente: string;
  Contacto: string;
  Nombre: string;
  Estado: string;
  /** «Reservada», «Pagada», «Asistió»… (con tildes, para pintar). */
  EstadoTexto: string;
  /** Hasta ese día (incluido) se puede pagar. */
  FechaLimitePago: string | null;
  FormaPago: string | null;
  ImportePagado: number | null;
  /** La página del enlace de pago, solo mientras se puede pagar. */
  UrlPago: string | null;
  /** NestoAPI#690: Reembolsable, NoReembolsable o Gratuita. */
  Modalidad?: string | null;
  ImporteSenal?: number;
  /** NestoAPI#811: cuántas personas vienen con la inscripción. */
  Asistentes?: number;
  /** Sugerencia 776: avisos (no errores) al inscribir, p. ej. que a la ficha le falta el teléfono. */
  Avisos?: string[] | null;
  /** Nesto#619: los vendedores del cliente. Solo en la lista de inscritos del evento. */
  Vendedores?: string[] | null;
  /** Nesto#619: es de los clientes de quien pide la lista (o de su equipo). Solo en la lista de inscritos; null si no se sabe. */
  EsDeMisClientes?: boolean | null;
  /** «Pendiente», «Confirmada», «No podrá ir», «Asistió», «No asistió». */
  EstadoAsistenciaTexto?: string | null;
}

/** NestoApp#268: los próximos (activos y de hoy en adelante), también los llenos, por fecha. */
export function eventosProximos(eventos: Evento[], hoy: Date = new Date()): Evento[] {
  const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  return (eventos || [])
    .filter(e => e && e.Activo !== false && dia(e.Fecha) >= hoyIso)
    .sort((a, b) => dia(a.Fecha).localeCompare(dia(b.Fecha)));
}

/**
 * Sugerencia 1617 (Nesto 09/12/26): los eventos ya celebrados (su fecha es anterior a hoy; el de hoy sigue «en curso»
 * todo el día), del más reciente al más antiguo. «Activo» no cuenta: un desactivado sale por su fecha.
 */
export function eventosPasados(eventos: Evento[], hoy: Date = new Date()): Evento[] {
  const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  return (eventos || [])
    .filter(e => e && !!dia(e.Fecha) && dia(e.Fecha) < hoyIso)
    .sort((a, b) => dia(b.Fecha).localeCompare(dia(a.Fecha)));
}

/** NestoApp#268: «7 apuntados de 10 plazas (quedan 3)», «Completo: 10 de 10 plazas» o «7 apuntados · sin límite de plazas». */
export function textoAforo(evento: Evento): string {
  const apuntados = +(evento?.PlazasOcupadas || 0);
  const libres = plazasLibres(evento);
  if (libres === null) {
    return `${apuntados} ${apuntados === 1 ? 'apuntado' : 'apuntados'} · sin límite de plazas`;
  }
  if (libres === 0) {
    return `Completo: ${apuntados} de ${evento.Plazas} plazas`;
  }
  return `${apuntados} ${apuntados === 1 ? 'apuntado' : 'apuntados'} de ${evento.Plazas} plazas (${libres === 1 ? 'queda 1' : `quedan ${libres}`})`;
}

/**
 * NestoApp#278: ¿ocupa plaza? Como `EstadoInscripcionEvento.OcupaPlaza` de la API: no las caducadas ni las anuladas, ni las
 * que han contestado «No podrá ir» (salvo con la lista ya pasada: Asistió / No asistió manda).
 */
export function ocupaPlaza(inscripcion: InscripcionEvento | null | undefined): boolean {
  const estado = (inscripcion?.Estado || '').trim();
  if (estado === 'Caducada' || estado === 'Anulada') {
    return false;
  }
  if (estado === 'Asistio' || estado === 'NoAsistio') {
    return true;
  }
  return (inscripcion?.EstadoAsistenciaTexto || '').trim() !== 'No podrá ir';
}

/** NestoApp#268: la lista de inscritos con «Solo mis clientes». Si la API no dice de quién es nadie, se enseñan todos. #278: las que no ocupan plaza, al final. */
export function inscripcionesVisibles(inscripciones: InscripcionEvento[] | null | undefined, soloMisClientes: boolean): InscripcionEvento[] {
  const lista = (inscripciones || []).filter(i => !!i);
  const filtrada = !soloMisClientes || !lista.some(i => i.EsDeMisClientes !== null && i.EsDeMisClientes !== undefined)
    ? lista
    : lista.filter(i => i.EsDeMisClientes === true);
  return [...filtrada.filter(i => ocupaPlaza(i)), ...filtrada.filter(i => !ocupaPlaza(i))];
}

/**
 * NestoApp#278 (Novedades 1233): «2 personas apuntadas · 2 caducadas · 1 anulada · 1 no podrá ir». Las apuntadas suman los
 * asistentes de las que ocupan plaza (como `PlazasOcupadas` de la lista); las demás van aparte.
 */
export function textoApuntados(inscripciones: InscripcionEvento[] | null | undefined): string {
  const lista = (inscripciones || []).filter(i => !!i);
  const apuntadas = lista.filter(i => ocupaPlaza(i)).reduce((suma, i) => suma + (+(i.Asistentes || 1)), 0);
  const cuantas = (estado: string) => lista.filter(i => (i.Estado || '').trim() === estado).length;
  const caducadas = cuantas('Caducada');
  const anuladas = cuantas('Anulada');
  const noPodranIr = lista.filter(i => !ocupaPlaza(i)).length - caducadas - anuladas;
  const partes = [`${apuntadas} ${apuntadas === 1 ? 'persona apuntada' : 'personas apuntadas'}`];
  if (caducadas) partes.push(`${caducadas} ${caducadas === 1 ? 'caducada' : 'caducadas'}`);
  if (anuladas) partes.push(`${anuladas} ${anuladas === 1 ? 'anulada' : 'anuladas'}`);
  if (noPodranIr) partes.push(`${noPodranIr} ${noPodranIr === 1 ? 'no podrá ir' : 'no podrán ir'}`);
  return partes.join(' · ');
}

/** «+2» cuando vienen varias personas con la misma inscripción. */
export function textoAsistentesExtra(inscripcion: InscripcionEvento | null | undefined): string {
  const asistentes = +(inscripcion?.Asistentes || 1);
  return asistentes > 1 ? `+${asistentes - 1}` : '';
}

/** NestoApp#217: las modalidades que se pueden elegir al inscribir: las de pago con su importe y, si es gratuito, «Plaza sin coste». */
export function modalidadesInscripcion(evento: Evento | null | undefined): ModalidadEventoCurso[] {
  if (!evento) {
    return [];
  }
  const modalidades = modalidadesConImporte(evento).filter(m => m.Modalidad !== 'Gratuita');
  if (evento.Gratuito || (evento.Modalidades || []).some(m => (m || '').trim() === 'Gratuita')) {
    modalidades.push({ Modalidad: 'Gratuita', Nombre: nombreModalidadEvento('Gratuita'), Importe: 0 });
  }
  return modalidades;
}

function dia(fecha: string): string {
  return (fecha || '').substring(0, 10);
}

export function plazasLibres(evento: Evento): number | null {
  if (evento.Plazas === null || evento.Plazas === undefined) {
    return null;
  }
  return Math.max(0, evento.Plazas - (evento.PlazasOcupadas || 0));
}

/** Los que se pueden ofrecer: activos, de hoy en adelante y con plaza. Por fecha. */
export function eventosInscribibles(eventos: Evento[], hoy: Date = new Date()): Evento[] {
  const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  return (eventos || [])
    .filter(e => e && e.Activo !== false && dia(e.Fecha) >= hoyIso)
    .filter(e => plazasLibres(e) !== 0)
    .sort((a, b) => dia(a.Fecha).localeCompare(dia(b.Fecha)));
}

export function textoPlazas(evento: Evento): string {
  const libres = plazasLibres(evento);
  if (libres === null) {
    return '';
  }
  return libres === 1 ? 'Queda 1 plaza' : `Quedan ${libres} plazas`;
}

/** El enlace solo tiene sentido con tarjeta: con transferencia o efectivo no se genera. */
export function seGeneraEnlace(formaPago: FormaPagoInscripcion | null, generar: boolean): boolean {
  return generar && (!formaPago || formaPago === 'Tarjeta');
}

/**
 * NestoApp#301 (gemela de Nesto#649 / NestoAPI#887): lo que el cliente tiene que poner para pagar su inscripción por
 * transferencia. GET api/Eventos/Inscripciones/{id}/DatosTransferencia. `Texto` va listo para pegar (una línea por dato);
 * `Recordatorio` es para quien lo copia, no para el cliente.
 */
export interface DatosTransferenciaInscripcion {
  InscripcionId: number;
  EventoId?: number;
  Evento?: string | null;
  Empresa?: string | null;
  Cliente?: string | null;
  Contacto?: string | null;
  Iban?: string | null;
  Titular?: string | null;
  Concepto?: string | null;
  Importe?: number | null;
  Texto: string;
  Recordatorio?: string | null;
}

/**
 * NestoApp#301: solo tiene sentido en una reserva pendiente de pago (la API da 409 en las demás): Reservada y no gratuita.
 * Si la lista dice que el cliente no es de quien mira, tampoco se ofrece.
 */
export function sePuedenPedirDatosTransferencia(inscripcion: InscripcionEvento | null | undefined): boolean {
  if (!inscripcion || !(+inscripcion.Id > 0)) {
    return false;
  }
  if ((inscripcion.Estado || inscripcion.EstadoTexto || '').trim() !== 'Reservada') {
    return false;
  }
  if ((inscripcion.Modalidad || '').trim() === 'Gratuita') {
    return false;
  }
  return inscripcion.EsDeMisClientes !== false;
}
