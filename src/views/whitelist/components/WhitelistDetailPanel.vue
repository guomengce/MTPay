<template>
  <section class="whitelist-detail-panel" v-loading="loading">
    <template v-if="detail">
      <header class="whitelist-detail-panel__header">
        <span class="whitelist-detail-panel__spacer" />
        <div class="whitelist-detail-panel__title">
          <h1>{{ detail.subject_name }}</h1>
          <StatusBadge v-bind="statusBadge" />
        </div>
        <div class="whitelist-detail-panel__actions">
          <el-dropdown
            v-if="can('whitelist.edit') || can('whitelist.delete') || can('whitelist.supplement')"
            trigger="click"
            @command="handleCommand"
          >
            <el-button type="primary" plain :icon="MoreFilled">{{
              t('whitelist.actionMenu')
            }}</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="can('whitelist.edit')" command="edit" :icon="EditPen">{{
                  t('whitelist.edit')
                }}</el-dropdown-item>
                <el-dropdown-item
                  v-if="
                    can('whitelist.supplement') &&
                    detail.available_actions?.can_supplement_whitelist
                  "
                  command="supplement"
                  :icon="Upload"
                  >{{ t('whitelist.supplement') }}</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="can('whitelist.edit') && (detail.status === 2 || detail.status === 4)"
                  command="toggle"
                  :icon="SwitchButton"
                  >{{
                    t(detail.status === 4 ? 'whitelist.enable' : 'whitelist.disable')
                  }}</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="can('whitelist.delete')"
                  command="delete"
                  :icon="Delete"
                  divided
                  >{{ t('whitelist.delete') }}</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <section class="whitelist-detail-panel__section">
        <header class="whitelist-detail-panel__section-header">
          <h2>{{ t('whitelist.accountInfo') }}</h2>
        </header>
        <dl class="whitelist-detail-panel__fields">
          <div v-for="field in fields" :key="field.key" :class="{ 'is-wide': field.wide }">
            <dt>{{ field.label }}</dt>
            <dd :class="{ 'is-mono': field.mono }">
              <span>{{ field.value }}</span>
            </dd>
          </div>
        </dl>
      </section>
      <div v-if="detail.submitted_by?.is_owner === false" class="whitelist-submitter"><ActorAttribution :actor="detail.submitted_by" emphasized /></div>
    </template>
    <el-empty v-else-if="!loading" :description="t('whitelist.selectRecord')" :image-size="100" />
  </section>
</template>

<script setup lang="ts">
import ActorAttribution from '@/components/detail/ActorAttribution.vue';
import { usePermission } from '@/composables/usePermission';
const { can } = usePermission();
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Delete, EditPen, MoreFilled, SwitchButton, Upload } from '@element-plus/icons-vue';
import type { WhitelistItem, WhitelistItemDetail } from '@/api/modules/whitelist';
import StatusBadge from '@/components/admin/StatusBadge.vue';
import { getCountryLabel } from '@/constants/countries';
import { getRemittancePurposeLabel } from '@/constants/remittancePurposes';
import { WHITELIST_STATUS_MAP } from '../composables/useWhitelistList';

interface DetailField {
  key: string;
  label: string;
  value: string;
  wide?: boolean;
  mono?: boolean;
}

const props = defineProps<{ detail: WhitelistItemDetail | null; loading?: boolean }>();
const emit = defineEmits<{
  (event: 'edit' | 'delete' | 'toggle-status' | 'supplement', item: WhitelistItem): void;
}>();
const { t, locale } = useI18n();

function handleCommand(command: string | number | object) {
  if (!props.detail) return;
  if (command === 'edit') emit('edit', props.detail);
  if (command === 'supplement') emit('supplement', props.detail);
  if (command === 'toggle') emit('toggle-status', props.detail);
  if (command === 'delete') emit('delete', props.detail);
}

