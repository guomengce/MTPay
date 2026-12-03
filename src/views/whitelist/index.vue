<template>
  <section class="whitelist-page">
    <header class="whitelist-page__heading">
      <div class="whitelist-page__title">
        <span class="whitelist-page__title-icon"><i class="ri-user-follow-line" /></span>
        <div>
          <h1>{{ t('whitelist.title') }}</h1>
        </div>
      </div>
      <el-button
        v-if="can('whitelist.create')"
        type="primary"
        :icon="Plus"
        @click="submitDialogVisible = true"
        >{{ t('whitelist.add') }}</el-button
      >
    </header>
    <section class="whitelist-page__workspace">
      <WhitelistListPanel
        :list="list"
        :total="total"
        :selected-id="selectedId"
        :loading="listLoading || actionSubmitting"
        v-model:role="role"
        v-model:entity-type="entityType"
        v-model:status="status"
        @select="selectItem"
      />
      <WhitelistDetailPanel
        :detail="detail"
        :loading="detailLoading"
        @edit="openEdit"
        @delete="deleteWhitelistItem"
        @toggle-status="toggleWhitelistStatus"
        @supplement="openSupplement"
      />
    </section>

    <SubmitDialog
      v-model="submitDialogVisible"
      :submitting="submitSubmitting"
      :uploading="submitUploading"
      :upload-file="uploadFile"
      @submit="handleSubmit"
    />

    <SubmitDialog
      v-model="editDialogVisible"
      mode="edit"
      :initial-detail="editDetail"
      :submitting="actionSubmitting"
      :uploading="submitUploading"
      :upload-file="uploadFile"
      @submit="handleEdit"
    />

    <SupplementDialog
      v-model="supplementDialogVisible"
      :item="supplementItem"
      :supplement-requirement="supplementRequirement || undefined"
      :submitting="supplementSubmitting"
      :uploading="supplementUploading"
      :upload-file="uploadFile"
      @submit="handleSupplement"
    />
  </section>
</template>

<script setup lang="ts">
import { usePermission } from '@/composables/usePermission';
const { can } = usePermission();
/**
 * 白名单页面
 * - 通过 useWhitelistManagement 串联列表 / 详情 / 提交 / 补件 / 附件；
 * - 提交/补件成功后由组合入口暴露的 refreshList / fetchDetail 刷新；
 * - 不在组件内直接调用 request 或拼接 Authorization。
 */
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Plus } from '@element-plus/icons-vue';

import type {
  EditWhitelistPayload,
  SubmitWhitelistPayload,
  WhitelistItem,
  WhitelistItemDetail,
} from '@/api/modules/whitelist';
import WhitelistListPanel from './components/WhitelistListPanel.vue';
import WhitelistDetailPanel from './components/WhitelistDetailPanel.vue';
import SubmitDialog from './components/SubmitDialog.vue';
import SupplementDialog from './components/SupplementDialog.vue';
import { useWhitelistManagement } from './composables/useWhitelistManagement';

const {
  list,
  total,
  role,
  entityType,
  status,
  listLoading,
  fetchList,
  detailLoading,
  clearDetail,
  applyFilters,
  refreshList,
  submitSubmitting,
  submitUploading,
  submitWhitelist,
  detail,
  fetchDetail,
  supplementSubmitting,
  supplementUploading,
  submitSupplement,
  uploadFile,
  actionSubmitting,
  editWhitelist,
  deleteWhitelist,
  updateWhitelistStatus,
} = useWhitelistManagement();

const router = useRouter();
const route = useRoute();
status.value = route.query.status === '0' ? 0 : undefined;
role.value = 1;
const selectedId = ref<number | null>(null);
const selectedItem = computed(
  () => list.value.find((item) => item.id === selectedId.value) ?? null,
);
const submitDialogVisible = ref(false);
const editDialogVisible = ref(false);
const editItem = ref<WhitelistItem | null>(null);
const editDetail = ref<WhitelistItemDetail | null>(null);
const supplementDialogVisible = ref(false);
const supplementItem = ref<WhitelistItem | null>(null);
const supplementRequirement = ref('');
const { t } = useI18n();

