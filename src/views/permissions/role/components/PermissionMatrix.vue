<template>
  <div>
    <div class="section-heading divider">
      <h3>
        {{ t('permissionCatalog.title') }}
        <small>{{ t('permissionCatalog.selected', { count: permissions.length }) }}</small>
      </h3>
      <el-checkbox
        :model-value="permissions.length === all.length"
        :indeterminate="permissions.length > 0 && permissions.length < all.length"
        @change="toggleAll"
        >{{ t('permissionCatalog.selectAll') }}</el-checkbox
      >
    </div>
    <div class="matrix">
      <nav :aria-label="t('permissionCatalog.navigation')">
        <button
          type="button"
          v-for="item in modules"
          :key="item.id"
          :class="{ active: current === item.id }"
          @click="current = item.id"
        >
          <span>{{ moduleLabel(item.id, item.name) }}</span
          ><small class="module-status" :class="{ 'is-enabled': has(item.id + '.view') }">{{
            t(has(item.id + '.view') ? 'permissionCatalog.enabled' : 'permissionCatalog.disabled')
          }}</small>
        </button>
      </nav>
      <div class="actions">
        <div class="module-heading">
          <el-checkbox
            :model-value="has(current + '.view')"
            @change="(value: unknown) => toggle(current + '.view', Boolean(value))"
            >{{
              t('permissionCatalog.allow', {
                module: moduleLabel(activeModule.id, activeModule.name),
              })
            }}</el-checkbox
          >
          <el-checkbox
            :model-value="keys(activeModule).every(has)"
            :indeterminate="keys(activeModule).some(has) && !keys(activeModule).every(has)"
            @change="(value: unknown) => toggleModule(Boolean(value))"
            >{{ t('permissionCatalog.selectModule') }}</el-checkbox
          >
        </div>
        <div v-if="activeModule.actions.length" class="action-grid">
          <el-checkbox
            v-for="action in activeModule.actions"
            :key="action[0]"
            :model-value="has(current + '.' + action[0])"
            @change="(value: unknown) => toggle(current + '.' + action[0], Boolean(value))"
            >{{ actionLabel(current, action[0], action[1]) }}</el-checkbox
          >
        </div>
        <el-empty
          v-else
          class="module-empty"
          :description="t('permissionCatalog.readonly')"
          :image-size="48"
        />
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
const { t, te } = useI18n();
const moduleLabel = (id: string, fallback: string) =>
  te('permissionCatalog.modules.' + id) ? t('permissionCatalog.modules.' + id) : fallback;
const actionLabel = (module: string, code: string, fallback: string) => {
  const key = 'permissionCatalog.actions.' + module + '_' + code;
  return te(key) ? t(key) : fallback;
};
import { modules, keys, all } from '../permissionModules';
const permissions = defineModel<string[]>({ required: true });
const current = ref(modules[0]?.id || 'withdrawal');
const activeModule = computed(() => modules.find((m) => m.id === current.value)!);
const has = (key: string) => permissions.value.includes(key);
function toggle(key: string, enabled: boolean) {
  const module = key.split('.')[0];
  if (enabled) permissions.value = [...new Set([...permissions.value, key, module + '.view'])];
  else
    permissions.value = permissions.value.filter((p) =>
      key.endsWith('.view') ? !p.startsWith(module + '.') : p !== key,
    );
}
function toggleAll(value: unknown) {
  permissions.value = value ? [...all] : [];
}
function toggleModule(enabled: boolean) {
  const group = keys(activeModule.value);
  permissions.value = enabled
    ? [...new Set([...permissions.value, ...group])]
    : permissions.value.filter((p) => !group.includes(p));
}
</script>
<style scoped lang="scss">
.section-heading,
.module-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
h3 {
  margin: 0;
  font-size: 15px;
}
small {
  font-size: 12px;
  color: #8993a3;
  font-weight: 400;
  margin-left: 8px;
}
.matrix {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  border: 1px solid #e8edf2;
  border-radius: 8px;
  overflow: hidden;
}
nav {
  background: #f8fafc;
  padding: 12px;
  border-right: 1px solid #e8edf2;
}
nav button {
  white-space: nowrap;
  gap: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  border: 0;
  background: transparent;
  padding: 15px 8px;
  cursor: pointer;
  border-radius: 6px;
  color: #526174;
}
nav button.active {
  background: #e5f5f2;
  color: #168b87;
}
nav button span,
nav button small {
  flex-shrink: 0;
  white-space: nowrap;
}
nav {
  overflow-x: auto;
}
nav .module-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 0;
  padding: 2px 8px;
  border: 1px solid #d5dfec;
  border-radius: 999px;
  background: #f5f7fb;
  color: #8998af;
  font-size: 11px;
  line-height: 1.4;
}
nav .module-status.is-enabled {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}
.module-heading {
  padding-bottom: 16px;
  border-bottom: 1px solid #e8edf2;
  margin-bottom: 0;
  flex-shrink: 0;
}
.module-empty {
  flex: 1;
  padding: 16px 0;
}
.actions {
  display: flex;
  flex-direction: column;
  padding: 20px;
  min-width: 0;
}
.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 24px 0;
}
@media (max-width: 600px) {
  .matrix {
    grid-template-columns: 1fr;
  }
  nav {
    border-right: 0;
  }
  .section-heading,
  .module-heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .action-grid {
    grid-template-columns: 1fr;
  }
}
</style>
