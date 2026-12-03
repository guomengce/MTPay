<template>
  <main class="activate-page">
    <AuthPageHeader overlay />
    <div class="activate-page__glow activate-page__glow--one" />
    <div class="activate-page__glow activate-page__glow--two" />
    <section class="activate-card">
      <div class="activate-card__heading">
        <span class="activate-card__shield"
          ><el-icon><User /></el-icon
        ></span>
        <h1>{{ t('invite.title') }}</h1>
        <dl v-if="invitation" class="invitation-context">
          <div>
            <dt>{{ t('invite.companyLabel') }}</dt>
            <dd>{{ invitation.company_name }}</dd>
          </div>
          <div>
            <dt>{{ t('invite.roleLabel') }}</dt>
            <dd>{{ invitation.role_name }}</dd>
          </div>
        </dl>
      </div>
      <el-alert v-if="stateMessage" :title="stateMessage" :closable="false" type="info" />
      <el-form
        v-if="invitation?.can_accept"
        v-loading="loading"
        ref="formRef"
        :model="form"
        :rules="rules"
        :validate-on-rule-change="false"
        label-position="top"
        @submit.prevent="submit"
      >
        <el-form-item :label="t('invite.email')" prop="email"
          ><el-input
            v-model="form.email"
            type="email"
            readonly
            autocomplete="email"
            :prefix-icon="Message"
            :placeholder="t('invite.emailPlaceholder')"
            maxlength="254"
        /></el-form-item>
        <el-form-item :label="t('invite.code')" prop="code"
          ><el-input
            v-model="form.code"
            :validate-event="false"
            @input="formRef?.clearValidate('code')"
            autocomplete="one-time-code"
            :prefix-icon="Key"
            :placeholder="t('invite.codePlaceholder')"
            maxlength="6"
            inputmode="numeric"
            ><template #append
              ><el-button
                text
                type="primary"
                class="email-code-button"
                native-type="button"
                @mousedown.prevent
                :loading="sending"
                :disabled="remaining > 0 || submitting"
                @click="sendCode"
                >{{
                  remaining > 0
                    ? t('withdrawalSecurity.resendAfter', { seconds: remaining })
                    : t('invite.sendCode')
                }}</el-button
              ></template
            ></el-input
          ></el-form-item
        >
        <el-form-item :label="t('publicAuth.password')" prop="password"
          ><el-input
            v-model="form.password"
            type="password"
            show-password
            autocomplete="new-password"
            :prefix-icon="Lock"
            :placeholder="t('publicAuth.passwordPlaceholder')"
            maxlength="20"
        /></el-form-item>
        <div class="activate-card__rules">
          <span :class="{ passed: checks.length }">{{ t('publicAuth.passwordLength') }}</span
          ><span :class="{ passed: checks.upper }">{{ t('publicAuth.uppercase') }}</span
          ><span :class="{ passed: checks.lower }">{{ t('publicAuth.lowercase') }}</span
          ><span :class="{ passed: checks.number }">{{ t('publicAuth.number') }}</span>
        </div>
        <el-form-item :label="t('publicAuth.confirmPassword')" prop="password_confirmation"
          ><el-input
            v-model="form.password_confirmation"
            type="password"
            show-password
            autocomplete="new-password"
            :prefix-icon="Lock" /></el-form-item
        ><el-button
          :loading="submitting"
          class="activate-card__submit"
          type="primary"
          native-type="submit"
          >{{ t('invite.register') }}</el-button
        > </el-form
      ><el-button class="invite-login" link type="primary" @click="router.push('/login')">{{
        t('publicAuth.backToLoginPage')
      }}</el-button>
    </section>
  </main>
</template>
<script setup lang="ts">
import { User, Message, Key, Lock } from '@element-plus/icons-vue';
import AuthPageHeader from '@/components/common/AuthPageHeader.vue';
import { useInvitation } from './composables/useInvitation';
const {
  router,
  t,
  formRef,
  form,
  checks,
  rules,
  invitation,
  loading,
  sending,
  submitting,
  remaining,
  stateMessage,
  sendCode,
  submit,
} = useInvitation();
</script>
<style scoped lang="scss">
@use '@/styles/auth-layout.scss' as authLayout;
.invite-login {
  display: flex;
  margin: 18px auto 0;
}

