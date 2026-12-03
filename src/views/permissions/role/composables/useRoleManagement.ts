import { ref } from 'vue';
import * as api from '@/api/modules/team';
import type { Role } from '../types';
export const roles = ref<Role[]>([]);
export const toRoleSummary = (r: api.TeamRoleSummary): Role => ({
  id: String(r.id),
  name: r.name,
  description: r.description || '',
  permissions: [],
  createdAt: r.created_at,
  memberCount: r.member_count,
});
export const toRole = (r: api.TeamRole): Role => ({
  ...toRoleSummary(r),
  permissions: [...r.menus.map((m) => m + '.view'), ...r.actions],
});
export function useRoleManagement() {
  const loading = ref(false),
    page = ref(1),
    total = ref(0);
  async function load() {
    loading.value = true;
    try {
      const r = await api.getTeamRoleList({ page: page.value, per_page: 20 });
      roles.value = r.data.map(toRoleSummary);
      total.value = r.total;
      page.value = r.current_page;
    } finally {
      loading.value = false;
    }
  }
  return { roles, loading, page, total, load };
}