watch([role, entityType, status], async () => {
  await applyFilters();
  await synchronizeSelection();
});

async function selectItem(item: WhitelistItem) {
  selectedId.value = item.id;
  clearDetail();
  try {
    await fetchDetail(item.id);
  } catch {
    /* 请求层显示错误，保留当前选中项。 */
  }
}

async function synchronizeSelection() {
  if (selectedItem.value) {
    try {
      await fetchDetail(selectedItem.value.id);
    } catch {
      /* 请求层显示错误，详情面板保留空态。 */
    }
    return;
  }
  const nextItem = list.value[0];
  if (nextItem) {
    await selectItem(nextItem);
    return;
  }
  selectedId.value = null;
  clearDetail();
}

async function refreshSelection() {
  await refreshList();
  await synchronizeSelection();
}

async function handleSubmit(payload: { business: SubmitWhitelistPayload }) {
  try {
    const detail = await submitWhitelist(payload.business);
    ElMessage.success(t('whitelist.submitted', { number: detail.whitelist_no }));
    submitDialogVisible.value = false;
    selectedId.value = detail.id;
    await refreshSelection();
  } catch {
    /* 统一请求层已提示后端错误 */
  }
}

async function handleEdit(payload: {
  business: SubmitWhitelistPayload | Omit<EditWhitelistPayload, 'id'>;
}) {
  if (!editItem.value) return;
  try {
    await editWhitelist(editItem.value.id, payload.business as Omit<EditWhitelistPayload, 'id'>);
    ElMessage.success(t('whitelist.editSuccess'));
    editDialogVisible.value = false;
    editItem.value = null;
    editDetail.value = null;
    await refreshSelection();
  } catch {
    /* 统一请求层已提示后端错误 */
  }
}

async function openEdit(item: WhitelistItem) {
  try {
    editItem.value = item;
    editDetail.value = await fetchDetail(item.id);
    editDialogVisible.value = true;
  } catch {
    editItem.value = null;
    editDetail.value = null;
  }
}

async function toggleWhitelistStatus(item: WhitelistItem) {
  if (actionSubmitting.value || (item.status !== 2 && item.status !== 4)) return;
  const nextStatus = item.status === 4 ? 2 : 4;
  try {
    await ElMessageBox.confirm(
      t(nextStatus === 4 ? 'whitelist.disableConfirm' : 'whitelist.enableConfirm'),
      t(nextStatus === 4 ? 'whitelist.disable' : 'whitelist.enable'),
      { type: nextStatus === 4 ? 'warning' : 'info' },
    );
    await updateWhitelistStatus(item.id, nextStatus);
    ElMessage.success(t(nextStatus === 4 ? 'whitelist.disableSuccess' : 'whitelist.enableSuccess'));
    await refreshSelection();
  } catch {
    /* 用户取消或统一请求层已提示后端错误 */
  }
}

async function deleteWhitelistItem(item: WhitelistItem) {
  try {
    await ElMessageBox.confirm(t('whitelist.deleteConfirm'), t('whitelist.delete'), {
      type: 'warning',
    });
    await deleteWhitelist(item.id);
    ElMessage.success(t('whitelist.deleteSuccess'));
    await refreshSelection();
  } catch {
    /* 用户取消或统一请求层已提示后端错误 */
  }
}

async function openSupplement(item: WhitelistItem) {
  if (item.status !== 1) return;
  selectedId.value = item.id;
  supplementItem.value = item;
  supplementRequirement.value = '';
  try {
    const currentDetail = await fetchDetail(item.id);
    supplementRequirement.value =
      currentDetail.supplement_request?.trim() || currentDetail.review?.note?.trim() || '';
  } catch {
    /* 获取补件要求失败时仍允许用户上传文件，接口错误由请求层提示。 */
  } finally {
    supplementDialogVisible.value = true;
  }
}