.activate-page {
  position: relative;
  display: grid;
  min-height: 100vh;
  overflow: hidden;
  place-items: center;
  padding: calc(clamp(32px, 7.8vh, 78px) + 88px) 20px 40px;
  background: linear-gradient(145deg, #eaf8fb 0%, #f7fbff 46%, #e8f2ff 100%);
  &::before {
    position: absolute;
    inset: 0;
    opacity: 0.48;
    content: '';
    background-image: radial-gradient(circle, #8ab9d8 1px, transparent 1px);
    background-size: 24px 24px;
    mask-image: radial-gradient(circle at center, #000, transparent 72%);
  }
  &__glow {
    position: absolute;
    width: 420px;
    height: 420px;
    border-radius: 50%;
    filter: blur(70px);
    opacity: 0.25;
  }
  &__glow--one {
    top: -180px;
    left: -100px;
    background: #28d7c7;
  }
  &__glow--two {
    right: -140px;
    bottom: -200px;
    background: #499cf2;
  }
}

.activate-card {
  position: relative;
  z-index: 1;
  width: min(520px, 100%);
  padding: 34px 40px 28px;
  border: 1px solid rgb(255 255 255 / 80%);
  border-radius: 22px;
  background: rgb(255 255 255 / 96%);
  box-shadow: 0 28px 80px rgb(36 91 127 / 16%);
  backdrop-filter: blur(18px);
  &__heading {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 20px;
  }
  &__shield {
    display: grid;
    width: 50px;
    height: 50px;
    flex: none;
    place-items: center;
    border-radius: 14px;
    color: #079d92;
    background: #e7faf7;
    font-size: 23px;
  }
  h1 {
    margin: 0;
    color: #071b38;
    font-size: 27px;
  }
  &__heading p {
    margin: 5px 0 0;
    color: #718197;
    font-size: 13px;
  }
  &__notice {
    margin-bottom: 22px;
  }
  &__rules {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin: -8px 0 20px;
  }
  &__rules span {
    padding: 4px 8px;
    border-radius: 999px;
    color: #8996a8;
    background: #f0f3f7;
    font-size: 11px;
    font-weight: 700;
  }
  &__rules span.passed {
    color: #058b68;
    background: #e1f7ed;
  }
  &__submit {
    width: 100%;
    margin-top: 6px;
  }
  &__result {
    display: flex;
    align-items: center;
    flex-direction: column;
    padding: 18px 0 28px;
    text-align: center;
  }
  &__result p {
    max-width: 390px;
    margin: 12px 0 22px;
    color: #718197;
    line-height: 1.7;
  }
  &__success,
  &__invalid {
    display: grid;
    width: 76px;
    height: 76px;
    margin-bottom: 20px;
    place-items: center;
    border-radius: 50%;
    font-size: 42px;
  }
  &__success {
    color: #08a77c;
    background: #e0f8ef;
  }
  &__invalid {
    color: #df8931;
    background: #fff1df;
  }
  &__account {
    display: grid;
    width: 100%;
    gap: 6px;
    margin-bottom: 22px;
    padding: 14px;
    border-radius: 10px;
    background: #f5f8fb;
  }
  &__account small {
    color: #8794a6;
  }
  &__account strong {
    color: #15253b;
  }
  &__footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin-top: 28px;
    padding-top: 21px;
    border-top: 1px solid #edf1f5;
    color: #8391a4;
    font-size: 12px;
  }
  &__footer .el-icon {
    color: #0aa899;
  }
}
@include mobile {
  .activate-page {
    padding: 120px 16px 24px;
  }
  .activate-card {
    padding: 26px 21px 22px;
    border-radius: 18px;
  }
  .activate-card h1 {
    font-size: 23px;
  }
}

.activate-page {
  @include authLayout.mobile-page;
}
.activate-card {
  @include authLayout.mobile-card;
}
@include mobile {
  .activate-page {
    padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  }
}
.activate-card__heading {
  flex-wrap: wrap;
}
.activate-card__heading h1 {
  flex-shrink: 0;
}
.invitation-context {
  display: grid;
  gap: 5px;
  margin: 0 0 0 auto;
  padding-left: 12px;
  border-left: 1px solid #e4ebef;
  max-width: 48%;
  min-width: 0;
}
.invitation-context div {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
}
.invitation-context dt {
  flex-shrink: 0;
  color: #8993a3;
}
.invitation-context dd {
  margin: 0;
  color: #42536a;
  font-weight: 500;
  overflow-wrap: anywhere;
}
@media (max-width: 420px) {
  .invitation-context {
    flex-basis: 100%;
    max-width: 100%;
    margin-left: 0;
    padding: 10px 12px;
    border: 0;
    border-radius: 8px;
    background: #f5f9fb;
  }
}
</style>