const statusBadge = computed(() => {
  const keys = ['pending', 'filesRequired', 'approved', 'rejected', 'disabled'];
  const status = props.detail?.status ?? 0;
  return {
    ...WHITELIST_STATUS_MAP[status],
    label: t(`whitelistStatus.${keys[status]}`),
  };
});

const fields = computed(() => {
  if (!props.detail) return [];
  const detail = props.detail;
  const data = detail.business_data ?? {};
  const countryKeys = new Set([
    'registration_country',
    'operating_country',
    'nationality',
    'residence_country',
    'bank_country',
  ]);

  function field(
    key: string,
    label: string,
    options: Pick<DetailField, 'wide' | 'mono'> = {},
  ): DetailField {
    const raw = data[key];
    if (raw === undefined || raw === null || raw === '') {
      return { key, label, value: t('whitelistReview.notReturned'), ...options };
    }

    let value = String(raw);
    if (countryKeys.has(key)) value = getCountryLabel(raw, locale.value) || value;
    if (key === 'company_type') {
      if (Number(raw) === 1) value = t('whitelist.nonFinancial');
      if (Number(raw) === 2) value = t('whitelist.financial');
    }
    if (key === 'document_type') {
      if (Number(raw) === 1) value = t('whitelist.identityDocument');
      if (Number(raw) === 2) value = t('whitelist.passport');
    }
    if (key === 'remittance_purpose') value = getRemittancePurposeLabel(raw, t);
    return { key, label, value, ...options };
  }

  const identityFields =
    detail.entity_type === 1
      ? detail.role === 1
        ? [
            field('company_name', t('whitelist.companyName')),
            field('company_type', t('whitelist.companyType')),
            field('document_no', t('whitelist.companyNo'), { mono: true }),
            field('registration_date', t('whitelist.registrationDate')),
            field('registration_country', t('whitelist.registrationCountry')),
            field('operating_country', t('whitelist.operatingCountry')),
            field('city', t('whitelist.city')),
            field('address', t('whitelist.address'), { wide: true }),
          ]
        : [
            field('company_name', t('whitelist.companyName')),
            field('operating_country', t('whitelist.operatingCountry')),
            field('city', t('whitelist.city')),
            field('address', t('whitelist.address'), { wide: true }),
          ]
      : detail.role === 1
        ? [
            field('given_name', t('whitelist.givenName')),
            field('surname', t('whitelist.surname')),
            field('nationality', t('whitelist.nationality')),
            field('birth_date', t('whitelist.birthDate')),
            field('document_type', t('whitelist.documentType')),
            field('document_no', t('whitelist.documentNo'), { mono: true }),
            field('residence_country', t('whitelist.residenceCountry')),
            field('city', t('whitelist.city')),
            field('address', t('whitelist.address'), { wide: true }),
          ]
        : [
            field('given_name', t('whitelist.givenName')),
            field('surname', t('whitelist.surname')),
            field('nationality', t('whitelist.nationality')),
            field('residence_country', t('whitelist.residenceCountry')),
            field('city', t('whitelist.city')),
            field('address', t('whitelist.address'), { wide: true }),
          ];

  const responseFields =
    detail.role !== 2
      ? identityFields
      : [
          ...identityFields,
          field('bank_name', t('whitelist.bankName')),
          field('bank_country', t('whitelist.bankCountry')),
          field('bank_account', t('whitelist.bankAccount'), { mono: true }),
          field('remittance_purpose', t('whitelist.remittancePurpose')),
          field('swift', 'SWIFT', { mono: true }),
          field('intermediary_swift', t('whitelist.intermediarySwift'), { mono: true }),
          field('remark', t('whitelist.remark'), { wide: true }),
        ];
  return responseFields.filter((item) => Object.prototype.hasOwnProperty.call(data, item.key));
});
</script>

