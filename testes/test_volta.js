/* O botão Home (app/tv.js, vigiar): quando o Moldura volta para a frente e quando não pode voltar. node testes/test_volta.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '../app/tv.js'), 'utf8');

/** Uma TV com relógio próprio. servidor(t) é o "visible" da porta 8001 (null: 404); home(t): a janela da Samsung roda. */
function cena({servidor, home, ate = 60000, voltaPara}) {
  let agora = 0, voltas = [], relogio = null;
  const doc = {hidden: false};
  function X() {}
  X.prototype.open = function () {};
  X.prototype.send = function () {
    const v = servidor(agora);
    this.status = v === null ? 404 : 200;
    this.responseText = JSON.stringify(v === null ? {} : {visible: v});
    this.onload();
  };
  const tizen = {ApplicationControl: function () {}, application: {
    getCurrentApplication: () => ({appInfo: {id: 'eu'}}),
    getAppsContext: (ok) => ok(home(agora) ? [{appId: 'com.samsung.tv.homeupdateview'}] : []),
    launchAppControl: (c, id) => { assert.equal(id, 'eu'); voltas.push(agora); doc.hidden = false; }}};
  const w = {tizen, webapis: {}};
  const caixa = {window: w, document: doc, XMLHttpRequest: X, setInterval: (f) => (relogio = f, 1), clearInterval: () => { relogio = null; }, setTimeout, clearTimeout};
  vm.runInNewContext(fonte + ';this.TV = TV', caixa);
  caixa.TV.vigiar('org.tizen.tv-viewer');
  for (; agora < ate; agora += 1000) {
    if (agora === 1000) doc.hidden = true;
    if (agora === voltaPara) doc.hidden = false;
    if (relogio) relogio();
  }
  return {voltas, vigiando: !!relogio};
}

const nao = () => false;
// HDMI: o servidor não conhece o visor; a janela da Samsung aos 30 s traz de volta.
assert.deepEqual(cena({servidor: () => null, home: (t) => t >= 30000}).voltas, [30000]);
// App: o servidor deixa de dizer "visível".
assert.deepEqual(cena({servidor: (t) => t < 20000, home: nao}).voltas, [20000]);
// Jogando sem apertar Home: nunca volta por cima.
assert.deepEqual(cena({servidor: () => null, home: nao}).voltas, []);
assert.deepEqual(cena({servidor: () => true, home: nao}).voltas, []);
// A janela da Samsung já estava aberta quando o app abriu: não conta.
assert.deepEqual(cena({servidor: () => null, home: () => true}).voltas, []);
// Um "não visível" isolado, logo desmentido, não conta.
let n = 0;
assert.deepEqual(cena({servidor: (t) => !(t === 9000 && !n++), home: nao}).voltas, []);
// Voltou por conta própria: para de vigiar.
assert.deepEqual(cena({servidor: () => true, home: nao, voltaPara: 15000}), {voltas: [], vigiando: false});
console.log('volta do botão Home: 7 situações, tudo certo');
