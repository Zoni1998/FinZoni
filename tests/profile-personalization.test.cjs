const test = require('node:test');
const assert = require('node:assert/strict');
const { changes, persist } = require('../finzoni-profile.js');

const fields = { name: '', bank: ' Conta A ', source: '', rate: '', category: '', type: 'variable' };
function fixture() {
  return {
    perfil: { nome: 'Perfil teste', xp: 12, fzOnboarding: 'pending' },
    clinicas: [{ id: 'old', nome: 'Trabalho', diariaPadrao: 42 }],
    categoriasFixas: [{ id: 'x', nome: 'Transporte', compartilhado: true }],
    categoriasVariaveis: [],
    meses: { 1: { diarias: { manual: { old: 2 } } } }
  };
}

test('personalização preserva os lançamentos, os identificadores e o perfil', async () => {
  const data = fixture();
  const patch = changes(data, { ...fields, source: ' Projeto ', rate: '12.35', category: 'Curso' });
  assert.deepEqual(data, fixture());
  assert.equal(await persist({ data, saveNow: async () => true }, patch), true);
  assert.deepEqual(data.perfil, { nome: 'Perfil teste', xp: 12, fzBanco: 'Conta A', fzOnboarding: 'done' });
  assert.deepEqual(data.meses, fixture().meses);
  assert.deepEqual(data.clinicas[0], fixture().clinicas[0]);
  assert.equal(data.clinicas[1].diariaPadrao, 12.35);
  assert.equal(data.clinicas[1].nome, 'Projeto');
  assert.equal(data.categoriasVariaveis[0].orcamento, 0);
});

test('a categoria fixa começa sem compartilhamento e sem alterar outras categorias', () => {
  const patch = changes(fixture(), { ...fields, category: 'Aluguel', type: 'fixed' });
  assert.equal(patch.categoriasFixas[1].compartilhado, false);
  assert.equal(patch.categoriasFixas[0].compartilhado, true);
  assert.equal(patch.categoriasVariaveis, undefined);
  assert.equal(patch.clinicas, undefined);
});

test('impede duplicação ou diária sem valor válido', () => {
  assert.throws(() => changes(fixture(), { ...fields, source: ' TRABALHO ', rate: '42' }), /já existe/);
  assert.throws(() => changes(fixture(), { ...fields, type: 'fixed', category: 'Transporte' }), /já existe/);
  for (const rate of ['', '0', '-1', 'Infinity', 'xx']) {
    assert.throws(() => changes(fixture(), { ...fields, source: 'Extra', rate }), /positiv/);
  }
});

test('falha ao salvar restaura estado anterior', async () => {
  const data = fixture();
  const patch = changes(data, { ...fields, source: 'Extra', rate: '20' });
  assert.equal(await persist({ data, saveNow: async () => false }, patch), false);
  assert.deepEqual(data, fixture());
  await assert.rejects(persist({ data, saveNow: async () => { throw new Error('offline'); } }, patch));
  assert.deepEqual(data, fixture());
});
