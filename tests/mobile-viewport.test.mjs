import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/utils/mobileViewport.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function harness(withViewport = true) {
  const surface = () => {
    const listeners = new Map();
    return { listeners, addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) };
  };
  const properties = new Map();
  const viewport = Object.assign(surface(), { height: 600, offsetTop: 0 });
  const window = Object.assign(surface(), { innerHeight: 700, visualViewport: withViewport ? viewport : undefined });
  const document = Object.assign(surface(), { documentElement: { style: { setProperty: (key, value) => properties.set(key, value), removeProperty: key => properties.delete(key) } } });
  const exports = {};
  vm.runInNewContext(compiled, { exports, window, document });
  const stop = exports.setupMobileViewport();
  return { properties, viewport, window, document, stop };
}
test('visible height and offset follow browser and keyboard changes; cleanup removes listeners', () => {
  const h = harness();
  assert.equal(h.properties.get('--app-viewport-height'), '600px');
  h.viewport.height = 350;
  h.viewport.offsetTop = 40;
  h.viewport.listeners.get('resize')();
  assert.equal(h.properties.get('--app-viewport-height'), '350px');
  assert.equal(h.properties.get('--app-viewport-top'), '40px');
  h.stop();
  for (const target of [h.viewport, h.window, h.document]) assert.equal(target.listeners.size, 0);
  assert.equal(h.properties.size, 0);
  const fallback = harness(false);
  assert.equal(fallback.properties.get('--app-viewport-height'), '700px');
  fallback.stop();
});
test('single finger scroll is preserved while two finger zoom and Safari gestures are blocked', () => {
  const h = harness();
  let prevented = 0;
  for (const name of ['touchstart', 'touchmove']) {
    const handler = h.document.listeners.get(name);
    handler({ touches: [{}], cancelable: true, preventDefault: () => prevented++ });
    assert.equal(prevented, name === 'touchstart' ? 0 : 1);
    handler({ touches: [{}, {}], cancelable: true, preventDefault: () => prevented++ });
  }
  assert.equal(prevented, 2);
  h.document.listeners.get('gesturestart')({ cancelable: true, preventDefault: () => prevented++ });
  assert.equal(prevented, 3);
  h.stop();
});
