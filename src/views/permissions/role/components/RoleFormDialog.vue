<template>
  <AgentDialog
    v-model="visible"
    :title="
      readonly
        ? t('permissionManagement.viewRole')
        : draft.id
          ? t('permissionManagement.editRole')
          : t('permissionManagement.addRole')
    "
    width="min(920px, calc(100vw - 24px))"
    :icon="Key"
    :close-on-click-modal="false"
    ><el-form label-position="top" :disabled="readonly" @submit.prevent
      ><el-form-item :label="t('permissionManagement.roleName')" required
        ><el-input v-model="draft.name" maxlength="50" /></el-form-item
      ><el-form-item :label="t('permissionManagement.description')"
        ><el-input
          v-model="draft.description"
          type="textarea"
          maxlength="200"
          :rows="3" /></el-form-item
      ><PermissionMatrix v-model="draft.permissions" /></el-form
    ><template #footer
      ><el-button @click="visible = false">{{
        readonly ? t('permissionManagement.close') : t('permissionManagement.cancel')
      }}</el-button
      ><el-button v-if="!readonly" type="primary" @click="emit('save', draft)">{{
        t('permissionManagement.save')
      }}</el-button></template
    ></AgentDialog
  >
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
import AgentDialog from '@/components/common/AgentDialog.vue';
import { Key } from '@element-plus/icons-vue';
import type { Role } from '../types';
import PermissionMatrix from './PermissionMatrix.vue';
const visible = defineModel<boolean>({ required: true });
const draft = defineModel<Role>('draft', { required: true });
defineProps<{ readonly: boolean }>();
const emit = defineEmits<{ save: [row: Role] }>();
</script>
