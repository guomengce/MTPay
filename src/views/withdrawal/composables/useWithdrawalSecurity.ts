import { getPaymentPasswordStatus } from '@/api/modules/paymentPassword';
import {
  paymentPasswordPattern,
  paymentError,
  onPaymentSecurityChanged,
} from '@/utils/paymentPassword';
import { computed, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/stores/modules/auth';
import * as api from '@/api/modules/withdrawal';

type SecurityOptions = {
  refresh: () => Promise<unknown>;
  completed: (order: api.WithdrawalOrderDetail) => Promise<void>;
  setupRequired?: (message: string) => void;
};

export function useWithdrawalSecurity(options: SecurityOptions) {
  return useWithdrawalSecurityFlow(options, {
    snapshot: (draft: api.WithdrawalDraft) => ({ ...draft, file_ids: [...draft.file_ids] }),
    create: api.createWithdrawalSecurityChallenge,
    sendEmail: api.sendWithdrawalEmailCode,
    verifyEmail: api.verifyWithdrawalEmailCode,
    verifyTwoFactor: api.verifyWithdrawalTwoFactor,
    cancel: api.cancelWithdrawalSecurityChallenge,
    submit: api.submitWithdrawal,
  });
}

export function useTeamWithdrawalSecurity(options: SecurityOptions) {
  return useWithdrawalSecurityFlow(options, {
    ...api.teamWithdrawalSecurity,
    snapshot: ({ id }: { id: number }) => ({ id }),
  });
}

type ChallengePayload<T> = T & { security_challenge: string };

function useWithdrawalSecurityFlow<T extends object>(options: SecurityOptions, endpoints: {
  snapshot: (draft: T) => T;
  create: (draft: T) => Promise<api.WithdrawalSecurityChallenge>;
  sendEmail: (payload: ChallengePayload<T>) => Promise<{ expires_in: number }>;
  verifyEmail: (payload: ChallengePayload<T> & { email_code: string }) => Promise<{ email_verified: boolean }>;
  verifyTwoFactor: (payload: ChallengePayload<T> & { code: string }) => Promise<{ two_factor_verified: boolean }>;
  cancel: (challenge: string) => Promise<[]>;
  submit: (payload: ChallengePayload<T> & { payment_password: string }) => Promise<api.WithdrawalOrderDetail>;
}) {
  const { t } = useI18n();
  const auth = useAuthStore();
  const visible = ref(false);
  const busy = ref(false);
  const sendingEmail = ref(false);
  const email = ref('');
  const emailVerified = ref(false);
  const twoFactorVerified = ref(false);
  const expired = ref(false);
  const uncertain = ref(false);
  const error = ref('');
  const resendSeconds = ref(0);
  const locked = computed(() => visible.value || busy.value);
  const ready = computed(
    () => emailVerified.value && twoFactorVerified.value && !expired.value && !uncertain.value,
  );
  let payload: ChallengePayload<T> | null = null;
  let expiresAt = 0;
  let resendAt = 0;
  let emailExpiresAt = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let active = true;
  let generation = 0;
  const owner = auth.userInfo?.id;
  const current = () => active && auth.userInfo?.id === owner && Boolean(auth.token);
  function reset() {
    clearInterval(timer);
    payload = null;
    visible.value = false;
    email.value = '';
    emailVerified.value = false;
    twoFactorVerified.value = false;
    expired.value = false;
    uncertain.value = false;
    resendSeconds.value = 0;
    emailExpiresAt = 0;
    resendAt = 0;
    error.value = '';
  }
  function tick() {
    resendSeconds.value = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
    if (Date.now() >= expiresAt && !expired.value) {
      expired.value = true;
      emailVerified.value = false;
      twoFactorVerified.value = false;
      error.value = t('withdrawalSecurity.expired');
    }
  }
  async function cancelChallenge(value: string) {
    await endpoints.cancel(value);
  }
  async function begin(draft: T) {
    if (locked.value || !current()) return;
    reset();
    busy.value = true;
    const version = generation;
    const snapshot = endpoints.snapshot(draft);
    try {
      const status = await getPaymentPasswordStatus();
      if (!current() || version !== generation) return;
      if (!status.two_factor_enabled || !status.has_payment_password || status.locked_until) {
        const message =
          status.locked_until
            ? t('paymentPassword.locked', { time: status.locked_until })
            : t(
                status.two_factor_enabled
                  ? 'paymentPassword.required'
                  : 'paymentPassword.twoFactorRequired',
              );
        if (!status.locked_until) options.setupRequired?.(message);
        await options.refresh();
        throw Error(message);
      }
      const challenge = await endpoints.create(snapshot);
      if (!current() || version !== generation) {
        if (auth.userInfo?.id === owner && auth.token)
          await cancelChallenge(challenge.security_challenge);
        return;
      }
      payload = { ...snapshot, security_challenge: challenge.security_challenge };
      email.value = challenge.email;
      visible.value = true;
      expiresAt =
        typeof challenge.expires_at === 'string'
          ? Date.parse(challenge.expires_at.replace(' ', 'T'))
          : NaN;
      if (
        !Number.isFinite(expiresAt) ||
        !challenge.email ||
        challenge.security_challenge?.length !== 64
      ) {
        expired.value = true;
        error.value = t('withdrawalSecurity.invalidResponse');
        return;
      }
      tick();
      timer = setInterval(tick, 1000);
    } catch (failure) {
      if (current() && version === generation)
        error.value = failure instanceof Error ? failure.message : t('withdrawalSecurity.failed');
    } finally {
      if (active) busy.value = false;
    }
  }
  function requestPayload() {
    return { ...payload! };
  }
  async function run(action: () => Promise<void>) {
    if (busy.value || !payload || !current() || uncertain.value) return;
    const version = generation;
    tick();
    if (expired.value) return;
    busy.value = true;
    error.value = '';
    try {
      await action();
    } catch (failure) {
      if (!current() || version !== generation) return;
      error.value = failure instanceof Error ? failure.message : t('withdrawalSecurity.failed');
    } finally {
      if (active) busy.value = false;
    }
  }
  async function sendEmail() {
    if (resendSeconds.value || emailVerified.value) return;
    const version = generation;
    await run(async () => {
      sendingEmail.value = true;
      let result: { expires_in: number };
      try { result = await endpoints.sendEmail(requestPayload()); }
      finally { sendingEmail.value = false; }
      if (!current() || version !== generation) return;
      const expiresIn = Number(result.expires_in);
      if (!Number.isFinite(expiresIn) || expiresIn <= 0)
        throw Error(t('withdrawalSecurity.invalidResponse'));
      resendAt = Date.now() + 60000;
      emailExpiresAt = Date.now() + expiresIn * 1000;
      tick();
      ElMessage.success(t('withdrawalSecurity.emailCodeSent'));
    });
  }
  async function verify(kind: 'email' | 'twoFactor', code: string) {
    if (!/^\d{6}$/.test(code)) {
      error.value = t('withdrawalSecurity.codeInvalid');
      return;
    }
    if (kind === 'email' && Date.now() >= emailExpiresAt) {
      error.value = t('withdrawalSecurity.sendFirst');
      return;
    }
    const version = generation;
    await run(async () => {
      const result =
        kind === 'email'
          ? await endpoints.verifyEmail({ ...requestPayload(), email_code: code })
          : await endpoints.verifyTwoFactor({ ...requestPayload(), code });
      if (!current() || version !== generation) return;
      if (kind === 'email' && 'email_verified' in result && result.email_verified === true)
        emailVerified.value = true;
      else if (
        kind === 'twoFactor' &&
        'two_factor_verified' in result &&
        result.two_factor_verified === true
      )
        twoFactorVerified.value = true;
      else throw Error(t('withdrawalSecurity.invalidResponse'));
    });
  }
  function close() {
    if (busy.value || !current()) return;
    const challenge = payload?.security_challenge;
    const shouldCancel = Boolean(challenge && !uncertain.value);
    reset();
    if (shouldCancel && challenge && auth.userInfo?.id === owner && auth.token) {
      void cancelChallenge(challenge).catch(() => undefined);
    }
  }
  async function submit(paymentPassword: string) {
    if (!ready.value || !paymentPasswordPattern.test(paymentPassword)) return;
    await run(async () => {
      let order: api.WithdrawalOrderDetail;
      try {
        order = await endpoints.submit({
          ...requestPayload(),
          payment_password: paymentPassword,
        });
      } catch (failure) {
        if (current()) {
          const response = (failure as { response?: unknown }).response;
          // Business errors are plain Errors; transport failures carry Axios metadata.
          const transport = (failure as { isAxiosError?: boolean }).isAxiosError;
          uncertain.value = Boolean(
            transport && (!response || Number((response as { status?: number }).status) >= 500),
          );
          if (uncertain.value) error.value = t('withdrawalSecurity.uncertain');
          await options.refresh().catch(() => undefined);
          const status = await getPaymentPasswordStatus().catch(() => null);
          if (
            !status ||
            !status.two_factor_enabled ||
            !status.has_payment_password ||
            status.locked_until
          ) {
            expired.value = true;
            emailVerified.value = false;
            twoFactorVerified.value = false;
          }
        }
        throw Error(paymentError(failure));
      }
      if (!current()) return;
      // A consumed challenge must never be cancelled or submitted again, even if refresh fails.
      reset();
      await options.completed(order);
    });
  }
  const stopSecurityEvents = onPaymentSecurityChanged(() => {
    generation++;
    const challenge = payload?.security_challenge;
    reset();
    if (challenge && current()) void cancelChallenge(challenge).catch(() => undefined);
    void options.refresh().catch(() => undefined);
  });
  onBeforeUnmount(() => {
    stopSecurityEvents();
    generation++;
    active = false;
    clearInterval(timer);
    if (payload && auth.userInfo?.id === owner && auth.token && !uncertain.value)
      void cancelChallenge(payload.security_challenge).catch(() => undefined);
    reset();
  });
  return {
    visible,
    busy,
    sendingEmail,
    locked,
    email,
    emailVerified,
    twoFactorVerified,
    expired,
    uncertain,
    error,
    resendSeconds,
    ready,
    begin,
    sendEmail,
    verify,
    close,
    submit,
  };
}
