import {test} from 'node:test';
import assert from 'node:assert/strict';
import {envelopeAddress} from '../lib/envelope-address.ts';

// Deliberately give capitals and narrow letters very different advances.
function measure(text) {
  return Array.from(text).reduce((w, c) => w + (c === 'W' ? 1.15 : /[il ]/.test(c) ? .22 : .5), 0);
}
const rows = guest => envelopeAddress(guest, measure).map(r => r.text);

test('Un nombre breve y el sobre sin destinatario caben en una línea', () => {
  assert.deepEqual(rows(' José '), ['Para José']);
  assert.deepEqual(rows(undefined), ['Para ti']);
  assert.deepEqual(rows('  '), ['Para ti']);
});

test('El salto respeta los nombres compuestos y el separador', () => {
  for (const join of ['y', 'e', '+', '&']) {
    assert.deepEqual(rows('María de los Ángeles ' + join + ' José Francisco'), [
      'Para María de los Ángeles', join + ' José Francisco',
    ]);
  }
  assert.deepEqual(rows('  Mari\u0301a Dolores+Miguel   Ángel  '), ['Para María Dolores', '+ Miguel Ángel']);
});

test('El ajuste usa el ancho del trazo en lugar de contar caracteres', () => {
  assert.equal(rows('iiiiiiii y iiiiiiii').length, 1);
  assert.equal(rows('WWWWWWWW y WWWWWWWW').length, 2);
});

test('Las etiquetas completas quedan entre los pliegues y por encima del lacre', () => {
  for (const guest of [
    'María del Carmen y José Francisco',
    'José Manuel Rodríguez López y María del Carmen Hernández Martín',
    'Familia De la Cruz Bermejo, Verónica del Carmen, Carlos Alejandro Fernández de la Hoz y sus hijos María, Álvaro y Andrés',
    'W'.repeat(120),
  ]) {
    const lines = envelopeAddress(guest, measure);
    assert.equal(lines.map(l => l.text).join('').replaceAll(' ', ''), 'Para' + guest.replaceAll(' ', ''));
    assert.ok(lines.length <= 5);
    for (const {text, size, y} of lines) {
      const bottom = y + .46 * size;
      const halfWidth = Math.min(423, 423 - 1.24 * (bottom - 150));
      assert.ok(y - size > 35 && bottom < 295, text);
      assert.ok(measure(text) * size / 2 < halfWidth - 10, text);
    }
  }
});
