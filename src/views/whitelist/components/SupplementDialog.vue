<template>
  <AgentDialog
    :model-value="modelValue"
    class="whitelist-supplement-dialog"
    modal-class="whitelist-supplement-overlay"
    :title="t('whitelist.supplementTitle')"
    :icon="UploadFilled"
    width="min(560px, calc(100vw - 24px))"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @close="close"
  >
    <section v-if="supplementRequirement" class="supplement-dialog__requirement">
      <strong>{{ t('whitelist.platformRequirement') }}</strong>
      <p>{{ supplementRequirement }}</p>
    </section>

    <el-form label-position="top">
      <el-form-item :label="t('whitelist.supplementFiles')" required>
        <el-upload
          v-upload-limit="fileList.length >= 5"
          v-model:file-list="fileList"
          class="supplement-dialog__upload"
          drag
          :auto-upload="false"
          :multiple="true"
          :limit="5"
          :on-exceed="handleExceed"
          accept=".pdf,.png,.jpg,.jpeg"
          @change="handleFileChange"
        >
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
          <div class="el-upload__text">
            {{ t('whitelist.dropFiles') }}<em>{{ t('whitelist.clickSelect') }}</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              {{ t('whitelist.fileLimit') }}
            </div>
          </template>
        </el-upload>
      </el-form-item>

      <el-form-item :label="t('whitelist.supplementNote')">
        <el-input
          v-model="message"
          type="textarea"
          :rows="3"
          maxlength="1000"
          show-word-limit
          :placeholder="t('whitelist.supplementPlaceholder')"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="supplement-dialog__footer">
        <div>
          <el-button @click="close">{{ t('common.actions.cancel') }}</el-button>
          <el-button type="primary" :loading="submitting || uploading" @click="submit">
            {{ t('whitelist.submitSupplement') }}
          </el-button>
        </div>
      </div>
    </template>
  </AgentDialog>
</template>

<script setup lang="ts">
/** 白名单补件弹框：只收集文件与说明，接口调用由页面级 composable 统一处理。 */
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { UploadFile, UploadFiles, UploadUserFile } from 'element-plus';
import { vUploadLimit } from '@/directives/uploadLimit';
import { UploadFilled } from '@element-plus/icons-vue';
import { useI18n } from 'vue-i18n';

import type { WhitelistFile, WhitelistItem } from '@/api/modules/whitelist';
import AgentDialog from '@/components/common/AgentDialog.vue';

const props = defineProps<{
  modelValue: boolean;
  item: WhitelistItem | null;
  supplementRequirement?: string;
  submitting?: boolean;
  uploading?: boolean;
  uploadFile: (file: File) => Promise<WhitelistFile>;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'submit', payload: { file_ids: number[]; message?: string }): void;
}>();

const fileList = ref<UploadUserFile[]>([]);
const message = ref('');
const { t } = useI18n();

function reset() {
  fileList.value = [];
  message.value = '';
}

function close() {
  emit('update:modelValue', false);
}

function handleExceed() {
  ElMessage.warning(t('whitelist.maxFiles'));
}
async function handleFileChange(file: UploadFile, files: UploadFiles) {
  fileList.value = files;
  if (!file.raw || file.status === 'success') return;
  if (file.raw.size > 10 * 1024 * 1024) {
    ElMessage.warning(t('whitelist.fileTooLarge'));
    fileList.value = fileList.value.filter((item) => item.uid !== file.uid);
    return;
  }
  try {
    file.status = 'uploading';
    file.response = await props.uploadFile(file.raw);
    file.status = 'success';
  } catch {
    file.status = 'fail';
    fileList.value = fileList.value.filter((item) => item.uid !== file.uid);
  }
}

function submit() {
  const fileIds = fileList.value
    .map((item) => (item.response as WhitelistFile | undefined)?.file_id)
    .filter((id): id is number => typeof id === 'number');
  if (!fileIds.length) {
    ElMessage.warning(t('whitelist.selectFile'));
    return;
  }
  emit('submit', { file_ids: fileIds, message: message.value.trim() || undefined });
}

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) reset();
  },
);
</script>

<style scoped lang="scss">
:global(.whitelist-supplement-dialog .el-dialog__body) {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.supplement-dialog {
  &__requirement {
    margin-bottom: 18px;
    padding: 14px 16px;
    border-radius: 9px;
    color: #8b5b0c;
    background: #fff7e8;

    strong {
      display: block;
      font-size: 13px;
      font-weight: 700;
    }
    p {
      overflow-wrap: anywhere;
      margin: 6px 0 0;
      color: #263b55;
      font-size: 13px;
      line-height: 1.6;
      white-space: pre-wrap;
    }
  }

  &__upload {
    width: 100%;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;

    > span {
      color: #7b8da2;
      font-size: 12px;
    }
  }
}

@include mobile {
  :global(.whitelist-supplement-overlay) {
    top: var(--app-viewport-top, 0px);
    bottom: auto;
    height: var(--app-viewport-height, 100dvh);
  }
  :global(.whitelist-supplement-overlay .el-overlay-dialog) {
    padding: calc(10px + env(safe-area-inset-top, 0px)) 0 calc(10px + env(safe-area-inset-bottom, 0px));
    overflow: hidden;
  }
  :global(.whitelist-supplement-dialog) {
    max-height: calc(var(--app-viewport-height, 100dvh) - 20px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    margin: 0 auto;
  }
  .supplement-dialog {
    &__footer {
      width: 100%;
      min-width: 0;
      align-items: stretch;
    }
    &__footer > div {
      display: grid;
      width: 100%;
      min-width: 0;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    &__footer :deep(.el-button) {
      min-width: 0;
      margin: 0;
    }
  }
}
</style>
