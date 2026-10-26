/**
 * 白名单列表 Composable
 * - 支持按白名单角色、主体类型和状态筛选；
 * - 接口一次返回完整列表，由左侧面板内部滚动展示；
 * - 提交/补件成功后由组合入口触发刷新。
 */
import { ref } from 'vue';

import * as whitelistApi from '@/api/modules/whitelist';
import type { WhitelistItem } from '@/api/modules/whitelist';

/** 状态映射，供组件按 status 取 label / type。 */
export const WHITELIST_STATUS_MAP = {
  0: { type: 'warning' as const, effect: 'pending' as const },
  1: { type: 'warning' as const, effect: 'pending' as const },
  2: { type: 'success' as const, effect: undefined },
  3: { type: 'danger' as const, effect: undefined },
  4: { type: 'gray' as const, effect: undefined },
} as const;

export type WhitelistStatus = 0 | 1 | 2 | 3 | 4;

export function useWhitelistList() {
  const loading = ref(false);
  const list = ref<WhitelistItem[]>([]);
  const total = ref(0);
  const role = ref<1 | 2>();
  const entityType = ref<1 | 2>();
  const status = ref<WhitelistStatus>();

  async function fetchList() {
    loading.value = true;
    try {
      const data = await whitelistApi.fetchWhitelistList({
        role: role.value,
        entity_type: entityType.value,
        status: status.value,
      });
      list.value = data ?? [];
      total.value = list.value.length;
    } finally {
      loading.value = false;
    }
  }

  async function applyFilters() {
    await fetchList();
  }

  async function refresh() {
    await fetchList();
  }

  return {
    loading,
    list,
    total,
    role,
    entityType,
    status,
    fetchList,
    applyFilters,
    refresh,
  };
}
