<template>
  <el-card class="management-card" shadow="never" v-loading="loading"
    ><SearchForm
      v-model:keyword="keyword"
      v-model:status="status"
      @search="search"
      @reset="reset"
    />
    <div class="toolbar">
      <h3>
        {{ t('permissionManagement.members') }}
        <small>{{ t('permissionManagement.total', { count: total }) }}</small>
      </h3>
      <el-button type="primary" @click="open()"
        >＋ {{ t('permissionManagement.invite') }}</el-button
      >
    </div>
    <MemberTable :rows="members" :busy="saving" @edit="open" @operate="operate" /><el-pagination
      v-model:current-page="page"
      :page-size="20"
      :total="total"
      background
      layout="total, prev, pager, next"
      class="app-pagination management-pager"
      @current-change="load"
    /><el-dialog
      v-model="visible"
      :title="draft.id ? t('permissionManagement.changeRole') : t('permissionManagement.invite')"
      width="min(560px, 95vw)"
      :close-on-click-modal="false"
      ><el-form label-position="top" :disabled="saving"
        ><el-form-item :label="t('permissionManagement.name')" required
          ><el-input v-model="draft.name" :disabled="!!draft.id" maxlength="100" /></el-form-item
        ><el-form-item :label="t('permissionManagement.email')" required
          ><el-input v-model="draft.email" :disabled="!!draft.id" maxlength="191" /></el-form-item
        ><el-form-item :label="t('permissionManagement.roleField')" required
          ><el-select
            v-model="draft.role_id"
            :placeholder="t('permissionManagement.selectRole')"
            style="width: 100%"
            ><el-option
              v-for="r in options"
              :key="r.id"
              :label="r.name"
              :value="r.id" /></el-select></el-form-item></el-form
      ><template #footer
        ><el-button @click="visible = false">{{ t('permissionManagement.cancel') }}</el-button
        ><el-button type="primary" :loading="saving" @click="save">{{
          draft.id ? t('permissionManagement.save') : t('permissionManagement.sendInvite')
        }}</el-button></template
      ></el-dialog
    ></el-card
  >
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
import SearchForm from './components/SearchForm.vue';
import MemberTable from './components/MemberTable.vue';
import { useTeamPage } from './composables/useTeamPage';
const {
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
} = useTeamPage();
</script>
<style scoped lang="scss">
@use '../list.scss';
</style>
