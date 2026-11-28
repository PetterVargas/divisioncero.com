import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { indexTools, searchTools } from '../../../lib/herramientas/search';
import { tools } from '../../../lib/herramientas/tools';

const index = indexTools(tools);
const top = (query: string, n = 3) => searchTools(index, query).tools.slice(0, n).map((t) => t.slug);

describe('searchTools', () => {
  it('encuentra palabras incompletas en cualquier orden', () => {
    assert.equal(top('contraseña fil')[0], 'contrasena-filtrada');
    assert.equal(top('filtrada contraseña')[0], 'contrasena-filtrada');
  });

  it('ignora tildes, mayúsculas y palabras vacías', () => {
    assert.equal(top('MI CONTRASENA ESTA FILTRADA')[0], 'contrasena-filtrada');
  });

  it('tolera errores de tipeo', () => {
    assert.equal(top('contrasena filtarda')[0], 'contrasena-filtrada');
    assert.ok(top('encabesado correo').includes('analizador-encabezados-correo'));
  });

  it('usa sinónimos y palabras clave', () => {
    assert.ok(top('password leak', 5).includes('contrasena-filtrada'));
    assert.ok(top('have i been pwned', 5).includes('contrasena-filtrada'));
    assert.ok(top('email header', 3).includes('analizador-encabezados-correo'));
    assert.equal(top('jwt')[0], 'decodificador-jwt');
    assert.ok(top('dmarc', 3).includes('seguridad-correo-dominio'));
  });

  it('muestra coincidencias aproximadas si ninguna tiene todas las palabras', () => {
    const result = searchTools(index, 'contraseña xyzqwv');
    assert.equal(result.approximate, true);
    assert.ok(result.tools.length > 0);
  });

  it('sin consulta devuelve todo el catálogo', () => {
    assert.equal(searchTools(index, '  ').tools.length, tools.length);
  });
});
