<template>
  <section class="whitelist-list-panel">
    <header class="whitelist-list-panel__header">
      <el-segmented
        class="whitelist-list-panel__segmented"
        :model-value="role"
        :options="tabs"
        @change="emit('update:role', $event as 1 | 2)"
      />
    </header>

    <div class="whitelist-list-panel__tools">
      <el-input
        v-model="keyword"
        size="large"
        :prefix-icon="Search"
        clearable
        :placeholder="t('whitelist.subjectName')"
      />
      <el-popover placement="bottom-end" :width="280" trigger="click">
        <template #reference>
          <el-button
            circle
            size="small"
            class="whitelist-list-panel__filter-button"
            :class="{ 'is-active': hasActiveFilters }"
            aria-label="Filter"
          >
            <el-icon><Filter /></el-icon>
            <span v-if="hasActiveFilters" class="whitelist-list-panel__filter-count">{{
              activeFilterCount
            }}</span>
          </el-button>
        </template>
        <div class="whitelist-list-panel__filter-fields">
          <el-select
            :model-value="entityType"
            clearable
            :placeholder="t('whitelist.entityType')"
            @change="emit('update:entityType', $event)"
          >
            <el-option :label="t('whitelist.company')" :value="1" />
            <el-option :label="t('whitelist.individual')" :value="2" />
          </el-select>
          <el-select
            :model-value="status"
            clearable
            :placeholder="t('whitelistStatus.status')"
            @change="emit('update:status', $event)"
          >
            <el-option
              v-for="option in statuses"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </div>
      </el-popover>
    </div>

    <div class="whitelist-list-panel__summary">
      <span>{{ t('whitelist.total', { total }) }}</span>
    </div>

    <div v-loading="loading" class="whitelist-list-panel__results">
      <button
        v-for="item in visibleItems"
        :key="item.id"
        type="button"
        class="whitelist-list-panel__row"
        :class="{ 'is-selected': selectedId === item.id }"
        @click="emit('select', item)"
      >
        <span class="whitelist-list-panel__avatar">{{
          item.subject_name.slice(0, 1).toUpperCase()
        }}</span>
        <span class="whitelist-list-panel__row-content">
          <span class="whitelist-list-panel__name">{{ item.subject_name }}</span>
          <span class="whitelist-list-panel__description">
            <span class="whitelist-list-panel__number">{{ item.whitelist_no }}</span>
            <StatusBadge
              :label="t(item.entity_type === 1 ? 'whitelist.company' : 'whitelist.individual')"
              :type="item.entity_type === 1 ? 'mt' : 'success'"
            />
          </span>
        </span>
        <StatusBadge v-bind="statusBadge(item)" />
      </button>
      <el-empty
        v-if="!loading && visibleItems.length === 0"
        :description="t('whitelist.empty')"
        :image-size="88"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Filter, Search } from '@element-plus/icons-vue';
import type { WhitelistItem, WhitelistStatus } from '@/api/modules/whitelist';
import StatusBadge from '@/components/admin/StatusBadge.vue';
import { WHITELIST_STATUS_MAP } from '../composables/useWhitelistList';

const props = defineProps<{
  list: WhitelistItem[];
  total: number;
  selectedId: number | null;
  loading?: boolean;
  role?: 1 | 2;
  entityType?: 1 | 2;
  status?: WhitelistStatus;
}>();

const emit = defineEmits<{
  (event: 'select', item: WhitelistItem): void;
  (event: 'update:role', value: 1 | 2): void;
  (event: 'update:entityType', value: 1 | 2 | undefined): void;
  (event: 'update:status', value: WhitelistStatus | undefined): void;
}>();

const { t } = useI18n();
const keyword = ref('');
const tabs = computed(() => [
  { value: 1 as const, label: t('whitelist.payer') },
  { value: 2 as const, label: t('whitelist.payee') },
]);
const statuses = computed(() => [
  { value: 0 as const, label: t('whitelistStatus.pending') },
  { value: 1 as const, label: t('whitelistStatus.filesRequired') },
  { value: 2 as const, label: t('whitelistStatus.approved') },
  { value: 3 as const, label: t('whitelistStatus.rejected') },
  { value: 4 as const, label: t('whitelistStatus.disabled') },
]);
const activeFilterCount = computed(
  () => Number(props.entityType !== undefined) + Number(props.status !== undefined),
);
const hasActiveFilters = computed(() => activeFilterCount.value > 0);

const visibleItems = computed(() => {
  const query = keyword.value.trim().toLocaleLowerCase();
  const matchingItems = props.list.filter((item) =>
    [item.subject_name, item.whitelist_no, item.country].some((value) =>
      String(value ?? '')
        .toLocaleLowerCase()
        .includes(query),
    ),
  );
  return matchingItems;
});

function statusBadge(item: WhitelistItem) {
  const keys = ['pending', 'filesRequired', 'approved', 'rejected', 'disabled'];
  return {
    ...WHITELIST_STATUS_MAP[item.status],
    label: keys[item.status] ? t(`whitelistStatus.${keys[item.status]}`) : t('account.unknownStatus'),
  };
}
</script>

<style scoped lang="scss">
.whitelist-list-panel {
  display: flex;
  min-width: 0;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e3e8ee;
  border-radius: 12px;
  background: #fff;
}

