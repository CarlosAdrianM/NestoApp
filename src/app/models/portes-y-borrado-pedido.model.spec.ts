import { esLineaDePortes, leerBorradoConInscripciones } from './guardado-pedido.model';
import { todasLasPendientesSonDeTienda } from './opciones-modos.model';

describe('línea de portes (#304)', () => {
  it('es la cuenta contable 624… o, si ha perdido el código, la de texto «Portes»', () => {
    expect(esLineaDePortes({ tipoLinea: 2, Producto: '62400002', texto: 'Portes' })).toBeTrue();
    expect(esLineaDePortes({ tipoLinea: 2, Producto: ' 62400003 ', texto: 'Portes' })).toBeTrue();
    expect(esLineaDePortes({ tipoLinea: 2, Producto: '', texto: 'Portes' })).toBeTrue();
  });

  it('un producto, un texto u otra cuenta contable no lo son', () => {
    expect(esLineaDePortes({ tipoLinea: 1, Producto: '21492', texto: 'Portes de cera' })).toBeFalse();
    expect(esLineaDePortes({ tipoLinea: 2, Producto: '75900000', texto: 'Comisión reembolso' })).toBeFalse();
    expect(esLineaDePortes({ tipoLinea: 0, Producto: '', texto: 'Portes' })).toBeFalse();
    expect(esLineaDePortes(null)).toBeFalse();
  });
});

describe('borrar pedido con inscripciones (#305)', () => {
  it('el 409 PEDIDO_NO_SE_PUEDE_BORRAR no es el de las inscripciones', () => {
    expect(leerBorradoConInscripciones({ statusCode: 409, apiError: { error: { code: 'PEDIDO_NO_SE_PUEDE_BORRAR', message: 'Tiene 2 inscripciones y un prepago.' } } })).toBeNull();
  });

  it('solo el 409 PEDIDO_JUSTIFICA_INSCRIPCIONES_EVENTO (NestoAPI#732), con la pregunta de la API tal cual', () => {
    const pregunta = 'El pedido 932043 justifica una inscripción por compra de: MASTERCLASS. Si lo borra, se anulará la inscripción y se avisará a la tienda del evento. ¿Quiere seguir?';
    expect(leerBorradoConInscripciones({ statusCode: 409, apiError: { error: { code: 'PEDIDO_JUSTIFICA_INSCRIPCIONES_EVENTO', message: pregunta } } }))
      .toBe(pregunta);
    // Otro 409, aunque hable de inscripciones, u otro estado: no se pregunta (se enseña el mensaje como error).
    expect(leerBorradoConInscripciones({ statusCode: 409, apiError: { error: { code: 'X', message: 'El pedido tiene 1 inscripción a eventos.' } } })).toBeNull();
    expect(leerBorradoConInscripciones({ statusCode: 400, apiError: { error: { code: 'PEDIDO_JUSTIFICA_INSCRIPCIONES_EVENTO', message: pregunta } } })).toBeNull();
  });
});

describe('pedido solo de tienda (#295)', () => {
  const l = (almacen: string, estado = -1, tipoLinea = 1) => ({ almacen, estado, tipoLinea });

  it('todas las líneas pendientes de producto en ALC o REI', () => {
    expect(todasLasPendientesSonDeTienda([l('ALC'), l('REI '), l('ALG', 4), l('ALG', 1, 2)])).toBeTrue();
  });

  it('con alguna pendiente de otro almacén, sin pendientes o sin líneas, no', () => {
    expect(todasLasPendientesSonDeTienda([l('ALC'), l('ALG', 1)])).toBeFalse();
    expect(todasLasPendientesSonDeTienda([l('ALC', 4)])).toBeFalse();
    expect(todasLasPendientesSonDeTienda([])).toBeFalse();
    expect(todasLasPendientesSonDeTienda(null)).toBeFalse();
  });
});
