import { useI18n } from 'vue-i18n';
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '@/api/modules/team';
import { loadPermissionCatalog } from '../permissionModules';
import type { Role } from '../types';
import { useRoleManagement, toRole } from './useRoleManagement';
export function useRolePage() {
  const { t } = useI18n();
  const { roles, loading, page, total, load } = useRoleManagement();
  const visible = ref(false),
    readonly = ref(false),
    saving = ref(false),
    draft = ref<Role>({ id: '', name: '', description: '', permissions: [], createdAt: '' });
  async function open(row?: Role, view = false) {
    await loadPermissionCatalog();
    readonly.value = view;
    if (row) draft.value = toRole(await api.getTeamRoleInfo(Number(row.id)));
    else draft.value = { id: '', name: '', description: '', permissions: [], createdAt: '' };
    visible.value = true;
  }
  async function save(row: Role) {
    if (saving.value) return;
    if (!row.name.trim() || !row.permissions.length)
      return void ElMessage.warning(t('permissionManagement.invalidRole'));
    saving.value = true;
    try {
      draft.value = toRole(
        await api.saveTeamRole({
          ...(row.id ? { id: Number(row.id) } : {}),
          name: row.name.trim(),
          description: row.description,
          menus: row.permissions.filter((p) => p.endsWith('.view')).map((p) => p.slice(0, -5)),
          actions: row.permissions.filter((p) => !p.endsWith('.view')),
        }),
      );
      visible.value = false;
      ElMessage.success(t('permissionManagement.saved'));
      await load();
    } finally {
      saving.value = false;
    }
  }
  async function remove(row: Role) {
    try {
      await ElMessageBox.confirm(
        t('permissionManagement.deleteConfirm', { name: row.name }),
        t('permissionManagement.deleteTitle'),
        {
          type: 'warning',
          confirmButtonText: t('permissionManagement.delete'),
          cancelButtonText: t('permissionManagement.cancel'),
        },
      );
    } catch {
      return;
    }
    await api.deleteTeamRole(Number(row.id));
    await load();
  }
  onMounted(() => void load());

  return {
    roles,
    loading,
    page,
    total,
    load,
    visible,
    readonly,
    saving,
    draft,
    open,
    save,
    remove,
  };
}
