const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'navigation.js'), 'utf8');

function loadNavigation(location, labels) {
  const links = labels.map((textContent) => ({
    textContent,
    href: '#',
    querySelector() { return null; },
    addEventListener() {},
    setAttribute() {}
  }));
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
    querySelectorAll(selector) {
      return selector === 'a[href="#"]' ? links : [];
    }
  };
  const window = { location, addEventListener() {} };
  vm.runInNewContext(source, { document, window, URL });
  return links.map((link) => link.href);
}

test('GitHub Pages routes preserve the repository subpath', () => {
  const links = loadNavigation({
    hostname: 'viccct0rr.github.io',
    origin: 'https://viccct0rr.github.io',
    pathname: '/Ev-continua/panel_de_cajero_pos/code.html'
  }, ['Todos los pedidos', 'Menú']);

  assert.equal(
    links[0],
    'https://viccct0rr.github.io/Ev-continua/pedidos.html'
  );
  assert.equal(
    links[1],
    'https://viccct0rr.github.io/Ev-continua/men_de_clientes/code.html'
  );
});

test('Pedidos action routes to order history, not to the shopping cart', () => {
  const links = loadNavigation({
    hostname: 'localhost',
    origin: 'http://localhost:3000',
    pathname: '/'
  }, ['Pedidos', 'Todos los pedidos']);

  assert.deepEqual(links, [
    'http://localhost:3000/pedidos.html',
    'http://localhost:3000/pedidos.html'
  ]);
  assert.notEqual(
    links[0],
    'http://localhost:3000/carrito_y_confirmaci_n/code.html'
  );
});
