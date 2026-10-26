<template>
  <main class="legal-page">
    <article v-loading="loading" class="legal-document" :aria-busy="loading">
      <h1>{{ title }}</h1>
      <div v-if="!loading && failed" class="legal-document__state" role="alert">
        <p>{{ vt('内容加载失败，请重试') }}</p>
        <el-button @click="load">{{ vt('重新加载') }}</el-button>
      </div>
      <el-empty v-else-if="!loading && !content" :description="vt('暂无内容')" />
      <div v-else class="legal-document__content" v-html="content" />
    </article>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { fetchLegalDocument, type LegalDocumentKey } from '@/api/modules/systemSettings';
import { useVerifyText } from '@/views/verify/useVerifyText';

const route = useRoute();
const { locale } = useI18n();
const { vt } = useVerifyText();
const key = computed(() => route.params.document as LegalDocumentKey);
const title = computed(() => vt(key.value === 'user_agreement' ? 'MTPay 用户协议' : '隐私政策'));
const content = ref('');
const loading = ref(false);
const failed = ref(false);
let requestVersion = 0;

// 仅保留正文排版元素，移除可执行内容、事件和外部资源。
function formatContent(source: string) {
  const parsed = new DOMParser().parseFromString(source, 'text/html');
  const allowed = new Set([
    'P',
    'BR',
    'DIV',
    'SPAN',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'UL',
    'OL',
    'LI',
    'STRONG',
    'B',
    'EM',
    'I',
    'U',
    'S',
    'BLOCKQUOTE',
    'HR',
    'TABLE',
    'THEAD',
    'TBODY',
    'TR',
    'TH',
    'TD',
    'PRE',
    'CODE',
    'A',
  ]);
  parsed
    .querySelectorAll('script,style,iframe,object,embed,svg,math,template')
    .forEach((el) => el.remove());
  for (const el of Array.from(parsed.body.querySelectorAll('*'))) {
    if (!allowed.has(el.tagName)) {
      el.replaceWith(...Array.from(el.childNodes));
      continue;
    }
    const href = el.tagName === 'A' ? el.getAttribute('href') : null;
    for (const attr of Array.from(el.attributes)) el.removeAttribute(attr.name);
    if (href && /^(https?:\/\/|mailto:)/i.test(href)) {
      el.setAttribute('href', href);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  }
  return parsed.body.textContent?.trim() ? parsed.body.innerHTML : '';
}

async function load() {
  const version = ++requestVersion;
  const documentKey = key.value;
  loading.value = true;
  failed.value = false;
  content.value = '';
  try {
    const settings = await fetchLegalDocument(documentKey);
    if (version === requestVersion) content.value = formatContent(settings[documentKey] ?? '');
  } catch {
    if (version === requestVersion) failed.value = true;
  } finally {
    if (version === requestVersion) loading.value = false;
  }
}

watch([key, locale], load, { immediate: true });
watch(
  title,
  (value) => {
    document.title = `${value} | MTPay`;
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.legal-page {
  min-height: 100vh;
  padding: 40px 24px;
  background: #f5f7fa;
}
.legal-document {
  max-width: 900px;
  min-height: 300px;
  margin: 0 auto;
  padding: 40px;
  border-radius: 12px;
  background: #fff;
  color: var(--el-text-color-primary);
  h1 {
    margin: 0 0 28px;
    font-size: 26px;
    line-height: 1.4;
  }
}
.legal-document__content {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  line-height: 1.8;
  :deep(table) {
    display: block;
    max-width: 100%;
    overflow-x: auto;
    border-collapse: collapse;
  }
  :deep(th),
  :deep(td) {
    padding: 8px;
    border: 1px solid var(--el-border-color);
  }
  :deep(pre) {
    white-space: pre-wrap;
  }
  :deep(a) {
    color: var(--el-color-primary);
  }
}
.legal-document__state {
  text-align: center;
}
@include mobile {
  .legal-page {
    padding: 16px 12px;
  }
  .legal-document {
    padding: 24px 16px;
    h1 {
      font-size: 22px;
    }
  }
}
</style>