.whitelist-list-panel__header,
.whitelist-list-panel__tools,
.whitelist-list-panel__summary {
  display: flex;
  align-items: center;
}
.whitelist-list-panel__header {
  min-height: 64px;
  padding: 0;
  border-bottom: 1px solid #edf0f3;
}
.whitelist-list-panel__segmented {
  --el-segmented-item-selected-color: #087f7f;
  --el-segmented-item-selected-bg-color: #e5f7f5;
  width: 100%;
  min-height: 63px;
  padding: 0;
  border-radius: 0;
  background: #f7f9fb;
}
.whitelist-list-panel__segmented :deep(.el-segmented__group) {
  width: 100%;
}
.whitelist-list-panel__segmented :deep(.el-segmented__item) {
  min-width: 0;
  flex: 1;
  min-height: 63px;
  border-radius: 0;
  font-size: 16px;
  font-weight: 700;
}
.whitelist-list-panel__tools {
  padding: 12px 14px 8px;
  gap: 8px;
}
.whitelist-list-panel__tools :deep(.el-input) {
  min-width: 0;
  flex: 1;
}
.whitelist-list-panel__tools :deep(.el-input__wrapper) {
  min-height: 40px;
  padding: 0 12px;
  border-radius: 10px;
}
.whitelist-list-panel__tools > .el-button {
  --el-button-size: 32px;
  width: 32px !important;
  height: 32px !important;
  min-width: 32px !important;
  max-width: 32px;
  flex: 0 0 32px;
  padding: 0 !important;
  border: 0;
  border-radius: 50%;
  color: #6e8195;
  background: #f1f5f8;
  box-shadow: none;
}
.whitelist-list-panel__tools > .el-button:hover {
  color: #087f7f;
  background: #e5f6f5;
}
.whitelist-list-panel__tools > .el-button.is-active {
  color: #fff;
  background: #0b9f95;
  box-shadow: 0 5px 12px rgb(11 159 149 / 26%);
}
.whitelist-list-panel__tools > .el-button.is-active:hover,
.whitelist-list-panel__tools > .el-button.is-active:focus {
  color: #fff;
  background: #078a82;
}
.whitelist-list-panel__filter-button {
  position: relative;
  overflow: visible;
}
.whitelist-list-panel__filter-count {
  position: absolute;
  top: -5px;
  right: -5px;
  display: grid;
  width: 16px;
  height: 16px;
  place-items: center;
  border: 2px solid #fff;
  border-radius: 50%;
  color: #fff;
  background: #ef5b5b;
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}
.whitelist-list-panel__filter-fields {
  display: grid;
  gap: 10px;
}
.whitelist-list-panel__summary {
  min-height: 48px;
  justify-content: flex-start;
  padding: 0 18px;
  color: #78879a;
  font-size: 14px;
}
.whitelist-list-panel__results {
  min-height: 0;
  flex: 1;
  overscroll-behavior: contain;
  overflow-y: auto;
  padding: 0 12px;
}

.whitelist-list-panel__row {
  display: flex;
  width: 100%;
  min-height: 76px;
  align-items: center;
  padding: 12px 14px;
  gap: 14px;
  border: 1px solid transparent;
  border-bottom-color: #f0f2f5;
  background: #fff;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

.whitelist-list-panel__row:hover {
  background: #f8fafb;
}
.whitelist-list-panel__row.is-selected {
  border-color: #bfe4e3;
  border-left: 3px solid #159a9a;
  background: #effafa;
  border-radius: 10px;
}
.whitelist-list-panel__avatar {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  place-items: center;
  border-radius: 50%;
  background: #e5f6f5;
  color: #087f7f;
  font-size: 16px;
  font-weight: 700;
}
.whitelist-list-panel__row-content {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 3px;
}
.whitelist-list-panel__name {
  overflow: hidden;
  color: #263449;
  font-size: 16px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.whitelist-list-panel__description {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  color: #8794a5;
  font-size: 12px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.whitelist-list-panel__description :deep(.status-badge) {
  flex: 0 0 auto;
  transform: scale(0.86);
  transform-origin: left center;
}
.whitelist-list-panel__number {
  overflow: hidden;
  color: #7b8da3;
  font-family: ui-monospace, Consolas, monospace;
  text-overflow: ellipsis;
}
.whitelist-list-panel__row > i {
  flex: 0 0 auto;
  color: #96a2b1;
  font-size: 22px;
}
.whitelist-list-panel__row :deep(.status-badge) {
  min-height: 30px;
  padding: 0 10px;
  font-size: 13px;
}
@media (max-width: $narrow-max) {
  .whitelist-list-panel {
    min-height: 0;
  }
  .whitelist-list-panel__segmented {
    width: 100%;
  }
  .whitelist-list-panel__results {
    flex: 0 1 auto;
    max-height: 320px;
    padding: 0 12px 12px;
  }
  .whitelist-list-panel__row {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 6px 10px;
    margin-bottom: 8px;
    padding: 12px;
    border-color: #e6edf2;
    border-radius: 10px;
  }
  .whitelist-list-panel__avatar {
    width: 36px;
    height: 36px;
    grid-row: span 2;
  }
  .whitelist-list-panel__row > :deep(.status-badge) {
    grid-column: 2;
    justify-self: start;
    min-height: 26px;
  }
  .whitelist-list-panel__description {
    flex-wrap: wrap;
    white-space: normal;
  }
  .whitelist-list-panel__number {
    overflow-wrap: anywhere;
  }
}
</style>
