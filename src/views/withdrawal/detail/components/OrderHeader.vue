<template>
  <header class="wd-heading">
    <div>
      <h1>{{ t('menu.withdrawalDetail') }}</h1>
      <p class="wd-number">{{ detail.order_no }}</p>
    </div>
    <div class="wd-reference">
      <StatusBadge
        :label="statusLabel"
        :type="statusType"
        :effect="[0, 1, 2, 7].includes(detail.status) ? 'pending' : undefined"
      />
      <slot name="actions" />
      <dl class="wd-timestamps">
        <div>
          <dt>{{ t('withdrawal.submittedAt') }}</dt>
          <dd>{{ detail.submitted_at || '—' }}</dd>
        </div>
        <div v-if="detail.platform_submitted_at">
          <dt>{{ t('teamWithdrawal.platformSubmittedAt') }}</dt>
          <dd>{{ detail.platform_submitted_at }}</dd>
        </div>
      </dl>
    </div>
  </header>
</template>
<script setup lang="ts">
import { withdrawalStatusKey } from '@/utils/statusTranslation';
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import type { WithdrawalOrderDetail } from '@/api/modules/withdrawal';
const props = defineProps<{ detail: WithdrawalOrderDetail }>();
const detail = toRef(props, 'detail');
const { t } = useI18n();
import StatusBadge, { type StatusBadgeType } from '@/components/admin/StatusBadge.vue';
const statusLabel = computed(() => t(withdrawalStatusKey(detail.value.status)));
const statusType = computed<StatusBadgeType>(() =>
  detail.value?.status === 3
    ? 'success'
    : [4, 5, 8].includes(detail.value?.status ?? 0)
      ? 'danger'
      : 'warning',
);
</script>
