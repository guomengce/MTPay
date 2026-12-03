import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { reactive, ref, computed, watch } from 'vue';

function fixture({
  owner = false,
  permission = true,
  status = 7,
  available = true,
  request = async () => ({}),
} = {}) {
  const file = readFileSync(
    new URL('../src/views/withdrawal/components/TeamReviewPanel.vue', import.meta.url),
    'utf8',
  );
  let source = file.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1];
  source = source.replace(/^import .*;$/gm, '');
  const props = reactive({
    detail: {
      id: 12, order_no: 'WD12', status, payer: {}, payee: {},
      available_actions: { can_review_team: available },
    },
  });
  const challenges = [], passwords = [];
  const calls = [],
    events = [];
  const body = ts.transpileModule(
    source + '\nreturn { canReview, open, submit, beforeClose, visible, saving, reason, error, confirmApproval };',
    {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    },
  ).outputText;
  const run = new Function(
    'ref',
    'computed',
    'watch',
    'defineProps',
    'defineEmits',
    'useI18n',
    'usePermission',
    'useAuthStore',
    'reviewTeamWithdrawal',
    'ElMessage',
    'useRouter',
    'useTeamWithdrawalSecurity',
    body,
  );
  const state = run(
    ref,
    computed,
    watch,
    () => props,
    () =>
      (...args) =>
        events.push(args),
    () => ({ t: (key) => key }),
    () => ({ can: () => permission }),
    () => ({ userInfo: { isOwner: owner } }),
    async (payload) => {
      calls.push(payload);
      return request(payload);
    },
    { success() {}, warning() {} },
    () => ({}),
    () => ({
      visible: ref(false), busy: ref(false), locked: ref(false), error: ref(''),
      begin: async (payload) => { challenges.push(payload); },
      submit: async (password) => { passwords.push(password); },
    }),
  );
  return { ...state, calls, events, props, challenges, passwords };
}

test('owner and approval member need both pending state and server availability', () => {
  assert.equal(fixture({ owner: true, permission: false }).canReview.value, true);
  assert.equal(fixture().canReview.value, true);
  for (const options of [
    { permission: false },
    { status: 0 },
    { status: 8 },
    { available: false },
  ]) {
    assert.equal(fixture(options).canReview.value, false);
  }
});
test('reject validates whitespace and length, then sends trimmed reason', async () => {
  const f = fixture();
  f.open('reject');
  f.reason.value = '   ';
  await f.submit();
  f.reason.value = 'a'.repeat(501);
  await f.submit();
  assert.equal(f.calls.length, 0);
  f.reason.value = '  Incorrect recipient  ';
  await f.submit();
  assert.deepEqual(f.calls, [{ id: 12, decision: 'reject', reason: 'Incorrect recipient' }]);
  assert.equal(f.visible.value, false);
  assert.deepEqual(f.events, [['updated']]);
});
test('rejection stays open and loading until response, prevents repeats and close', async () => {
  let resolve;
  const f = fixture({
    request: () =>
      new Promise((r) => {
        resolve = r;
      }),
  });
  await f.open('reject');
  f.reason.value = 'Check details';
  const pending = f.submit();
  assert.equal(f.saving.value, true);
  assert.equal(f.visible.value, true);
  let closed = false;
  f.beforeClose(() => {
    closed = true;
  });
  await f.submit();
  assert.equal(closed, false);
  assert.equal(f.calls.length, 1);
  resolve({});
  await pending;
  assert.equal(f.saving.value, false);
  assert.equal(f.visible.value, false);
  assert.deepEqual(f.calls[0], { id: 12, decision: 'reject', reason: 'Check details' });
});
test('backend failure refreshes the order and releases loading without closing confirmation', async () => {
  const f = fixture({
    request: async () => {
      throw Error('Already reviewed');
    },
  });
  await f.open('reject');
  f.reason.value = 'Check details';
  await f.submit();
  assert.equal(f.saving.value, false);
  assert.equal(f.visible.value, true);
  assert.deepEqual(f.events, [['updated']]);
});
test('approve starts an order-bound challenge and delegates the payment password', async () => {
  const f = fixture();
  await f.open('approve');
  await f.submit();
  assert.deepEqual(f.challenges, [{ id: 12 }]);
  assert.deepEqual(f.calls, []);
  f.confirmApproval('012345');
  assert.deepEqual(f.passwords, ['012345']);
  f.props.detail.id = 13;
  f.confirmApproval('012345');
  assert.equal(f.passwords.length, 1);
});
test('cancel never calls the review endpoint', () => {
  const f = fixture();
  f.open('reject');
  f.beforeClose(() => {
    f.visible.value = false;
  });
  assert.equal(f.calls.length, 0);
  assert.equal(f.visible.value, false);
});

