<template>
  <div v-if="canReview" class="team-review__actions">
    <el-button type="primary" :loading="startingApproval" :disabled="saving || approvalVisible" @click="open('approve')">{{ t('teamWithdrawal.approve') }}</el-button>
    <el-button type="danger" plain :disabled="approvalLocked" @click="open('reject')">{{
      t('teamWithdrawal.reject')
    }}</el-button>
  </div>
  <AgentDialog
    v-model="visible"
    :title="t('teamWithdrawal.review')"
    :show-close="!saving"
    :close-on-press-escape="!saving"
    :before-close="beforeClose"
  >
    <el-form label-position="top" @submit.prevent="submit">
      <el-form-item :label="t('teamWithdrawal.reason')" required>
        <el-input
          v-model="reason"
          type="textarea"
          :rows="4"
          maxlength="500"
          show-word-limit
          :disabled="saving"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">{{
        t('teamWithdrawal.cancel')
      }}</el-button>
      <el-button
        type="danger"
        :loading="saving"
        @click="submit"
      >
        {{ t('teamWithdrawal.reject') }}
      </el-button>
    </template>
  </AgentDialog>
  <WithdrawalSecurityDialog
    approval
    :model-value="approvalVisible"
    :busy="approvalBusy"
    :sending-email="sendingEmail"
    :email="email"
    :email-verified="emailVerified"
    :two-factor-verified="twoFactorVerified"
    :expired="expired"
    :uncertain="uncertain"
    :error="approvalError"
    :resend-seconds="resendSeconds"
    :ready="ready"
    @close="closeApproval"
    @confirm="confirmApproval"
    @send-email-code="sendEmail"
    @verify="verify"
  />
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import AgentDialog from '@/components/common/AgentDialog.vue';
import WithdrawalSecurityDialog from './WithdrawalSecurityDialog.vue';
import { useTeamWithdrawalSecurity } from '../composables/useWithdrawalSecurity';
import { reviewTeamWithdrawal, type WithdrawalOrderDetail } from '@/api/modules/withdrawal';
import { useAuthStore } from '@/stores/modules/auth';
import { usePermission } from '@/composables/usePermission';
const props = defineProps<{ detail: WithdrawalOrderDetail; refresh: () => Promise<void> }>();
const emit = defineEmits<{ updated: [] }>();
const { t } = useI18n();
const router = useRouter();
const { can } = usePermission();
const auth = useAuthStore();
const canReview = computed(
  () =>
    props.detail.status === 7 &&
    props.detail.available_actions?.can_review_team === true &&
    (auth.userInfo?.isOwner === true || can('withdrawal.approve')),
);
const visible = ref(false),
  saving = ref(false),
  reason = ref(''),
  error = ref('');
const approvalOrderId = ref<number>();
const {
  visible: approvalVisible, busy: approvalBusy, locked: approvalLocked,
  error: approvalError, close: closeApproval, begin: beginApproval,
  submit: submitApproval, sendingEmail, email, emailVerified, twoFactorVerified,
  expired, uncertain, resendSeconds, ready, sendEmail, verify,
} = useTeamWithdrawalSecurity({
  refresh: () => props.refresh(),
  completed: async () => {
    ElMessage.success(t('teamWithdrawal.approved'));
    await props.refresh();
  },
  setupRequired: (message) => {
    void ElMessageBox.confirm(message, t('withdrawalSecurity.title'), {
      confirmButtonText: t('paymentPassword.settings'),
      cancelButtonText: t('common.actions.cancel'),
    }).then(() => router.push({ name: 'Account', hash: '#two-factor-settings' }))
      .catch(() => undefined);
  },
});
const startingApproval = ref(false);
async function open(value: 'approve' | 'reject') {
  if (!canReview.value || saving.value || approvalLocked.value || visible.value) return;
  if (value === 'approve') {
    const order = props.detail;
    approvalOrderId.value = order.id;
    startingApproval.value = true;
    try {
      await beginApproval({ id: order.id });
      if (!approvalVisible.value && approvalError.value) ElMessage.error(approvalError.value);
    } finally {
      startingApproval.value = false;
    }
    return;
  }
  reason.value = '';
  error.value = '';
  visible.value = true;
}
function confirmApproval(password: string) {
  if (canReview.value && approvalOrderId.value === props.detail.id) {
    void submitApproval(password);
  }
}
function beforeClose(done: () => void) {
  if (!saving.value) done();
}
async function submit() {
  if (!visible.value || saving.value || approvalLocked.value || !canReview.value) return;
  const trimmed = reason.value.trim();
  if (!trimmed || trimmed.length > 500) {
    error.value = t('teamWithdrawal.reasonRequired');
    ElMessage.warning(error.value);
    return;
  }
  const id = props.detail.id;
  saving.value = true;
  try {
    await reviewTeamWithdrawal({
      id,
      decision: 'reject',
      reason: trimmed,
    });
    ElMessage.success(t('teamWithdrawal.rejectSuccess'));
    visible.value = false;
  } catch {
    /* 请求层展示后端原因，随后刷新最新状态。 */
  } finally {
    saving.value = false;
    if (props.detail.id === id) emit('updated');
  }
}
watch(
  () => props.detail.id,
  () => {
    visible.value = false;
  },
);
watch(canReview, (value) => {
  if (!value) visible.value = false;
});
watch([canReview, approvalBusy], ([allowed, busy]) => {
  if (!allowed && !busy && approvalVisible.value) closeApproval();
});
</script>
<style scoped lang="scss">
.team-review__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  :deep(.el-button) {
    margin: 0;
  }
}
</style>
