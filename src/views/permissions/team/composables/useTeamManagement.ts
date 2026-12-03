import { ref } from 'vue';
import { getTeamMemberList } from '@/api/modules/team';
export function useTeamManagement() {
  const members = ref<import('@/api/modules/team').TeamMember[]>([]),
    loading = ref(false),
    page = ref(1),
    total = ref(0),
    keyword = ref(''),
    status = ref('');
  let applied = { keyword: '', status: 'all' };
  async function load() {
    loading.value = true;
    try {
      const r = await getTeamMemberList({ ...applied, page: page.value, per_page: 20 });
      members.value = r.data;
      total.value = r.total;
      page.value = r.current_page;
    } finally {
      loading.value = false;
    }
  }
  function search() {
    applied = { keyword: keyword.value.trim(), status: status.value || 'all' };
    page.value = 1;
    return load();
  }
  function reset() {
    keyword.value = '';
    status.value = '';
    return search();
  }
  return { members, loading, page, total, keyword, status, load, search, reset };
}
