import { canDisableTwoFactor } from '../memberPresentation';
import { useI18n } from 'vue-i18n';
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '@/api/modules/team';
import { useTeamManagement } from './useTeamManagement';
export function useTeamPage() {
  const { t } = useI18n();
  const { members, loading, page, total, keyword, status, load, search, reset } =
    useTeamManagement();
  const visible = ref(false),
    saving = ref(false),
    options = ref<api.TeamRoleSummary[]>([]),
    draft = ref({ id: 0, name: '', email: '', role_id: undefined as number | undefined });
  async function open(row?: api.TeamMember) {
    const list: api.TeamRoleSummary[] = [];
    let page = 1;
    while (true) {
      const r = await api.getTeamRoleList({ page, per_page: 100 });
      list.push(...r.data);
      if (list.length >= r.total || !r.data.length) break;
      page++;
    }
    options.value = list;
    draft.value = row
      ? { id: row.id, name: row.name, email: row.email, role_id: row.role_id }
      : { id: 0, name: '', email: '', role_id: undefined };
    visible.value = true;
  }
  function mail(result: api.MailResult) {
    if (result.mail.status === 1) ElMessage.success(t('permissionManagement.sent'));
    else ElMessage.warning(t('permissionManagement.mailFailed'));
  }
  async function save() {
    if (saving.value) return;
    const d = draft.value;
    if (!d.name.trim() || !d.role_id || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()))
      return void ElMessage.warning(t('permissionManagement.invalidMember'));
    saving.value = true;
    try {
      if (d.id) {
        await api.changeTeamMemberRole(d.id, d.role_id);
        ElMessage.success(t('permissionManagement.updated'));
      } else
        mail(
          await api.inviteTeamMember({
            name: d.name.trim(),
            email: d.email.trim(),
            role_id: d.role_id,
          }),
        );
      visible.value = false;
      await load();
    } finally {
      saving.value = false;
    }
  }
  async function operate(command: string, row: api.TeamMember) {
    if (saving.value) return;
    if (command === 'disable2fa' && !canDisableTwoFactor(row)) return;
    if (command === 'disable2fa') {
      saving.value = true;
      try {
        await ElMessageBox.confirm(
          t('teamTwoFactor.confirm', { name: row.name }),
          t('permissionManagement.confirmTitle'),
          {
            type: 'warning',
            confirmButtonText: t('common.actions.confirm'),
            cancelButtonText: t('permissionManagement.cancel'),
            closeOnClickModal: false,
            beforeClose: async (action, instance, done) => {
              if (instance.confirmButtonLoading) return;
              if (action !== 'confirm') { done(); return; }
              instance.confirmButtonLoading = true;
              try {
                await api.disableTeamMemberTwoFactor(row.id);
                done();
              } catch {
                // The request layer displays the error; keep the dialog open for retry.
              } finally {
                instance.confirmButtonLoading = false;
              }
            },
          },
        );
        ElMessage.success(t('teamTwoFactor.success'));
        await load();
      } catch {
        // Cancellation or a list reload failure; request errors are handled globally.
      } finally {
        saving.value = false;
      }
      return;
    }
    try {
      await ElMessageBox.confirm(
        command === 'disable2fa'
          ? t('teamTwoFactor.confirm', { name: row.name })
          : command === 'remove'
            ? t('permissionManagement.removeConfirm')
            : t('permissionManagement.confirmMessage'),
        t('permissionManagement.confirmTitle'),
        {
          type: 'warning',
          confirmButtonText: t('common.actions.confirm'),
          cancelButtonText: t('permissionManagement.cancel'),
        },
      );
    } catch {
      return;
    }
    saving.value = true;
    try {
      if (command === 'remove') await api.removeTeamMember(row.id);
      if (command === 'status')
        await api.setTeamMemberStatus(row.id, row.status === 'active' ? 2 : 1);
      if (command === 'resend' && row.invitation_id)
        mail(await api.resendTeamInvitation(row.invitation_id));
      if (command === 'revoke' && row.invitation_id)
        await api.revokeTeamInvitation(row.invitation_id);
      await load();
    } finally {
      saving.value = false;
    }
  }
  onMounted(() => void load());

  return {
    members,
    loading,
    page,
    total,
    keyword,
    status,
    load,
    search,
    reset,
    visible,
    saving,
    options,
    draft,
    open,
    save,
    operate,
  };
}