async function handleSupplement(payload: { file_ids: number[]; message?: string }) {
  if (!supplementItem.value) return;
  try {
    await submitSupplement(supplementItem.value.id, payload.file_ids, payload.message);
    ElMessage.success(t('whitelist.supplemented'));
    supplementDialogVisible.value = false;
    supplementItem.value = null;
    supplementRequirement.value = '';
    await refreshSelection();
  } catch {
    /* 统一请求层已提示后端错误 */
  }
}

onMounted(async () => {
  await fetchList();
  const requestedId = Number(route.query.id);
  const initialItem = list.value.find((item) => item.id === requestedId) ?? list.value[0];
  if (initialItem) await selectItem(initialItem);
  if (route.query.action === 'create' && can('whitelist.create')) {
    submitDialogVisible.value = true;
    void router.replace({ name: 'Whitelist' });
  }
});
</script>

<style scoped lang="scss">
.whitelist-page {
  display: grid;
  min-width: 0;
  height: 100%;
  min-height: 0;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 20px;
  overflow: hidden;

  &__heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
  }
  &__title {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 14px;
  }
  &__title-icon {
    display: grid;
    width: 48px;
    height: 48px;
    flex: 0 0 48px;
    place-items: center;
    border-radius: 14px;
    color: #087f7f;
    background: linear-gradient(135deg, #e5f7f7, #e9f0ff);
    font-size: 24px;
  }
  h1 {
    margin: 0;
    color: #142b48;
    font-size: 26px;
    font-weight: 850;
  }
  &__title p {
    margin: 4px 0 0;
    color: #7b8da5;
    font-size: 13px;
  }
  &__heading :deep(.el-button) {
    min-height: 40px;
    border-radius: 10px;
    box-shadow: 0 6px 14px rgb(15 151 151 / 18%);
  }
  &__workspace {
    display: grid;
    min-width: 0;
    min-height: 0;
    grid-template-columns: minmax(300px, 0.92fr) minmax(0, 1.6fr);
    overflow: hidden;
    border: 1px solid #dfe8ef;
    border-radius: 18px;
    background: #fff;
    box-shadow: 0 16px 42px rgb(16 30 54 / 7%);
  }
  &__workspace :deep(.whitelist-list-panel),
  &__workspace :deep(.whitelist-detail-panel) {
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  &__workspace :deep(.whitelist-list-panel) {
    border-right: 1px solid #e6edf2;
  }
  &__workspace :deep(.whitelist-detail-panel) {
    padding: 28px 32px;
    overflow-y: auto;
  }

  @media (max-width: $narrow-max) {
    height: auto;
    min-height: 0;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    overflow: visible;
    &__heading {
      align-items: center;
      gap: 10px;
    }
    &__heading :deep(.el-button) {
      flex: 0 0 auto;
      padding-inline: 12px;
    }
    &__title {
      gap: 8px;
    }
    &__title-icon {
      width: 36px;
      height: 36px;
      flex-basis: 36px;
      font-size: 20px;
    }
    h1 {
      font-size: 22px;
      overflow-wrap: anywhere;
    }
    &__workspace {
      min-height: 0;
      grid-template-columns: 1fr;
      gap: 18px;
      overflow: visible;
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
    }
    &__workspace :deep(.whitelist-list-panel) {
      border-right: 0;
      height: auto;
      border: 1px solid #dfe8ef;
      border-radius: 16px;
      box-shadow: 0 6px 18px rgb(16 30 54 / 4%);
    }
    &__workspace :deep(.whitelist-detail-panel) {
      padding: 16px;
      overflow: hidden;
      border: 1px solid #dfe8ef;
      border-top: 3px solid #159a9a;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 6px 18px rgb(16 30 54 / 4%);
    }
  }
}
</style>
