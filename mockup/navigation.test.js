const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const navigationSource = fs.readFileSync(path.join(__dirname, 'navigation.js'), 'utf8');

function loadNavigation(location) {
  const document = {
    body: { appendChild() {}, classList: { add() {} } },
    head: { appendChild() {} },
    createElement() {
      return {
        style: {},
        classList: { add() {}, remove() {} },
        appendChild() {},
        addEventListener() {},
        setAttribute() {}
      };
    },
    getElementById() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  const window = { location };
  vm.runInNewContext(navigationSource, { document, window, URL });
  return window.BurgerFlowNavigation;
}

test('navigation paths stay within the GitHub Pages repository base', () => {
  const navigation = loadNavigation({
    hostname: 'viccct0rr.github.io',
    origin: 'https://viccct0rr.github.io',
    pathname: '/Ev-continua/panel_de_cajero_pos/code.html'
  });

  assert.equal(
    navigation.appHref('../pedidos.html'),
    'https://viccct0rr.github.io/Ev-continua/pedidos.html'
  );
  assert.equal(
    navigation.appHref('../men_de_clientes/code.html'),
    'https://viccct0rr.github.io/Ev-continua/men_de_clientes/code.html'
  );
});

test('order navigation actions open the order list instead of the shopping cart', () => {
  const navigation = loadNavigation({
    hostname: 'localhost',
    origin: 'http://localhost:3000',
    pathname: '/'
  });

  assert.equal(navigation.routeFor('Pedidos'), '../pedidos.html');
  assert.equal(navigation.routeFor('Todos los pedidos'), '../pedidos.html');
  assert.equal(navigation.appHref(navigation.routeFor('Pedidos')), 'http://localhost:3000/pedidos.html');
});
