<template>
  <div class="filter-bar">
    <el-input
      v-model="keyword"
      clearable
      :placeholder="t('permissionManagement.keyword')"
      :aria-label="t('permissionManagement.keywordLabel')"
      @keyup.enter="emit('search')"
    />
    <el-select
      v-model="status"
      clearable
      :placeholder="t('permissionManagement.all')"
      :aria-label="t('permissionManagement.memberStatus')"
    >
      <el-option :label="t('permissionManagement.all')" value="all" />
      <el-option :label="t('permissionManagement.active')" value="active" />
      <el-option :label="t('permissionManagement.paused')" value="paused" />
      <el-option :label="t('permissionManagement.pending')" value="pending" />
      <el-option :label="t('permissionManagement.expired')" value="expired" />
      <el-option :label="t('permissionManagement.revoked')" value="revoked" />
    </el-select>
    <div class="filter-actions filter-actions--compact">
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
const status = defineModel<string>('status', { required: true });
const emit = defineEmits<{ search: []; reset: [] }>();
</script>
