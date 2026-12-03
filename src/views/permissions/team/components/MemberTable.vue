<template>
  <div class="permission-desktop-table">
    <el-table :data="rows" stripe
      ><el-table-column
        prop="name"
        :label="t('permissionManagement.name')"
        min-width="150"
      /><el-table-column
        prop="email"
        :label="t('permissionManagement.email')"
        min-width="210"
      /><el-table-column
        prop="role_name"
        :label="t('permissionManagement.roleField')"
        min-width="140"
      /><el-table-column label="2FA" width="120"
        ><template #default="{ row }"
          ><StatusBadge
            v-if="hasTwoFactorStatus(row)"
            :label="t(twoFactorEnabled(row) ? 'teamTwoFactor.enabled' : 'teamTwoFactor.disabled')"
            :type="twoFactorEnabled(row) ? 'success' : 'warning'"
          /><span v-else>—</span></template
        ></el-table-column
      ><el-table-column :label="t('permissionManagement.status')" width="120"
        ><template #default="{ row }"
          ><StatusBadge
            :label="statusLabel(row)"
            :type="statusType(row.status)" /></template></el-table-column
      ><el-table-column
        prop="invited_at"
        :label="t('permissionManagement.invitedAt')"
        min-width="180"
      /><el-table-column
        prop="joined_at"
        :label="t('permissionManagement.joinedAt')"
        min-width="180"
      /><el-table-column
        :label="t('permissionManagement.actions')"
        width="120"
        fixed="right"
        align="center"
        ><template #default="{ row }"
          ><el-dropdown v-if="row.status !== 'revoked'" trigger="click" :disabled="busy"
            ><el-button type="primary" plain size="small"
              >{{ t('permissionManagement.actions') }}<i class="ri-arrow-down-s-line" /></el-button
            ><template #dropdown
              ><el-dropdown-menu
                ><template v-if="['active', 'paused'].includes(row.status)"
                  ><el-dropdown-item :icon="EditPen" @click="emit('edit', row)">{{
                    t('permissionManagement.changeRole')
                  }}</el-dropdown-item
                  ><el-dropdown-item :icon="row.status === 'active' ? CircleClose : CircleCheck" @click="emit('operate', 'status', row)">{{
                    row.status === 'active'
                      ? t('permissionManagement.disable')
                      : t('permissionManagement.enable')
                  }}</el-dropdown-item
                  ><el-dropdown-item
                    v-if="canDisableTwoFactor(row)"
                    :icon="Lock"
                    @click="emit('operate', 'disable2fa', row)"
                    >{{
                      t('teamTwoFactor.disable')
                    }}</el-dropdown-item
                  ><el-dropdown-item :icon="Delete" divided @click="emit('operate', 'remove', row)">{{
                    t('permissionManagement.remove')
                  }}</el-dropdown-item></template
                ><template v-else-if="['pending', 'expired'].includes(row.status)"
                  ><el-dropdown-item :icon="RefreshRight" @click="emit('operate', 'resend', row)">{{
                    t('permissionManagement.resend')
                  }}</el-dropdown-item
                  ><el-dropdown-item :icon="Close" @click="emit('operate', 'revoke', row)">{{
                    t('permissionManagement.revoke')
                  }}</el-dropdown-item></template
                ></el-dropdown-menu
              ></template
            ></el-dropdown
          ><span v-else>—</span></template
        ></el-table-column
      ></el-table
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
import {EditPen, CircleClose, CircleCheck, Lock, Delete, RefreshRight, Close} from '@element-plus/icons-vue';
import { twoFactorEnabled, hasTwoFactorStatus, canDisableTwoFactor } from '../memberPresentation';
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
import { computed } from 'vue';
import ResponsiveCardList, {
  type ResponsiveCardItem,
} from '@/components/common/ResponsiveCardList.vue';
import StatusBadge, { type StatusBadgeType } from '@/components/admin/StatusBadge.vue';
const statusType = (status: string): StatusBadgeType =>
  (
    ({
      active: 'success',
      pending: 'warning',
      paused: 'danger',
      expired: 'gray',
      revoked: 'gray',
    }) as Record<string, StatusBadgeType>
  )[status] || 'gray';
import type { TeamMember } from '@/api/modules/team';
const statusLabel = (row: TeamMember) =>
  ['active', 'paused', 'pending', 'expired', 'revoked'].includes(row.status)
    ? t('permissionManagement.' + row.status)
    : t('account.unknownStatus');
const props = defineProps<{ rows: TeamMember[]; busy: boolean }>();
const emit = defineEmits<{
  edit: [row: TeamMember];
  operate: [command: string, row: TeamMember];
}>();
const cards = computed<ResponsiveCardItem[]>(() =>
  props.rows.map((row) => ({
    key: String(row.id),
    title: row.name,
    status: { label: statusLabel(row), type: statusType(row.status) },
    fields: [
      { label: t('permissionManagement.email'), value: row.email },
      { label: t('permissionManagement.roleField'), value: row.role_name },
      {
        label: '2FA',
        ...(hasTwoFactorStatus(row)
          ? {
              badge: {
                label: t(
                  twoFactorEnabled(row) ? 'teamTwoFactor.enabled' : 'teamTwoFactor.disabled',
                ),
                type: twoFactorEnabled(row) ? ('success' as const) : ('warning' as const),
              },
            }
          : { value: '—' }),
      },
      { label: t('permissionManagement.invitedAt'), value: row.invited_at },
      { label: t('permissionManagement.joinedAt'), value: row.joined_at || '—' },
    ],
    actions: ['active', 'paused'].includes(row.status)
      ? [
          {
            key: 'edit',
            label: t('permissionManagement.changeRole'),
            type: 'primary',
            plain: true,
          },
          {
            key: 'status',
            label:
              row.status === 'active'
                ? t('permissionManagement.disable')
                : t('permissionManagement.enable'),
            type: 'warning',
            plain: true,
          },
          {
            key: 'disable2fa',
            label: t('teamTwoFactor.disable'),
            type: 'warning',
            plain: true,
            visible: canDisableTwoFactor(row),
          },
          { key: 'remove', label: t('permissionManagement.remove'), type: 'danger', plain: true },
        ]
      : ['pending', 'expired'].includes(row.status)
        ? [
            {
              key: 'resend',
              label: t('permissionManagement.resend'),
              type: 'primary',
              plain: true,
            },
            { key: 'revoke', label: t('permissionManagement.revoke'), type: 'danger', plain: true },
          ]
        : [],
  })),
);
function cardAction(action: string, key: string) {
  if (props.busy) return;
  const row = props.rows.find((r) => String(r.id) === key);
  if (!row) return;
  if (action === 'edit') emit('edit', row);
  else emit('operate', action, row);
}
</script>

<style scoped lang="scss">
.permission-mobile-empty {
  display: none;
}
@include mobile {
  :deep(.responsive-card-list__actions:has(> .el-button:nth-child(4))) {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
  :deep(.responsive-card-list__actions .el-button) { padding-inline: 6px; font-size: 12px; white-space: nowrap; }
  .permission-desktop-table {
    display: none;
  }
  .permission-mobile-empty {
    display: flex;
  }
}
</style>

