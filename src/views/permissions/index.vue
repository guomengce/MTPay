<template>
  <div class="permissions-page">
    <AdminHero :title="t('permissionManagement.title')" icon="ri-shield-keyhole-line">
      <template #extra>
        <el-segmented
          v-model="active"
          :options="options"
          class="management-switch"
          :aria-label="t('permissionManagement.module')"
        >
          <template #default="{ item }">
            <span class="switch-option"
              ><i
                :class="item.value === 'team' ? 'ri-team-line' : 'ri-shield-user-line'"
                aria-hidden="true"
              />{{ item.label }}</span
            >
          </template>
        </el-segmented>
      </template>
    </AdminHero>
    <KeepAlive><component :is="active === 'team' ? TeamManagement : RoleManagement" /></KeepAlive>
  </div>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
import { ref, computed } from 'vue';
import AdminHero from '@/components/admin/AdminHero.vue';
import TeamManagement from './team/index.vue';
import RoleManagement from './role/index.vue';
const active = ref('team');
const options = computed(() => [
  { label: t('permissionManagement.team'), value: 'team' },
  { label: t('permissionManagement.role'), value: 'role' },
]);
</script>
<style scoped lang="scss">
.permissions-page {
  padding: 0;
  color: #263449;
}
.permissions-page > :deep(.admin-hero) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
}
h2 {
  margin: 0;
  font-size: 24px;
}
.management-switch {
  --el-segmented-bg-color: #eef3f6;
  --el-segmented-color: #69788b;
  --el-segmented-item-selected-bg-color: #fff;
  --el-segmented-item-selected-color: #168b87;
  --el-segmented-item-hover-bg-color: #e4ecef;
  --el-border-radius-base: 9px;
  padding: 5px;
  border: 1px solid #e4ebef;
  border-radius: 12px;
}
.switch-option {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 7px 18px;
  font-size: 14px;
  font-weight: 500;
}
.switch-option i {
  font-size: 18px;
}
.management-switch :deep(.el-segmented__item-selected) {
  box-shadow: 0 2px 6px rgb(31 67 81 / 10%);
}
.management-switch :deep(.el-segmented__item.is-selected) {
  font-weight: 600;
}
@include mobile {
  .permissions-page {
    padding: 0;
  }
  .permissions-page > :deep(.admin-hero) {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 16px;
  }
  .management-switch {
    width: 100%;
  }
  .management-switch :deep(.el-segmented__group) {
    display: flex;
  }
  .management-switch :deep(.el-segmented__item) {
    flex: 1;
  }
}
</style>
