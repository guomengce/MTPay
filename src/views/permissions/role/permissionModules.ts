import { i18n } from '@/locales';
import { ElMessage } from 'element-plus';
import { reactive } from 'vue';
import { getTeamPermissionCatalog } from '@/api/modules/team';
export const modules = reactive([
  { id: 'deposit', name: '数字货币入金', actions: [['address', '获取入金地址']] },
  { id: 'exchange', name: '兑换', actions: [['submit', '提交兑换']] },
  {
    id: 'whitelist',
    name: '白名单管理',
    actions: [
      ['create', '新增'],
      ['edit', '修改'],
      ['delete', '删除'],
      ['supplement', '提交补件'],
    ],
  },
  {
    id: 'withdrawal',
    name: '法币出金',
    actions: [
      ['submit', '提交出金'],
      ['approve', '审批团队出金'],
      ['supplement', '提交补件'],
    ],
  },
  {
    id: 'kyc',
    name: '企业认证 KYC',
    actions: [
      ['edit', '填写及修改'],
      ['submit', '正式提交'],
    ],
  },
  { id: 'records', name: '交易记录', actions: [] },
]);
export const keys = (module: (typeof modules)[number]) => [
  module.id + '.view',
  ...module.actions.map((a) => module.id + '.' + a[0]),
];
export const all: string[] = modules.flatMap(keys);
export async function loadPermissionCatalog() {
  const catalog = await getTeamPermissionCatalog();
  // The contract defines a directory object, but does not specify its nested shape.
  // Preserve its raw value for integration diagnostics; only use recognized module entries.
  const root = catalog.modules || catalog.menus || catalog;
  const entries = Array.isArray(root)
    ? root
    : Object.entries(root as Record<string, unknown>).map(([code, value]) =>
        typeof value === 'object' && value ? { code, ...value } : { code, name: value },
      );
  const normalized = entries.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== 'object') return [];
    const e = entry as Record<string, unknown>;
    const id = String(e.code || e.id || e.key || '');
    const existing = modules.find((m) => m.id === id);
    if (!existing) return [];
    const actions = e.actions;
    if (!actions) return [{ ...existing, name: String(e.name || e.label || existing.name) }];
    const pairs = Array.isArray(actions)
      ? actions.map((a) =>
          typeof a === 'string'
            ? [a, a]
            : [String(a.code || a.id || a.key), String(a.name || a.label || a.code)],
        )
      : Object.entries(actions as Record<string, unknown>).map(([code, label]) => [
          code,
          String(label),
        ]);
    return [
      {
        id,
        name: String(e.name || e.label || existing.name),
        actions: pairs.map(([code, label]) => [code!.split('.').pop()!, label!]),
      },
    ];
  });
  if (!normalized.length) {
    ElMessage.error(i18n.global.t('permissionManagement.catalogError'));
    throw new Error('Unsupported permission catalog response');
  }
  modules.splice(0, modules.length, ...normalized);
  all.splice(0, all.length, ...modules.flatMap(keys));
}
