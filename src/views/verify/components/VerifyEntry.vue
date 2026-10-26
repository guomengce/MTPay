<template>
  <el-alert
    v-if="!loading && status !== 'approved'"
    class="verify-entry"
    :class="`is-${status}`"
    :type="status === 'rejected' ? 'error' : 'warning'"
    :closable="false"
  >
    <template #title>
      <div class="verify-entry__content">
        <span class="verify-entry__icon" aria-hidden="true">
          <i class="ri-shield-check-line" />
        </span>
        <strong class="verify-entry__text">{{
          t('verify.entryText', {
            status: t(
              status === 'pending'
                ? 'verify.entryPending'
                : status === 'rejected'
                  ? 'verify.entryRejected'
                  : 'verify.entryUnverified',
            ),
          })
        }}</strong>
        <el-button
          :type="status === 'rejected' ? 'danger' : 'warning'"
          size="large"
          @click="router.push({ name: 'Verify' })"
          >{{
            t(status === 'pending' ? 'verify.entryPendingButton' : 'verify.entryButton')
          }}</el-button
        >
      </div>
    </template>
  </el-alert>
</template>

<script setup lang="ts">
// 首页按详细状态展示：未认证橙色、待审核黄色、失败红色，已认证隐藏。
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { fetchKycStatus } from '@/api/modules/verify';

const router = useRouter();
const { t } = useI18n();
const loading = ref(true);
const status = ref<'unverified' | 'pending' | 'approved' | 'rejected'>('unverified');

onMounted(async () => {
  try {
    const info = await fetchKycStatus();
    status.value =
      Number(info?.status) === 2
        ? 'approved'
        : Number(info?.status) === 1
          ? 'pending'
          : Number(info?.status) === 3
            ? 'rejected'
            : 'unverified';
  } catch {
    status.value = 'unverified';
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped lang="scss">
.verify-entry {
  margin-bottom: 18px;
  padding: 18px 20px;
  border: 1px solid var(--el-color-danger-light-7);
  border-left: 4px solid var(--el-color-danger);
  border-radius: 12px;
  box-shadow: 0 6px 20px rgb(0 0 0 / 5%);
}
.verify-entry.el-alert--warning {
  border-color: var(--el-color-warning-light-7);
  border-left-color: var(--el-color-warning);
}
.verify-entry.is-unverified,
.verify-entry.is-pending {
  --entry-color: #f06d2f;
  --entry-soft: #fff5ef;
  --entry-border: #fbcbb5;
  border-color: var(--entry-border);
  border-left-color: var(--entry-color);
  background: var(--entry-soft);
  color: var(--entry-color);
  .verify-entry__icon {
    background: var(--entry-border);
    color: var(--entry-color);
  }
  :deep(.el-button--warning) {
    background: var(--entry-color);
    border-color: var(--entry-color);
    color: #fff;
  }
}
.verify-entry.is-pending {
  --entry-color: #b58a00;
  --entry-soft: #fefce8;
  --entry-border: #fde68a;
}
.verify-entry :deep(.el-alert__content) {
  flex: 1;
}
.verify-entry__content {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  min-height: 54px;
}
.verify-entry__icon {
  display: grid;
  width: 48px;
  height: 48px;
  flex: none;
  place-items: center;
  border-radius: 12px;
  background: var(--el-color-danger-light-8);
  color: var(--el-color-danger);
  font-size: 26px;
}
.el-alert--warning .verify-entry__icon {
  background: var(--el-color-warning-light-8);
  color: var(--el-color-warning);
}
.verify-entry__text {
  flex: 1 1 260px;
  font-size: 16px;
  line-height: 1.5;
}
.verify-entry :deep(.el-button) {
  min-width: 120px;
}
@include mobile {
  .verify-entry {
    padding: 14px;
  }
  .verify-entry :deep(.el-button) {
    width: 100%;
  }
}
</style>
