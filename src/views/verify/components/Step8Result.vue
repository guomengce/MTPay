<template>
  <div class="verify-result">
    <el-card class="verify-result__status-card" shadow="never">
      <div class="verify-result__state" :class="`is-${status}`">
        <span class="verify-result__emblem" aria-hidden="true">
          <el-icon :size="44"><component :is="resultIcon" /></el-icon>
        </span>
        <StatusBadge class="verify-result__status" :type="statusTagType" :label="statusTitle" />
        <p>{{ statusDescription }}</p>
        <el-alert
          v-if="status === 'rejected' && rejectionReason"
          :title="`${vt('未通过原因：')} ${rejectionReason}`"
          type="error"
          :closable="false"
          show-icon
        />
        <el-button
          v-if="status === 'rejected' || status === 'unsubmitted'"
          type="primary"
          @click="emit('revise')"
        >
          {{ vt('完善认证后重新提交') }}
        </el-button>
        <el-button
          v-if="status === 'approved'"
          type="primary"
          :icon="OfficeBuilding"
          @click="router.push({ name: 'Dashboard' })"
        >
          {{ vt('返回业务总览') }}
        </el-button>
      </div>
    </el-card>
    <AgentDialog v-model="detailVisible" :title="vt('企业认证资料详情')" width="960px">
      <div v-loading="detailLoading"><KycSubmissionDetails v-if="detail" :detail="detail" /></div>
    </AgentDialog>
  </div>
</template>

<script setup lang="ts">
import StatusBadge from '@/components/admin/StatusBadge.vue';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  CircleCheckFilled,
  CircleCloseFilled,
  Clock,
  OfficeBuilding,
} from '@element-plus/icons-vue';
import { fetchKycSubmission, type KycSubmissionDetail } from '@/api/modules/verify';
import { useVerifyText } from '../useVerifyText';
import AgentDialog from '@/components/common/AgentDialog.vue';
import KycSubmissionDetails from './KycSubmissionDetails.vue';
const { vt } = useVerifyText();
const router = useRouter();
const emit = defineEmits<{ (event: 'revise'): void }>();
// 只根据真实接口返回的状态展示结果，不能把提交成功视为认证通过。
const props = withDefaults(
  defineProps<{
    status?: 'unsubmitted' | 'submitted' | 'approved' | 'rejected';
    history?: Record<string, unknown>[];
    rejectionReason?: string;
  }>(),
  { status: 'unsubmitted', history: () => [], rejectionReason: '' },
);
const resultIcon = computed(() =>
  props.status === 'approved'
    ? CircleCheckFilled
    : props.status === 'rejected'
      ? CircleCloseFilled
      : Clock,
);
const statusTitle = computed(() =>
  vt(
    props.status === 'approved'
      ? '审核通过'
      : props.status === 'rejected'
        ? '审核失败'
        : props.status === 'submitted'
          ? '待审核'
          : '暂无认证结果',
  ),
);
const statusDescription = computed(() =>
  vt(
    props.status === 'approved'
      ? '企业认证已通过，可使用已开放的入金、兑换及出金业务。'
      : props.status === 'rejected'
        ? '请完善资料后重新提交。'
        : props.status === 'submitted'
          ? '资料已提交，请等待审核。'
          : '完成资料填写并提交后，可查看认证状态。',
  ),
);
const statusTagType = computed(() =>
  props.status === 'approved' ? 'success' : props.status === 'rejected' ? 'danger' : 'warning',
);
const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref<KycSubmissionDetail | null>(null);

function submissionId(item: Record<string, unknown>) {
  return Number(item.id || item.submission_id || 0);
}
function submissionTime(item: Record<string, unknown>) {
  return String(item.submitted_at || item.created_at || '');
}
function submissionStatus(item: Record<string, unknown>) {
  return vt(
    Number(item.status) === 2 ? '已认证' : Number(item.status) === 3 ? '认证失败' : '审核中',
  );
}
function submissionStatusType(item: Record<string, unknown>): 'success' | 'danger' | 'warning' {
  const status = Number(item.status);
  return status === 2 ? 'success' : status === 3 ? 'danger' : 'warning';
}
async function openSubmission(item: Record<string, unknown>) {
  const id = submissionId(item);
  if (!id) return;
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = null;
  try {
    detail.value = await fetchKycSubmission(id);
  } finally {
    detailLoading.value = false;
  }
}
</script>

<style scoped lang="scss">
.verify-result,
.verify-history {
  display: grid;
  gap: 12px;
}
.verify-result__status-card,
.verify-result__history-card {
  border-color: var(--portal-border);
  border-radius: 10px;
  box-shadow: 0 4px 16px rgb(8 37 81 / 5%);
}
.verify-result__status-card :deep(.el-card__header),
.verify-result__history-card :deep(.el-card__header) {
  background: #f8fafc;
}
.verify-result__state {
  display: flex;
  min-height: 290px;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  padding: 26px 16px;
  text-align: center;
}
.verify-result__emblem {
  display: grid;
  width: 88px;
  height: 88px;
  place-items: center;
  border-radius: 50%;
  background: var(--el-color-info-light-9);
  color: var(--el-color-info);
}
.verify-result__status {
  align-self: center;
  height: 34px;
  padding: 0 16px;
  font-size: 16px;
}
.verify-result__state.is-submitted .verify-result__emblem {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
}
.verify-result__state.is-approved .verify-result__emblem {
  background: #dff6ec;
  color: #05966f;
}
.verify-result__state.is-approved > .el-button {
  background: #05966f;
  border-color: #05966f;
  color: #fff;
}
.verify-result__state.is-approved > .el-button:hover,
.verify-result__state.is-approved > .el-button:focus-visible {
  background: #04805f;
  border-color: #04805f;
}
.verify-result__state.is-rejected .verify-result__emblem {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}
.verify-result__state h2 {
  margin: 0;
  color: var(--portal-text);
  font-size: 22px;
}
.verify-result__state p {
  margin: 0;
  color: var(--portal-text-secondary);
}
.verify-result__state .el-alert {
  max-width: 620px;
  text-align: left;
}
.verify-result__state > .el-button {
  min-width: 160px;
  margin-top: 8px;
}

.verify-history__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--portal-border);
}
.verify-history__row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
.verify-history__row div {
  display: grid;
  gap: 3px;
}
.verify-history__row small {
  color: var(--portal-text-secondary);
}
@include mobile {
  .verify-history__row {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .verify-history__row .el-button {
    grid-column: 1 / -1;
    justify-self: start;
  }
}
</style>
