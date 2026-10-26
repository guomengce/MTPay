import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/views/verify/payload.ts', import.meta.url), 'utf8');
const exports = {};
new Function('exports', 'require', ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(exports, (name) => {
  assert.equal(name, './uploadQueue');
  return { waitForKycUploads: async () => {} };
});
const { buildKycDraftPayload, buildKycDraftChanges } = exports;

test('passport omits back image while identity card includes it', () => {
  const value = form();
  value.owners = [{ document_type: 'identity_card', share_percent: null,
    document_front: { id: 11 }, document_back: { id: 12 } }];
  assert.equal(buildKycDraftPayload(value, 5).people[0].document_back_file_id, 12);
  value.owners[0].document_type = 'passport';
  const person = buildKycDraftPayload(value, 5).people[0];
  assert.equal(person.document_front_file_id, 11);
  assert.equal(person.document_back_file_id, undefined);
});

function form() {
  return {
    account: {}, company: {}, files: {}, address: {},
    business: { products: [], api_enabled: null }, survey: {}, owners: [],
  };
}

test('draft accepts cleared date pickers and preserves trimmed text', () => {
  const value = form();
  value.company = { company_name: '  Example Ltd  ', registration_date: null };
  value.files = { effective_date: null, expiry_date: null };
  value.owners = [{ given_name: ' Ada ', surname: null, document_no: null,
    residence_address: null, expiry_date: null, share_percent: null }];
  const payload = buildKycDraftPayload(value, 3);
  assert.deepEqual(payload.company, { company_name: 'Example Ltd' });
  assert.equal(payload.people[0].first_name, 'Ada');
  assert.equal(payload.people[0].document_expiry_date, undefined);
});

test('clearing saved dates generates explicit null changes', () => {
  const value = form();
  value.company.registration_date = '2026-10-01';
  value.files = { effective_date: '2026-10-02', expiry_date: '2027-10-02', long_term: false };
  const saved = buildKycDraftPayload(value, 3);
  value.company.registration_date = null;
  value.files.effective_date = null;
  value.files.expiry_date = null;
  const changes = buildKycDraftChanges(buildKycDraftPayload(value, 3), saved);
  assert.equal(changes.company.incorporation_date, null);
  assert.equal(changes.company.business_certificate_issue_date, null);
  assert.equal(changes.company.business_certificate_expiry_date, null);
});

test('blank nullable owner fields do not create an empty beneficiary', () => {
  const value = form();
  value.owners = [{ given_name: null, surname: null, document_no: null,
    residence_address: null, expiry_date: null, share_percent: null }];
  assert.equal(buildKycDraftPayload(value, 5).people, undefined);
});
