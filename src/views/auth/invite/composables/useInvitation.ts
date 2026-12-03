import { computed, reactive, ref, watch, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import * as api from '@/api/modules/team';
export function useInvitation() {
  const route = useRoute(),
    router = useRouter(),
    { t } = useI18n();
  const formRef = ref<FormInstance>();
  const form = reactive({
    email: '',
    password_confirmation: '',
    code: '',
    password: '',
  });
  const checks = computed(() => ({
    length: form.password.length >= 8 && form.password.length <= 20,
    upper: /[A-Z]/.test(form.password),
    lower: /[a-z]/.test(form.password),
    number: /\d/.test(form.password),
  }));
  const rules = computed<FormRules>(() => ({
    password_confirmation: [
      { required: true, message: t('publicAuth.confirmPasswordRequired'), trigger: 'blur' },
      {
        validator: (_r, value, cb) =>
          value === form.password ? cb() : cb(new Error(t('publicAuth.passwordMismatch'))),
        trigger: 'blur',
      },
    ],
    email: [
      { required: true, message: t('invite.emailPlaceholder'), trigger: 'blur' },
      { type: 'email', message: t('invite.emailInvalid'), trigger: 'blur' },
    ],
    code: [
      { required: true, message: t('invite.codePlaceholder'), trigger: 'blur' },
      { pattern: /^\d{6}$/, message: t('invite.codeInvalid'), trigger: 'blur' },
    ],
    password: [
      { required: true, message: t('publicAuth.passwordRequired'), trigger: 'blur' },
      {
        pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,20}$/,
        message: t('publicAuth.passwordInvalid'),
        trigger: 'blur',
      },
    ],
  }));
  const invitation = ref<api.Invitation | null>(null),
    loading = ref(false),
    failed = ref(false),
    sending = ref(false),
    submitting = ref(false),
    remaining = ref(0),
    stateMessageKey = ref('');
  const stateMessage = computed(() => stateMessageKey.value ? t(stateMessageKey.value) : '');
  const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''));
  let timer: ReturnType<typeof setInterval> | undefined;
  let generation = 0;
  async function loadInvitation() {
    const current = ++generation;
    invitation.value = null;
    loading.value = false;
    form.email = '';
    failed.value = false;
    form.code = '';
    form.password = '';
    form.password_confirmation = '';
    remaining.value = 0;
    if (timer) clearInterval(timer);
    if (token.value.length !== 64) {
      stateMessageKey.value = 'invitationFeedback.invalid';
      return;
    }
    loading.value = true;
    stateMessageKey.value = 'invitationFeedback.loading';
    try {
      const result = await api.getTeamInvitation(token.value);
      if (current !== generation) return;
      invitation.value = result;
      form.email = result.email;
      stateMessageKey.value = result.can_accept
        ? ''
        : {
            expired: 'invitationFeedback.expired',
            revoked: 'invitationFeedback.revoked',
            accepted: 'invitationFeedback.accepted',
            pending: 'invitationFeedback.pending',
          }[result.status];
    } catch {
      if (current === generation) {
        failed.value = true;
        stateMessageKey.value = 'invitationFeedback.failed';
      }
    } finally {
      if (current === generation) loading.value = false;
    }
  }
  async function sendCode() {
    if (!invitation.value?.can_accept || sending.value || remaining.value) return;
    sending.value = true;
    try {
      const r = await api.sendTeamInvitationCode(token.value);
      const deadline = Date.now() + r.resend_after * 1000;
      remaining.value = r.resend_after;
      timer = setInterval(() => {
        remaining.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        if (!remaining.value) clearInterval(timer);
      }, 1000);
      ElMessage.success(t('invitationFeedback.sent', { minutes: Math.ceil(r.expires_in / 60) }));
    } finally {
      sending.value = false;
    }
  }
  async function submit() {
    if (!invitation.value?.can_accept || submitting.value) return;
    if (!(await formRef.value?.validate().catch(() => false))) return;
    submitting.value = true;
    try {
      await api.acceptTeamInvitation({
        token: token.value,
        code: form.code,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });
      ElMessage.success(t('invitationFeedback.registered'));
      await router.replace('/login');
    } finally {
      submitting.value = false;
    }
  }
  watch(token, () => void loadInvitation(), { immediate: true });
  onUnmounted(() => {
    generation++;
    if (timer) clearInterval(timer);
  });

  return {
    router,
    t,
    formRef,
    form,
    checks,
    rules,
    invitation,
    loading,
    failed,
    sending,
    submitting,
    remaining,
    stateMessage,
    loadInvitation,
    sendCode,
    submit,
  };
}
