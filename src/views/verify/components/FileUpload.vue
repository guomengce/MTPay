<template>
  <div class="verify-upload">
    <el-upload
      v-model:file-list="uploadFiles"
      drag
      list-type="picture-card"
      :class="{ 'has-file': file }"
      :auto-upload="false"
      :limit="1"
      accept=".jpg,.png,.jpeg,.pdf"
      :on-change="selectFile"
      :on-remove="removeFile"
    >
      <el-icon :size="28"><Plus /></el-icon>
      <template #file="{ file: item }">
        <img
          v-if="isImage && item.url && !previewFailed"
          class="el-upload-list__item-thumbnail"
          :src="item.url"
          :alt="item.name"
          @error="previewFailed = true"
        />
        <div v-else-if="isImage && previewFailed" class="verify-upload__error" role="status">
          <el-icon :size="30"><Picture /></el-icon>
          <strong>{{ vt('图片暂时无法显示') }}</strong>
          <span class="verify-upload__filename" :title="item.name">{{ item.name }}</span>
          <el-button type="primary" link @click.stop="removeFile">{{
            vt('移除后重新上传')
          }}</el-button>
        </div>
        <el-icon
          v-else
          class="el-upload-list__item-thumbnail"
          :class="{ 'is-loading': isImage }"
          :size="64"
          ><Loading v-if="isImage" /><Document v-else
        /></el-icon>
        <!-- 复用 Element Plus 图片卡片自带的悬浮遮罩和图标样式。 -->
        <span v-if="!previewFailed" class="el-upload-list__item-actions">
          <span
            class="el-upload-list__item-preview"
            role="button"
            :aria-label="vt('查看文件')"
            :title="vt('查看文件')"
            @click.stop="previewFile"
          >
            <el-icon><ZoomIn /></el-icon>
          </span>
          <span
            class="el-upload-list__item-delete"
            role="button"
            :aria-label="vt('删除文件')"
            :title="vt('删除文件')"
            @click.stop="removeFile"
          >
            <el-icon><Delete /></el-icon>
          </span>
        </span>
      </template>
      <template #tip>
        <el-text type="info" size="small">{{
          vt('JPG / PNG / JPEG / PDF，单个文件不超过 12MB')
        }}</el-text>
      </template>
    </el-upload>
    <el-image-viewer
      v-if="previewVisible && file && isImage"
      :url-list="[previewUrl]"
      teleported
      @close="closePreview"
    />
  </div>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
// 选择时保留本地文件用于预览，暂存或下一步时统一上传并记录后端文件 ID。
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { ElMessage, useFormItem, type UploadFile, type UploadUserFile } from 'element-plus';
import { Delete, Document, Loading, Picture, Plus, ZoomIn } from '@element-plus/icons-vue';
import { previewKycFile, uploadKycFile } from '@/api/modules/verify';
import type { ProofFile } from '../types';
import { trackKycUpload } from '../uploadQueue';

const { vt } = useVerifyText();
const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });
const file = defineModel<ProofFile | null>({ required: true });
const isImage = computed(() => /\.(jpg|jpeg|png)$/i.test(file.value?.name || ''));
const uploadFiles = ref<UploadUserFile[]>([]);
const previewVisible = ref(false);
const previewFailed = ref(false);
const remotePreviewUrl = ref('');
const pendingPreviewIds = new Set<number>();
const previewUrl = computed(() => remotePreviewUrl.value || file.value?.preview_url || '');
const { formItem } = useFormItem();

// 初始化和文件变化不触发必填校验，由“下一步”统一校验；补选文件后清除旧错误。
watch(
  [file, () => props.active],
  async ([value, active], [previous]) => {
    previewFailed.value = false;
    if (value && formItem?.validateState === 'error') formItem.clearValidate();
    if (previous?.id !== value?.id) releaseRemotePreview();
    if (!value) {
      uploadFiles.value = [];
    } else if (!uploadFiles.value.some((item) => item.name === value.name)) {
      uploadFiles.value = [
        {
          name: value.name,
          url: value.preview_url,
          status: value.id ? 'success' : 'ready',
        },
      ];
    }
    if (
      active &&
      value?.id &&
      isImage.value &&
      !value.raw &&
      !remotePreviewUrl.value &&
      !pendingPreviewIds.has(value.id)
    ) {
      const id = value.id;
      pendingPreviewIds.add(id);
      try {
        const response = await previewKycFile(id);
        if (file.value?.id !== id) return;
        remotePreviewUrl.value = URL.createObjectURL(response.data);
        uploadFiles.value = [{ name: value.name, url: remotePreviewUrl.value, status: 'success' }];
      } catch {
        if (file.value === value) previewFailed.value = true;
      } finally {
        pendingPreviewIds.delete(id);
      }
    }
  },
  { flush: 'post', immediate: true },
);