test('approval requires both verifications and sends only the documented JSON fields', async () => {
  function load(path, imports) {
    const source = readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const exports = {};
    new Function('require', 'exports', outputText)((name) => imports[name], exports);
    return exports;
  }
  const calls = [];
  const challenge = 'a'.repeat(64);
  const responses = {
    createTeamWithdrawalSecurityChallenge: {
      security_challenge: challenge,
      email: 'a***@example.com',
      expires_at: new Date(Date.now() + 600_000).toISOString(),
    },
    sendTeamWithdrawalEmailCode: { expires_in: 300 },
    verifyTeamWithdrawalEmailCode: { email_verified: true },
    verifyTeamWithdrawalTwoFactor: { two_factor_verified: true },
    reviewTeamWithdrawal: { id: 12, status: 0 },
    cancelTeamWithdrawalSecurityChallenge: [],
  };
  const api = load('api/modules/withdrawal.ts', {
    '../request': { default: { post: async (url, payload) => {
      calls.push([url, payload]);
      return responses[url.split('/').at(-1)];
    } } },
  });
  let unmount;
  const { useTeamWithdrawalSecurity } = load('views/withdrawal/composables/useWithdrawalSecurity.ts', {
    '@/api/modules/withdrawal': api,
    '@/api/modules/paymentPassword': {
      getPaymentPasswordStatus: async () => ({ two_factor_enabled: true, has_payment_password: true }),
    },
    '@/utils/paymentPassword': {
      paymentPasswordPattern: /^[0-9]{6}$/,
      onPaymentSecurityChanged: () => () => {},
    },
    '@/stores/modules/auth': { useAuthStore: () => ({ token: 'token', userInfo: { id: 1 } }) },
    vue: { ref, computed, onBeforeUnmount: (callback) => { unmount = callback; } },
    'vue-i18n': { useI18n: () => ({ t: (key) => key }) },
    'element-plus': { ElMessage: { success() {} } },
  });
  const completed = [];
  const flow = useTeamWithdrawalSecurity({
    refresh: async () => {},
    completed: async (order) => { completed.push(order); },
  });
  try {
    await flow.begin({ id: 12 });
    await flow.submit('012345');
    await flow.sendEmail();
    await flow.verify('email', '012345');
    await flow.submit('012345');
    await flow.verify('twoFactor', '023456');
    await flow.submit('12345');
    await flow.submit('034567');
    await flow.submit('034567');
    assert.deepEqual(completed, [{ id: 12, status: 0 }]);
    await flow.begin({ id: 13 });
    flow.close();
    const bound = { id: 12, security_challenge: challenge };
    assert.deepEqual(calls, [
      ['/web/createTeamWithdrawalSecurityChallenge', { id: 12 }],
      ['/web/sendTeamWithdrawalEmailCode', bound],
      ['/web/verifyTeamWithdrawalEmailCode', { ...bound, email_code: '012345' }],
      ['/web/verifyTeamWithdrawalTwoFactor', { ...bound, code: '023456' }],
      ['/web/reviewTeamWithdrawal', { ...bound, decision: 'approve', payment_password: '034567' }],
      ['/web/createTeamWithdrawalSecurityChallenge', { id: 13 }],
      ['/web/cancelTeamWithdrawalSecurityChallenge', { security_challenge: challenge }],
    ]);
  } finally {
    unmount();
  }
});
