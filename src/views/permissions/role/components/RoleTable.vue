<template>
  <div class="permission-desktop-table">
    <el-table :data="rows" stripe
      ><el-table-column
        prop="name"
        :label="t('permissionManagement.roleName')"
        min-width="250"
      /><el-table-column
        prop="description"
        :label="t('permissionManagement.description')"
        min-width="220"
      /><el-table-column :label="t('permissionManagement.memberCount')" min-width="150"
        ><template #default="{ row }">{{ row.memberCount ?? 0 }}</template></el-table-column
      ><el-table-column
        prop="createdAt"
        :label="t('permissionManagement.createdAt')"
        width="180"
      /><el-table-column
        :label="t('permissionManagement.actions')"
        width="150"
        fixed="right"
        align="center"
      >
        <template #default="{ row }">
          <el-dropdown trigger="click">
            <el-button type="primary" plain size="small"
              >{{ t('permissionManagement.actions')
              }}<i class="ri-arrow-down-s-line" aria-hidden="true"
            /></el-button>
            <template #dropdown
              ><el-dropdown-menu>
                <el-dropdown-item @click="emit('edit', row)"
                  ><i class="ri-edit-line" aria-hidden="true" />{{
                    t('permissionManagement.edit')
                  }}</el-dropdown-item
                >
                <el-dropdown-item divided @click="emit('delete', row)"
                  ><span style="color: var(--el-color-danger)"
                    ><i class="ri-delete-bin-line" aria-hidden="true" />
                    {{ t('permissionManagement.delete') }}</span
                  ></el-dropdown-item
                >
              </el-dropdown-menu></template
            >
          </el-dropdown>
        </template> </el-table-column
      ><template #empty>{{ t('permissionManagement.emptyRoles') }}</template></el-table
    >
  </div>
  <ResponsiveCardList :items="cards" @action="cardAction" />
  <el-empty
    v-if="!rows.length"
    class="permission-mobile-empty"
    :description="t('permissionManagement.empty')"
  />
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
import { computed } from 'vue';
import ResponsiveCardList, {
  type ResponsiveCardItem,
} from '@/components/common/ResponsiveCardList.vue';
import type { Role } from '../types';

const props = defineProps<{ rows: Role[] }>();
const emit = defineEmits<{ edit: [row: Role]; delete: [row: Role] }>();
const cards = computed<ResponsiveCardItem[]>(() =>
  props.rows.map((row) => ({
    key: row.id,
    title: row.name,
    fields: [
      { label: t('permissionManagement.description'), value: row.description || '—' },
      { label: t('permissionManagement.memberCount'), value: String(row.memberCount ?? 0) },
      { label: t('permissionManagement.createdAt'), value: row.createdAt },
    ],
    actions: [
      { key: 'edit', label: t('permissionManagement.edit'), type: 'primary', plain: true },
      { key: 'delete', label: t('permissionManagement.delete'), type: 'danger', plain: true },
    ],
  })),
);
function cardAction(action: string, key: string) {
  const row = props.rows.find((r) => r.id === key);
  if (!row) return;
  if (action === 'edit') emit('edit', row);
  if (action === 'delete') emit('delete', row);
}
</script>

<style scoped lang="scss">
.permission-mobile-empty {
  display: none;
}
@include mobile {
  .permission-desktop-table {
    display: none;
  }
  .permission-mobile-empty {
    display: flex;
  }
}
</style>