async function previewFile() {
  if (!file.value) return;
  if (file.value.preview_url || remotePreviewUrl.value) {
    if (isImage.value) previewVisible.value = true;
    else window.open(previewUrl.value, '_blank', 'noopener,noreferrer');
    return;
  }
  if (!file.value.id) return;
  const response = await previewKycFile(file.value.id);
  remotePreviewUrl.value = URL.createObjectURL(response.data);
  if (isImage.value) previewVisible.value = true;
  else {
    window.open(remotePreviewUrl.value, '_blank', 'noopener,noreferrer');
    setTimeout(releaseRemotePreview, 60_000);
  }
}

function closePreview() {
  previewVisible.value = false;
}

function releaseRemotePreview() {
  previewVisible.value = false;
  if (remotePreviewUrl.value) URL.revokeObjectURL(remotePreviewUrl.value);
  remotePreviewUrl.value = '';
}

/** 选中文件后立即上传一次；暂存和下一步只使用这里取得的文件 ID。 */
function selectFile(upload: UploadFile) {
  if (!upload.raw) return;
  if (!/\.(jpg|jpeg|png|pdf)$/i.test(upload.name)) {
    ElMessage.warning(vt('只支持 JPG、PNG、JPEG、PDF 文件'));
    rejectFile(upload);
    return;
  }
  if (upload.raw.size > 12 * 1024 * 1024) {
    ElMessage.warning(vt('单个文件不能超过 12MB'));
    rejectFile(upload);
    return;
  }
  previewVisible.value = false;
  if (file.value) URL.revokeObjectURL(file.value.preview_url);
  const selected: ProofFile = {
    raw: upload.raw,
    name: upload.name,
    preview_url: upload.url || URL.createObjectURL(upload.raw),
  };
  file.value = selected;
  upload.status = 'uploading';
  const task = uploadKycFile(upload.raw)
    .then((result) => {
      if (file.value?.raw !== upload.raw) return true;
      selected.id = result.id;
      upload.status = 'success';
      return true;
    })
    .catch(() => {
      if (file.value?.raw !== upload.raw) return true;
      URL.revokeObjectURL(selected.preview_url);
      file.value = null;
      uploadFiles.value = [];
      return false;
    });
  trackKycUpload(task);
}

/** 移除不合规的候选文件，已有合法文件仍保留。 */
function rejectFile(upload: UploadFile) {
  if (upload.url) URL.revokeObjectURL(upload.url);
  uploadFiles.value = file.value
    ? [{ name: file.value.name, url: file.value.preview_url, status: 'ready' }]
    : [];
}

function removeFile() {
  previewFailed.value = false;
  releaseRemotePreview();
  if (file.value) URL.revokeObjectURL(file.value.preview_url);
  file.value = null;
  uploadFiles.value = [];
}

onBeforeUnmount(() => {
  releaseRemotePreview();
  if (file.value) URL.revokeObjectURL(file.value.preview_url);
});
</script>

<style scoped lang="scss">
.verify-upload {
  width: 100%;
  min-width: 0;
  :deep(.el-upload--picture-card),
  :deep(.el-upload-list--picture-card),
  :deep(.el-upload-list__item) {
    width: 100%;
  }
  :deep(.el-upload--picture-card) {
    height: auto;
    border: 0;
    background: transparent;
  }
  :deep(.has-file .el-upload--picture-card) {
    display: none;
  }
}
.verify-upload__error {
  display: flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px 16px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.4;
  text-align: center;
}
.verify-upload__error strong {
  font-size: 13px;
  font-weight: 500;
}
.verify-upload__filename {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
