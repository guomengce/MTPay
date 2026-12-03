<template>
  <el-card class="management-card" shadow="never" v-loading="loading"
    ><div class="toolbar">
      <h3>
        {{ t('permissionManagement.roles') }}
        <small>{{ t('permissionManagement.total', { count: total }) }}</small>
      </h3>
      <el-button type="primary" @click="open()"
        >＋ {{ t('permissionManagement.addRole') }}</el-button
      >
    </div>
    <RoleTable :rows="roles" @edit="(r) => open(r)" @delete="remove" /><el-pagination
      v-model:current-page="page"
      :page-size="20"
      :total="total"
      background
      layout="total, prev, pager, next"
      class="app-pagination management-pager"
      @current-change="load" /><RoleFormDialog
      v-model="visible"
      v-model:draft="draft"
      :readonly="readonly || saving"
      @save="save"
  /></el-card>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
import RoleTable from './components/RoleTable.vue';
import RoleFormDialog from './components/RoleFormDialog.vue';
import { useRolePage } from './composables/useRolePage';
const { roles, loading, page, total, load, visible, readonly, saving, draft, open, save, remove } =
  useRolePage();
</script>
<style scoped lang="scss">
@use '../list.scss';
.toolbar { margin-top: 0; }
</style>
