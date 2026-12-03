<template>
  <main class="forbidden-page">
    <AuthPageHeader overlay />
    <section class="forbidden-card" aria-labelledby="forbidden-title">
      <div class="forbidden-art" aria-hidden="true">
        <span class="forbidden-art__orbit" />
        <span class="forbidden-art__code">403</span>
        <span class="forbidden-art__shield"><i class="ri-shield-keyhole-line" /></span>
        <span class="forbidden-art__dot" />
      </div>
      <span class="forbidden-label">{{ t('forbiddenPage.label') }}</span>
      <h1 id="forbidden-title">{{ t('forbiddenPage.title') }}</h1>
      <p>{{ t('errorPage.forbidden') }}</p>
      <p class="forbidden-hint">{{ t('forbiddenPage.hint') }}</p>
      <el-button type="primary" size="large" @click="router.replace('/dashboard')">
        <i class="ri-home-5-line" aria-hidden="true" />{{ t('forbiddenPage.home') }}
      </el-button>
    </section>
    <span class="forbidden-footer">MTPay · {{ t('forbiddenPage.footer') }}</span>
  </main>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import AuthPageHeader from '@/components/common/AuthPageHeader.vue';
const { t } = useI18n();
const router = useRouter();
</script>
<style scoped lang="scss">
.forbidden-page {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  min-height: 100dvh;
  padding: 110px 24px 64px;
  background:
    radial-gradient(ellipse at 20% 15%, #e5f7f4 0, transparent 48%),
    radial-gradient(ellipse at 90% 85%, #e9f2ff 0, transparent 45%), #f6f9fc;
  color: #203249;
}
.forbidden-page > :deep(.auth-page-header) {
  padding-top: 24px;
}
@media (max-width: 600px) {
  .forbidden-page > :deep(.auth-page-header) { padding-top: 16px; }
}
.forbidden-card {
  width: min(560px, 100%);
  padding: 36px 40px 40px;
  border: 1px solid #fff;
  border-radius: 24px;
  text-align: center;
  background: rgb(255 255 255 / 92%);
  box-shadow: 0 20px 64px rgb(31 73 98 / 8%);
  h1 {
    margin: 14px 0 12px;
    font-size: 28px;
    font-weight: 650;
    line-height: 1.4;
  }
  p {
    margin: 0;
    color: #65768c;
    line-height: 1.8;
    font-size: 14px;
  }
  .forbidden-hint {
    margin-top: 6px;
    font-size: 13px;
    color: #8a98a9;
  }
  .el-button {
    margin-top: 28px;
    min-width: 164px;
    gap: 8px;
  }
}
.forbidden-label {
  display: inline-block;
  color: #168f93;
  background: #edf9f7;
  border-radius: 20px;
  padding: 5px 12px;
  font-size: 12px;
  letter-spacing: 1px;
}
.forbidden-art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 190px;
  margin-bottom: 12px;
  isolation: isolate;
  &__code {
    font-size: 112px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #e4eef3;
    line-height: 1;
  }
  &__orbit {
    position: absolute;
    width: 200px;
    height: 150px;
    border: 1px dashed #d5e9e8;
    border-radius: 50%;
    transform: rotate(-25deg);
    z-index: -1;
  }
  &__shield {
    position: absolute;
    display: grid;
    place-items: center;
    width: 78px;
    height: 88px;
    border-radius: 24px;
    color: #fff;
    background: linear-gradient(145deg, #29c2ad, #178db3);
    box-shadow: 0 12px 28px rgb(24 151 160 / 22%);
    transform: rotate(-8deg);
    i {
      font-size: 46px;
    }
  }
  &__dot {
    position: absolute;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #9cded6;
    right: 20%;
    top: 30px;
  }
}
.forbidden-footer {
  margin-top: 28px;
  color: #93a2b3;
  font-size: 12px;
}
@media (max-width: 600px) {
  .forbidden-page {
    padding: 100px 16px 32px;
  }
  .forbidden-card {
    padding: 24px 20px 30px;
    border-radius: 18px;
    h1 {
      font-size: 23px;
    }
  }
  .forbidden-art {
    height: 160px;
    &__code {
      font-size: 96px;
    }
  }
}
</style>
