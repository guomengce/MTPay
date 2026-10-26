import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function setup() {
  const source = readFileSync(new URL('../src/api/modules/verify.ts', import.meta.url), 'utf8');
  const exports = {};
  const calls = [];
  const request = { get(url) {
    return new Promise((resolve, reject) => calls.push({ url, resolve, reject }));
  } };
  request.post = request.get;
  new Function('exports', 'require', ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText)(exports, () => ({ default: request }));
  return { fetch: exports.fetchKycStatus, submit: exports.submitKyc, subscribe: exports.onKycStatusChange, calls };
}

test('Header and page share one in-flight request, then refresh on later visits', async () => {
  const { fetch, calls } = setup();
  const header = fetch();
  const page = fetch();
  assert.equal(header, page);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/web/getKycStatus');
  calls[0].resolve({ status: 0, is_verified: false });
  assert.deepEqual(await page, { status: 0, is_verified: false });
  const refresh = fetch();
  assert.equal(calls.length, 2);
  calls[1].resolve({ status: 2, is_verified: true });
  assert.deepEqual(await refresh, { status: 2, is_verified: true });
});

test('failed shared requests can be retried', async () => {
  const { fetch, calls } = setup();
  const failed = fetch();
  calls[0].reject(new Error('Network failed'));
  await assert.rejects(failed, /Network failed/);
  const retry = fetch();
  assert.equal(calls.length, 2);
  calls[1].resolve({ status: 1, is_verified: false });
  await retry;
});

test('successful resubmission synchronizes pending status and listeners can unsubscribe', async () => {
  const { submit, subscribe, calls } = setup();
  const statuses = [];
  const stop = subscribe((value) => statuses.push(value));
  const submission = submit();
  assert.equal(statuses.length, 0);
  calls[0].resolve({ id: 42 });
  assert.deepEqual(await submission, { id: 42 });
  assert.deepEqual(statuses, [{ status: 1, is_verified: false }]);
  stop();
  const again = submit();
  calls[1].resolve({ id: 43 });
  await again;
  assert.equal(statuses.length, 1);
});

test('failed submission does not change the displayed KYC status', async () => {
  const { submit, subscribe, calls } = setup();
  const statuses = [];
  subscribe((value) => statuses.push(value));
  const submission = submit();
  calls[0].reject(new Error('Submission failed'));
  await assert.rejects(submission, /Submission failed/);
  assert.deepEqual(statuses, []);
});
