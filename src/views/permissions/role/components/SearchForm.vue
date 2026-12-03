<template>
  <div class="filter-bar">
    <el-input
      v-model="keyword"
      clearable
      :placeholder="t('permissionManagement.rolePlaceholder')"
      :aria-label="t('permissionManagement.roleName')"
      @keyup.enter="emit('search')"
    />

    <div class="filter-actions">
      <el-button type="primary" @click="emit('search')">{{
        t('permissionManagement.search')
      }}</el-button
      ><el-button @click="emit('reset')">{{ t('permissionManagement.reset') }}</el-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
const keyword = defineModel<string>('keyword', { required: true });

const emit = defineEmits<{ search: []; reset: [] }>();
</script>
