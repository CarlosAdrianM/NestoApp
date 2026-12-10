import { datosAltaDesdeBusqueda, textoSinClientes } from './alta-desde-busqueda.model';

describe('Alta de cliente con lo escrito en el buscador (sugerencia 1538)', () => {
  it('nueve cifras, con espacios, guiones o +34, es el teléfono', () => {
    expect(datosAltaDesdeBusqueda('631932693')).toEqual({ telefono: '631932693' });
    expect(datosAltaDesdeBusqueda('631 93 26 93')).toEqual({ telefono: '631932693' });
    expect(datosAltaDesdeBusqueda('+34 631-932-693')).toEqual({ telefono: '631932693' });
  });

  it('con @ es el correo', () => {
    expect(datosAltaDesdeBusqueda(' ana@centro.es ')).toEqual({ correo: 'ana@centro.es' });
  });

  it('si no, es el nombre', () => {
    expect(datosAltaDesdeBusqueda('Centro Ana 2')).toEqual({ nombre: 'Centro Ana 2' });
  });

  it('un número que no es un teléfono no se usa; vacío, tampoco', () => {
    expect(datosAltaDesdeBusqueda('15191')).toEqual({});
    expect(datosAltaDesdeBusqueda('')).toEqual({});
    expect(datosAltaDesdeBusqueda(null)).toEqual({});
  });

  it('el mensaje dice lo que se buscó', () => {
    expect(textoSinClientes(' 631932693 ')).toBe('No se ha encontrado ningún cliente con «631932693».');
  });
});
