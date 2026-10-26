import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { compileTemplate, parse } from '@vue/compiler-sfc';

const componentUrl = new URL('../src/views/whitelist/components/WhitelistDetailPanel.vue', import.meta.url);
const legacyDetailUrl = new URL('../src/views/whitelist/detail/index.vue', import.meta.url);

test('whitelist inline detail renders fields from the API business data', () => {
  const source = readFileSync(componentUrl, 'utf8');
  const descriptor = parse(source, { filename: 'WhitelistDetailPanel.vue' }).descriptor;
  assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: 'WhitelistDetailPanel.vue', id: 'whitelist-detail' }).errors, []);
  assert.match(source, /detail\.business_data/);
  assert.match(source, /field\('bank_account'/);
  assert.match(source, /field\('registration_country'/);
  assert.equal(existsSync(legacyDetailUrl), false);
});
