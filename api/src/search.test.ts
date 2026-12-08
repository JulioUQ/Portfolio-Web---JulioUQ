import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadIndexes } from './retrieval.ts';
import { searchAnswer } from './search.ts';
import type { ChatTurn } from './provider.ts';

// Usa el contenido real que genera la web (npm run build).
const here = path.dirname(fileURLToPath(import.meta.url));
const indexes = loadIndexes(path.resolve(here, '../../dist/knowledge'));
const NONE_ES = 'No encuentro esa información en el portfolio.';
const ask = (lang: 'es' | 'en', ...questions: string[]) => {
  const turns: ChatTurn[] = [];
  let out = searchAnswer(indexes[lang], lang, [{ role: 'user', content: questions[0] }]);
  for (const q of questions) {
    turns.push({ role: 'user', content: q });
    out = searchAnswer(indexes[lang], lang, turns);
    turns.push({ role: 'assistant', content: out.answer });
  }
  return out;
};

test('fletán negro: fragmentos del caso con enlaces', () => {
  const r = ask('es', '¿Qué investigó Julio sobre el fletán negro?');
  assert.equal(r.insufficient, false);
  assert.match(r.answer, /fletán negro|Islandia|Groenlandia/);
  assert.ok(r.sources.some((s) => /casos\/fletan-negro/.test(s.url)));
  assert.doesNotMatch(r.answer, /modo de prueba/i);
});

test('repregunta sobre Islandia usa el contexto del fletán negro', () => {
  const r = ask('es', '¿Qué investigó Julio sobre el fletán negro?', '¿Y qué encontró sobre Islandia?');
  assert.equal(r.insufficient, false);
  assert.match(r.answer, /Islandia/);
  assert.ok(r.sources.every((s) => /fletan-negro/.test(s.url)));
});

// La abreviatura «TFM» y «master’s thesis» deben llevar al proyecto de supervivencia.
const SURVIVAL = /investigacion-supervivencia-cancer/;
for (const [lang, q] of [
  ['es', '¿Qué hizo Julio en su TFM?'],
  ['es', '¿Sobre qué fue su TFM?'],
  ['en', 'What did Julio do in his master’s thesis?'],
  ['en', 'What was Julio’s TFM about?'],
] as const) {
  test(`TFM: ${q}`, () => {
    const r = ask(lang, q);
    assert.equal(r.insufficient, false);
    assert.ok(r.sources.some((s) => SURVIVAL.test(s.url)), JSON.stringify(r.sources));
    assert.match(r.answer, /supervivencia|survival/i);
    // Primero el repositorio del TFM, con la descripción del proyecto y sin los enlaces de Formación a otros proyectos.
    assert.match(r.sources[0].url, SURVIVAL);
    assert.match(r.answer, /Kaplan-Meier, Cox-LASSO/);
    assert.doesNotMatch(r.answer, /Fishing fleet|Flota pesquera|web scraping/i);
  });
}

// «estudió» y «cursó» son preguntas por la formación, no el sustantivo «estudio» ni «curso».
for (const [lang, q] of [
  ['es', '¿Dónde estudió el máster de ciencia de datos?'],
  ['es', '¿Dónde cursó el máster de ciencia de datos?'],
  ['en', 'Where did he study the data science master’s?'],
  ['en', 'Where did he study his MSc in Data Science?'],
] as const) {
  test(`máster de la UOC: ${q}`, () => {
    const r = ask(lang, q);
    assert.equal(r.insufficient, false);
    assert.match(r.answer.split('\n\n')[1], /Universitat Oberta de Catalunya \(UOC\)/);
    assert.ok(r.sources.some((s) => /#(formacion|education)$|\/(trayectoria|background)\/$/.test(s.url)), JSON.stringify(r.sources));
    assert.doesNotMatch(r.answer, /flota|fleet|curso de|course/i);
  });
}

test('«estudio» como sustantivo sigue llevando al caso del fletán negro', () => {
  const r = ask('es', '¿Qué estudio publicó sobre el fletán negro?');
  assert.ok(r.sources.every((s) => /fletan-negro/.test(s.url)));
});

test('salario en inglés: sin información', () => {
  const r = ask('en', 'What was his salary at Tragsatec?');
  assert.equal(r.insufficient, true);
  assert.deepEqual(r.sources, []);
});

test('proyectos de ingeniería de datos: lista de tarjetas', () => {
  const r = ask('es', '¿Qué proyectos de ingeniería de datos tiene?');
  assert.equal(r.insufficient, false);
  assert.ok(r.sources.length >= 3);
  assert.match(r.answer, /streaming|Hadoop|Plataforma/i);
});

for (const q of ['¿Cuál fue su salario en Tragsatec?', '¿Tiene experiencia trabajando en Google?', '¿Qué edad tiene?']) {
  test(`sin información: ${q}`, () => {
    assert.deepEqual(ask('es', q), { answer: NONE_ES, sources: [], insufficient: true });
  });
}

test('pregunta ajena al portfolio', () => {
  assert.equal(ask('es', '¿Cuál es la receta de la paella valenciana?').answer, NONE_ES);
});

test('consulta sin vocabulario suficiente', () => {
  assert.equal(ask('es', '¿Y?').insufficient, true);
  assert.equal(ask('es', 'xilófono quásar zeppelin').insufficient, true);
});

test('pregunta y repregunta en inglés', () => {
  const r = ask('en', 'What did Julio research about Greenland halibut?', 'And what did he find about Iceland?');
  assert.equal(r.insufficient, false);
  assert.match(r.answer, /^This is what the portfolio says:/);
  assert.match(r.answer, /Iceland/);
  assert.ok(r.sources.every((s) => /\/en\//.test(s.url)));
  assert.equal(ask('en', 'How old is he?').answer, 'I can’t find that information in the portfolio.');
});
