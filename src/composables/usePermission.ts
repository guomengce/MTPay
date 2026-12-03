import { useAuthStore } from '@/stores/modules/auth';
export function usePermission() {
  const auth = useAuthStore();
  const canAccess = (module: string) =>
    ['overview', 'notifications', 'account'].includes(module) ||
    (module === 'team'
      ? auth.userInfo?.isOwner === true
      : auth.userInfo?.menus?.includes(module) === true);
  const can = (action: string) => auth.userInfo?.actions?.includes(action) === true;
  return { canAccess, can };
}
export function routeModule(path: string) {
  const first = path.split('/').filter(Boolean)[0] || 'dashboard';
  return (
    ({ dashboard: 'overview', permissions: 'team', verify: 'kyc' } as Record<string, string>)[
      first
    ] || first
  );
}
