import { EnvioDevuelto, enviosDevueltosSinContestar, sigueEnRepartoConIncidencia, enviosDevueltosVisibles, esEnvioDevueltoOIncidentado, textoDevueltosSinContestar, estaDecidido, textoDecisionEnvio, textoEstadoEnvioDevuelto, textoResultadoDecision } from './envio-devuelto.model';

/** NestoApp#267 (NestoAPI#699, corte 2): envíos devueltos y la decisión del vendedor. */
describe('Envíos devueltos (#267)', () => {
  const envio = (cambios: Partial<EnvioDevuelto> = {}): EnvioDevuelto => ({
    Numero: 123, Empresa: '1', Cliente: '15191', Contacto: '0', Pedido: 929498, Estado: 4, Fecha: '2026-11-03T00:00:00',
    Nombre: 'PELUQUERÍA X', Vendedor: 'JM', Decision: 'SinDecidir', ...cambios
  });

  it('devuelto o con incidencia', () => {
    expect(textoEstadoEnvioDevuelto(4)).toBe('Devuelto');
    expect(textoEstadoEnvioDevuelto(3)).toBe('Con incidencia');
  });

  it('sin decidir no hay texto de decisión', () => {
    expect(estaDecidido(envio())).toBeFalse();
    expect(textoDecisionEnvio(envio())).toBe('');
  });

  it('reenviado: el envío nuevo, si tiene etiqueta y quién lo decidió', () => {
    expect(textoDecisionEnvio(envio({ Decision: 'Reenviar', EnvioNuevo: 124, EnvioNuevoConEtiqueta: false, UsuarioDecision: 'NUEVAVISION\\Marta', FechaDecision: '2026-11-04T09:00:00' })))
      .toBe('Ya se decidió volver a enviarlo: envío nuevo 124 (pendiente de etiqueta: el almacén la imprime cuando llega la caja). Lo decidió NUEVAVISION\\Marta el 04/11/2026.');
    expect(textoDecisionEnvio(envio({ Decision: 'Abonar', UsuarioDecision: 'Carlos' }))).toBe('Ya se decidió abonarlo: el almacén hace el abono. Lo decidió Carlos.');
    expect(textoDecisionEnvio(envio({ Decision: 'EntregadoPorLaAgencia', EnvioAnulado: 124 }))).toBe('La agencia acabó entregando el envío original; el reenvío 124 se anuló.');
  });

  it('la lista del vendedor: los suyos, sin decidir primero y luego los más recientes', () => {
    const lista = [
      envio({ Numero: 1, Decision: 'Abonar', Fecha: '2026-11-04' }),
      envio({ Numero: 2, Vendedor: 'OTRO', Fecha: '2026-11-02' }),
      envio({ Numero: 3, Fecha: '2026-11-01' }),
      envio({ Numero: 4, Fecha: '2026-11-03', Vendedor: ' jm ' })
    ];
    expect(enviosDevueltosVisibles(lista, 'JM', true).map(e => e.Numero)).toEqual([4, 3, 1]);
    expect(enviosDevueltosVisibles(lista, 'JM', false).map(e => e.Numero)).toEqual([4, 2, 3, 1]);
    expect(enviosDevueltosVisibles(lista, null, true).length).toBe(4);
    expect(enviosDevueltosVisibles(null, 'JM', true)).toEqual([]);
  });

  it('lo que se le dice tras decidir', () => {
    expect(textoResultadoDecision({ EnvioOrigen: 123, Pedido: 929498, Decision: 'Reenviar', EnvioNuevo: 124, PortesIncluidos: true, Avisos: ['El reembolso se mantiene.'] }))
      .toBe('Se ha creado el envío nuevo 124 del pedido 929498. El almacén lo tramita cuando llegue la caja devuelta.\n\nSe le cobran los portes del reenvío.\n\nEl reembolso se mantiene.');
    expect(textoResultadoDecision({ EnvioOrigen: 123, Decision: 'Abonar' })).toBe('Se ha anotado que el cliente no lo quiere: el almacén hará el abono.');
    expect(textoResultadoDecision(null)).toBe('');
  });
});

/** NestoApp#273: contestar desde el pedido y el aviso en la lista de pedidos. */
describe('Envíos devueltos sin contestar (#273)', () => {
  const envio = (cambios: Partial<EnvioDevuelto> = {}): EnvioDevuelto => ({
    Numero: 123, Empresa: '1', Cliente: '15191', Contacto: '0', Pedido: 929498, Estado: 4, Fecha: '2026-11-03T00:00:00', Vendedor: 'JM', Decision: 'SinDecidir', ...cambios
  });

  it('solo los devueltos (4) y los incidentados (3) esperan respuesta', () => {
    expect(esEnvioDevueltoOIncidentado(4)).toBeTrue();
    expect(esEnvioDevueltoOIncidentado(3)).toBeTrue();
    [-1, 0, 1, 2, 5, null, undefined].forEach(estado => expect(esEnvioDevueltoOIncidentado(estado as any)).toBeFalse());
  });

  it('cuenta los del vendedor que siguen sin decidir', () => {
    const lista = [envio({ Numero: 1 }), envio({ Numero: 2, Decision: 'Abonar' }), envio({ Numero: 3, Vendedor: 'OTRO' }), envio({ Numero: 4, Estado: 3, Vuelve: true })];
    expect(enviosDevueltosSinContestar(lista, 'JM').map(e => e.Numero).sort()).toEqual([1, 4]);
    expect(enviosDevueltosSinContestar(lista, null).length).toBe(3);
    expect(enviosDevueltosSinContestar(null, 'JM')).toEqual([]);
  });

  it('#308: un incidentado sin devolución solicitada ni caja de vuelta sigue en reparto y no espera respuesta', () => {
    expect(sigueEnRepartoConIncidencia(envio({ Estado: 3 }))).toBeTrue();
    expect(sigueEnRepartoConIncidencia(envio({ Estado: 3, Vuelve: true }))).toBeFalse();
    expect(sigueEnRepartoConIncidencia(envio({ Estado: 3, HaVuelto: true }))).toBeFalse();
    expect(sigueEnRepartoConIncidencia(envio({ Estado: 3, Decision: 'Reenviar' }))).toBeFalse();
    expect(sigueEnRepartoConIncidencia(envio({ Estado: 4 }))).toBeFalse();
    expect(sigueEnRepartoConIncidencia(null)).toBeFalse();
    expect(enviosDevueltosSinContestar([envio({ Numero: 1 }), envio({ Numero: 2, Estado: 3 })], 'JM').map(e => e.Numero)).toEqual([1]);
  });

  it('el texto del aviso, en singular y en plural; sin ninguno, nada', () => {
    expect(textoDevueltosSinContestar(1)).toBe('Tiene 1 envío devuelto sin contestar');
    expect(textoDevueltosSinContestar(3)).toBe('Tiene 3 envíos devueltos sin contestar');
    expect(textoDevueltosSinContestar(0)).toBe('');
  });
});