<style scoped lang="scss">
.whitelist-detail-panel {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 22px;
}
.whitelist-detail-panel__header {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  min-height: 64px;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding-bottom: 18px;
  border-bottom: 1px solid #edf2f5;
}
.whitelist-detail-panel__back {
  justify-self: start;
  width: 34px;
  height: 34px;
  padding: 0;
  color: #71839a;
  font-size: 20px;
}
.whitelist-detail-panel__title,
.whitelist-detail-panel__actions {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 14px;
}
.whitelist-detail-panel__title {
  justify-content: center;
}
.whitelist-detail-panel__title h1 {
  overflow: hidden;
  margin: 0;
  color: #142b48;
  font-size: 24px;
  font-weight: 800;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.whitelist-detail-panel__title :deep(.status-badge) {
  min-height: 32px;
  padding: 0 14px;
  font-size: 14px;
}
.whitelist-detail-panel__section {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #e2e9ef;
  border-radius: 14px;
  background: #fff;
}
.whitelist-detail-panel__section-header {
  display: flex;
  min-height: 62px;
  align-items: center;
  padding: 0 20px;
  gap: 12px;
  border-bottom: 1px solid #e7eff1;
}
.whitelist-detail-panel__section-header h2 {
  flex: 1;
  margin: 0;
  color: #28364a;
  font-size: 16px;
  font-weight: 650;
}
.whitelist-detail-panel__section-icon {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 8px;
  background: #e5f6f5;
  color: #087f7f;
  font-size: 18px;
}
.whitelist-detail-panel__fields {
  margin: 0;
  padding: 8px 20px 14px;
}
.whitelist-detail-panel__fields > div {
  display: grid;
  min-height: 48px;
  align-items: center;
  padding: 9px 2px;
  grid-template-columns: minmax(150px, 34%) minmax(0, 1fr);
  gap: 18px;
  border-bottom: 1px solid #edf1f4;
}
.whitelist-detail-panel__fields > div:last-child {
  border-bottom: 0;
}
.whitelist-detail-panel__fields dt {
  color: #8491a2;
  font-size: 12px;
}
.whitelist-detail-panel__fields dd {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: flex-end;
  margin: 0;
  color: #263b55;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.5;
  overflow-wrap: anywhere;
  text-align: right;
}
.whitelist-detail-panel__fields dd span {
  white-space: pre-wrap;
}
.whitelist-detail-panel__fields dd.is-mono {
  font-family: Consolas, monospace;
}
.whitelist-detail-panel__fields > div.is-wide {
  grid-template-columns: minmax(150px, 34%) minmax(0, 1fr);
}
@media (max-width: $narrow-max) {
  .whitelist-detail-panel {
    gap: 16px;
  }
  .whitelist-detail-panel__spacer {
    display: none;
  }
  .whitelist-detail-panel__header {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 12px;
    padding: 0 0 16px;
  }
  .whitelist-detail-panel__title {
    align-items: center;
    justify-content: flex-start;
    gap: 8px;
  }
  .whitelist-detail-panel__title :deep(.status-badge) {
    flex-shrink: 0;
    min-height: 28px;
    padding-inline: 10px;
    font-size: 12px;
  }
  .whitelist-detail-panel__title h1 {
    min-width: 0;
    max-width: 100%;
    font-size: 21px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .whitelist-detail-panel__actions {
    justify-content: flex-end;
  }
  .whitelist-detail-panel__actions :deep(.el-button) {
    min-height: 36px;
    padding-inline: 10px;
  }
  .whitelist-detail-panel__section-header {
    min-height: 50px;
    padding-inline: 14px;
  }
  .whitelist-detail-panel__fields {
    padding-inline: 14px;
  }
  .whitelist-detail-panel__fields > div,
  .whitelist-detail-panel__fields > div.is-wide {
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
    padding-block: 12px;
  }
  .whitelist-detail-panel__fields dd {
    justify-content: flex-start;
    text-align: left;
  }
}
.whitelist-submitter { display: flex; justify-content: flex-end; margin: 0 20px 20px; }
@include mobile { .whitelist-submitter { margin: 0 12px 12px; } }

.whitelist-submitter { display: flex; justify-content: flex-end; min-width: 0; }
.whitelist-submitter :deep(.actor-attribution) { width: fit-content; max-width: 100%; }
</style>
