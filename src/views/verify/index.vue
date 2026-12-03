<template>
  <section class="verify-page">
    <AdminHero :title="t('verify.title')" icon="ri-shield-check-line"></AdminHero>

    <div
      v-loading="initializing"
      class="verify-workspace"
      :class="{ 'verify-workspace--result': step === 8 }"
    >
      <el-card
        v-if="step < 8"
        class="verify-sidebar"
        :class="{ 'is-mobile-open': mobileStepsOpen }"
        shadow="never"
      >
        <div class="verify-sidebar__heading">
          <strong>{{ vt('认证进度') }}</strong>
          <span>{{ vtf('第 {step} / {total} 步', { step, total: titles.length }) }}</span>
        </div>
        <div class="verify-sidebar__mobile">
          <span
            >{{ vtf('第 {step} / {total} 步', { step, total: titles.length }) }} ·
            {{ sidebarTitles[step - 1] }}</span
          >
          <button
            v-if="form.account.registration_country"
            type="button"
            class="verify-sidebar__toggle"
            :aria-expanded="mobileStepsOpen"
            aria-controls="verify-progress-list"
            @click="mobileStepsOpen = !mobileStepsOpen"
          >
            {{ vt(mobileStepsOpen ? '收起' : '查看步骤') }}
            <i
              :class="mobileStepsOpen ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'"
              aria-hidden="true"
            />
          </button>
        </div>
        <div class="verify-sidebar__mobile-bar" aria-hidden="true">
          <span :style="{ width: `${(step / titles.length) * 100}%` }" />
        </div>
        <ol id="verify-progress-list" class="verify-progress">
          <li
            v-for="(title, index) in visibleTitles"
            :key="title"
            class="verify-progress__item"
            :class="{
              'is-current': index + 1 === step,
              'is-verified': validatedSteps.includes(index + 1),
            }"
          >
            <button
              type="button"
              class="verify-progress__button"
              :disabled="initializing || checking || !validatedSteps.includes(index + 1)"
              :aria-current="index + 1 === step ? 'step' : undefined"
              @click="goToVerifiedStep(index + 1)"
            >
              <span class="verify-progress__icon" aria-hidden="true">
                <i
                  v-if="index + 1 !== step && validatedSteps.includes(index + 1)"
                  class="ri-check-line"
                />
                <template v-else>{{ index + 1 }}</template>
              </span>
              <span class="verify-progress__title">{{ title }}</span>
              <span class="verify-progress__status">{{
                index + 1 === step
                  ? vt('验证中')
                  : validatedSteps.includes(index + 1)
                    ? vt('已验证')
                    : vt('未认证')
              }}</span>
            </button>
          </li>
        </ol>
      </el-card>

      <div ref="contentRef">
        <el-card
          v-if="step < 8"
          class="verify-main-card"
          :class="{ 'verify-main-card--account': step === 1 }"
          shadow="never"
        >
          <template v-if="step !== 1" #header>
            <strong>{{ step }}. {{ titles[step - 1] }}</strong>
          </template>
          <!-- v-show 保持各步表单挂载，返回上一步时不会丢失填写内容。 -->
          <Step1Account v-show="step === 1" ref="accountRef" v-model="form.account" />
          <Step2Company v-show="step === 2" ref="companyRef" v-model="form.company" />
          <Step3Files
            :active="step === 3"
            v-show="step === 3"
            ref="filesRef"
            v-model="form.files"
          />
          <Step4Address
            :active="step === 4"
            v-show="step === 4"
            ref="addressRef"
            v-model="form.address"
          />
          <Step5Owner
            :active="step === 5"
            v-show="step === 5"
            ref="ownersRef"
            v-model="form.owners"
          />
          <Step6Business v-show="step === 6" ref="businessRef" v-model="form.business" />
          <Step7Survey
            :active="step === 7"
            v-show="step === 7"
            ref="surveyRef"
            v-model="form.survey"
          />
          <template v-if="step < 8" #footer>
            <el-space wrap>
              <!-- <el-button v-if="step > 1" :disabled="checking" @click="goTo(step - 1)">{{
                vt('上一步')
              }}</el-button> -->
              <el-button
                v-if="can('kyc.submit') && step === 7"
                type="primary"
                :loading="activeAction === 'submit'"
                :disabled="checking"
                @click="submit"
                >{{ vt('提交认证申请') }}</el-button
              >
              <el-button
                v-if="can('kyc.edit') && step !== 7"
                type="primary"
                :loading="activeAction === 'next'"
                :disabled="checking"
                @click="next"
                >{{ vt(step === 1 ? '开始认证' : '下一步') }}</el-button
              >
              <el-button
                v-if="can('kyc.edit')"
                :loading="activeAction === 'save'"
                :disabled="checking"
                @click="saveDraft"
                >{{ vt('暂存') }}</el-button
              >
            </el-space>
          </template>
        </el-card>
        <Step8Result
          v-else
          :status="resultStatus"
          :history="submissionHistory"
          :rejection-reason="rejectionReason"
          @revise="restartVerification"
        />
      </div>
    </div>

    <AuthDialog v-model="authVisible" @confirm="authorize" />
    <OwnerNotice v-model="ownerNoticeVisible" />
  </section>
</template>

<script setup lang="ts">
import { usePermission } from '@/composables/usePermission';
const { can } = usePermission();
import { useVerifyText } from './useVerifyText';
// 页面只管理各步数据和步骤切换；字段、选项及校验在对应步骤组件内。
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';
import {
  fetchKycInfo,
  fetchKycSubmission,
  saveKycDraft as saveKycDraftRequest,
  submitKyc,
} from '@/api/modules/verify';
import AdminHero from '@/components/admin/AdminHero.vue';
import type { StepForm, VerifyForm } from './types';
import Step1Account from './components/Step1Account.vue';
import Step2Company from './components/Step2Company.vue';
import Step3Files from './components/Step3Files.vue';
import Step4Address from './components/Step4Address.vue';
import Step5Owner from './components/Step5Owner.vue';
import Step6Business from './components/Step6Business.vue';
import Step7Survey from './components/Step7Survey.vue';
import Step8Result from './components/Step8Result.vue';
import AuthDialog from './components/AuthDialog.vue';
import OwnerNotice from './components/OwnerNotice.vue';
import {
  buildKycDraftChanges,
  buildKycDraftPayload,
  hydrateKycForm,
  waitForKycFileUploads,
} from './payload';
import type { SaveKycDraftPayload } from '@/api/modules/verify';
let savedDraft: SaveKycDraftPayload | null = null;

const { vt, vtf } = useVerifyText();
const { t, locale } = useI18n();
const titles = computed(() =>
  [
    '账户类型和国家/地区',
    '企业基础信息',
    '企业注册证明',
    '企业地址信息',
    '实际受益人信息',
    '企业背景信息',
    '业务调查问卷',
  ].map(vt),
);
const sidebarTitles = computed(() =>
  locale.value.startsWith('en')
    ? [
        'Account Setup',
        'Company Details',
        'Registration Documents',
        'Business Address',
        'Beneficial Owners',
        'Business Profile',
        'Questionnaire',
      ]
    : titles.value,
);
const visibleTitles = computed(() =>
  form.account.registration_country ? sidebarTitles.value : sidebarTitles.value.slice(0, 1),
);
const step = ref(1);
const mobileStepsOpen = ref(false);
const validatedSteps = ref<number[]>([]);
const activeAction = ref<'next' | 'save' | 'submit' | null>(null);
const checking = computed(() => activeAction.value !== null);
const initializing = ref(true);
const resultStatus = ref<'unsubmitted' | 'submitted' | 'approved' | 'rejected'>('unsubmitted');
const submissionHistory = ref<Record<string, unknown>[]>([]);
const rejectionReason = ref('');
const authVisible = ref(false);
const advanceAfterAuthorization = ref(false);
const ownerNoticeVisible = ref(false);
const ownerNoticeShown = ref(false);
const contentRef = ref<HTMLElement>();

const accountRef = ref<StepForm>();
const companyRef = ref<StepForm>();
const filesRef = ref<StepForm>();
const addressRef = ref<StepForm>();
const ownersRef = ref<StepForm>();
const businessRef = ref<StepForm>();
const surveyRef = ref<StepForm>();
const stepForms = [accountRef, companyRef, filesRef, addressRef, ownersRef, businessRef, surveyRef];

// 这份数据只保留在当前页面；真实暂存、上传、提交等待 verify.ts 接口。
const form = reactive<VerifyForm>({
  account: { registration_country: '' },
  company: {
    company_name: '',
    company_type: '',
    registration_no: '',
    registration_date: '',
    address: '',
    industry: '',
    business_scope: '',
    fund_source: '',
    other_fund_source: '',
    website: '',
  },
  files: {
    long_term: false,
    expiry_date: '',
    effective_date: '',
    certificate: null,
    business_certificate: null,
    annual_return: null,
    articles: null,
    standing: null,
    directors: null,
    ownership: null,
    other: null,
  },
  address: { country: '', address: '', proof: null, proof_type: '' },
  owners: [
    {
      key: 1,
      given_name: '',
      surname: '',
      owner_type: '',
      nationality: '',
      document_type: '',
      share_percent: null,
      document_no: '',
      long_term: false,
      expiry_date: '',
      document_front: null,
      document_back: null,
      residence_country: '',
      residence_address: '',
    },
  ],
  business: {
    country: '',
    customer_source: '',
    platform_name: '',
    products: [],
    api_enabled: null,
    api_type: '',
    counterparties: '',
    monthly_volume: '',
  },
  survey: {
    customer_type: '',
    business_description: '',
    employee_count: '',
    contact: '',
    initial_wealth: '',
    ongoing_income: '',
    expected_funds: '',
    annual_income: '',
    purpose: '',
    ownership_proof: null,
    shopping_proof: null,
  },
  authorized: false,
});

onMounted(async () => {
  try {
    const info = await fetchKycInfo();
    if (!info || typeof info !== 'object') return;
    hydrateKycForm(form, info);
    savedDraft = JSON.parse(
      JSON.stringify(buildKycDraftPayload(form, Number(info.current_step) || 1)),
    );
    submissionHistory.value = Array.isArray(info.history)
      ? (info.history as Record<string, unknown>[])
      : [];
    const latestSubmission = info.latest_submission || submissionHistory.value[0];
    rejectionReason.value = String(
      latestSubmission?.rejection_reason || info.rejection_reason || '',
    );
    const savedStep = Math.min(7, Math.max(1, Number(info.current_step) || 1));
    const status = Number(info.status);
    const latestSubmissionId = Number(latestSubmission?.id || latestSubmission?.submission_id);
    if (status === 3 && !rejectionReason.value && latestSubmissionId) {
      try {
        const rejectedSubmission = await fetchKycSubmission(latestSubmissionId);
        rejectionReason.value = rejectedSubmission.rejection_reason || '';
      } catch {
        // 审核原因暂时取不到时，仍可进入结果页查看已有资料。
      }
    }
    if (status === 1 || status === 2 || status === 3) {
      step.value = 8;
      resultStatus.value = status === 2 ? 'approved' : status === 3 ? 'rejected' : 'submitted';
      validatedSteps.value = [1, 2, 3, 4, 5, 6, 7];
    } else {
      step.value = savedStep;
      validatedSteps.value = Array.from({ length: savedStep - 1 }, (_, index) => index + 1);
    }
    form.authorized = savedStep > 1;
  } finally {
    initializing.value = false;
  }
});

/** 重新完善申请时保留资料，从第一步逐步重新验证。 */
async function restartVerification() {
  validatedSteps.value = [];
  await goTo(1);
}

/** 侧边栏回退后清除后续步骤的验证状态，后续步骤须通过“下一步”进入。 */
async function goToVerifiedStep(target: number) {
  if (initializing.value || checking.value || !validatedSteps.value.includes(target)) return;
  if (target < step.value) {
    validatedSteps.value = validatedSteps.value.filter((value) => value <= target);
  }
  await goTo(target);
}

/** 切换时保留表单数据；首次进入受益人步骤显示填写规则。 */
async function goTo(target: number) {
  step.value = target;
  mobileStepsOpen.value = false;
  if (target === 5 && !ownerNoticeShown.value) {
    ownerNoticeShown.value = true;
    ownerNoticeVisible.value = true;
  }
  await nextTick();
  contentRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function persistDraft(currentStep: number) {
  await waitForKycFileUploads(form);
  const current = buildKycDraftPayload(form, currentStep);
  await saveKycDraftRequest(buildKycDraftChanges(current, savedDraft));
  savedDraft = JSON.parse(JSON.stringify(current));
}

/** 暂存允许资料不完整，不执行表单校验。 */
async function saveDraft() {
  if (checking.value) return;
  activeAction.value = 'save';
  try {
    await persistDraft(step.value);
    ElMessage.success(vt('资料已暂存，可稍后继续'));
  } finally {
    activeAction.value = null;
  }
}

/** 下一步校验当前步骤，保存成功后再进入下一步。 */
async function next() {
  if (checking.value) return;
  activeAction.value = 'next';
  try {
    if (!(await stepForms[step.value - 1]?.value?.validate())) {
      validatedSteps.value = validatedSteps.value.filter((value) => value !== step.value);
      ElMessage.warning(vt('请完善必填信息后继续。'));
      return;
    }
    if (step.value === 1) {
      advanceAfterAuthorization.value = true;
      authVisible.value = true;
      return;
    }
    await persistDraft(step.value + 1);
    if (!validatedSteps.value.includes(step.value)) validatedSteps.value.push(step.value);
    await goTo(step.value + 1);
  } finally {
    activeAction.value = null;
  }
}

async function authorize() {
  form.authorized = true;
  // 入页提示只确认授权；由第一步“下一步”触发时才继续保存并跳转。
  if (!advanceAfterAuthorization.value) return;
  advanceAfterAuthorization.value = false;
  activeAction.value = 'next';
  try {
    await persistDraft(2);
    if (!validatedSteps.value.includes(1)) validatedSteps.value.push(1);
    await goTo(2);
  } finally {
    activeAction.value = null;
  }
}

/** 第7步提交前完整校验，先保存最新资料，再正式提交服务器草稿。 */
async function submit() {
  if (checking.value) return;
  activeAction.value = 'submit';
  try {
    if (!form.authorized) {
      await goTo(1);
      ElMessage.warning(vt('请先选择企业账户并完成授权。'));
      return;
    }
    for (let index = 0; index < 7; index++) {
      if (!(await stepForms[index].value?.validate())) {
        validatedSteps.value = validatedSteps.value.filter((value) => value !== index + 1);
        await goTo(index + 1);
        ElMessage.warning(vt('请完善必填信息后继续。'));
        return;
      }
      if (!validatedSteps.value.includes(index + 1)) validatedSteps.value.push(index + 1);
    }
    await persistDraft(7);
    const submission = await submitKyc();
    if (submission?.id) {
      submissionHistory.value = [
        submission as unknown as Record<string, unknown>,
        ...submissionHistory.value.filter(
          (item) => Number(item.id || item.submission_id) !== submission.id,
        ),
      ];
    }
    resultStatus.value = 'submitted';
    rejectionReason.value = '';
    ElMessage.success(vt('资料已提交，请等待审核。'));
    await goTo(8);
  } finally {
    activeAction.value = null;
  }
}
</script>

<style scoped lang="scss">
.verify-page {
  display: grid;
  gap: 24px;
  min-width: 0;
}
.verify-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
.verify-workspace.verify-workspace--result {
  grid-template-columns: minmax(0, 1fr);
}
.verify-workspace > div {
  min-width: 0;
}
.verify-sidebar {
  position: sticky;
  top: 24px;
  z-index: 1;
  max-height: calc(100vh - var(--portal-header-height) - 48px);
  overflow-y: auto;
  border-color: var(--portal-border);
  border-radius: 12px;
}
.verify-sidebar__heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 15px;
  color: var(--portal-text);
}
.verify-sidebar__heading strong {
  display: block;
  font-size: 20px;
}
.verify-sidebar__heading small {
  display: block;
  margin-top: 2px;
  color: var(--portal-text-secondary);
}
.verify-sidebar__heading span {
  color: var(--el-color-primary);
  font-size: 14px;
  font-weight: 700;
}
.verify-sidebar__mobile,
.verify-sidebar__mobile-bar {
  display: none;
}
.verify-progress {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.verify-progress__item {
  --step-icon-size: 30px;
  --step-icon-inset: 7px;
  position: relative;
  min-width: 0;
}
.verify-progress__item:not(:last-child)::after {
  position: absolute;
  z-index: 0;
  top: 43px;
  bottom: -23px;
  left: calc(var(--step-icon-inset) + var(--step-icon-size) / 2);
  width: 2px;
  transform: translateX(-50%);
  background: var(--app-border);
  content: '';
}
.verify-progress__item.is-verified:not(:last-child)::after {
  background: var(--el-color-primary);
}
.verify-progress__button {
  position: relative;
  z-index: 1;
  display: grid;
  width: 100%;
  min-height: 56px;
  grid-template-columns: var(--step-icon-size) minmax(0, 1fr) max-content;
  align-items: center;
  gap: 8px;
  padding: 8px calc(var(--step-icon-inset) - 1px);
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--portal-text-secondary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.verify-progress__button:disabled {
  cursor: default;
}
.verify-progress__button:not(:disabled):hover {
  background: var(--el-color-primary-light-9);
}
.verify-progress__button:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}
.verify-progress__icon {
  display: grid;
  box-sizing: border-box;
  width: var(--step-icon-size);
  height: var(--step-icon-size);
  place-items: center;
  border: 1px solid #aeb9c7;
  border-radius: 50%;
  background: #fff;
  font-size: 14px;
  font-weight: 700;
  line-height: 2;
}
.verify-progress__title {
  min-width: 0;
  font-size: 14px;
  line-height: 1.4;
}
.verify-progress__status {
  white-space: nowrap;
  color: var(--portal-text-secondary);
  font-size: 12px;
  line-height: 1.4;
  text-align: center;
}
.verify-progress__item.is-current .verify-progress__button {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}
.verify-progress__item.is-current .verify-progress__icon,
.verify-progress__item.is-verified .verify-progress__icon {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary);
  color: #fff;
}
.verify-progress__item.is-current .verify-progress__title,
.verify-progress__item.is-verified .verify-progress__title {
  color: var(--el-color-primary-dark-2);
  font-size: 15px;
  font-weight: 700;
}
.verify-progress__item.is-current .verify-progress__status,
.verify-progress__item.is-verified .verify-progress__status {
  color: var(--el-color-primary);
  font-weight: 700;
}
.verify-main-card {
  border-color: var(--portal-border);
  border-radius: 10px;
  box-shadow: 0 4px 16px rgb(8 37 81 / 5%);
}
.verify-main-card :deep(.el-card__header) {
  background: #f8fafc;
  color: var(--portal-text);
  font-size: 16px;
}
.verify-main-card :deep(.el-card__footer .el-space) {
  display: flex;
  width: 100%;
  justify-content: center;
}
.verify-main-card--account {
  border: 0;
  background: transparent;
  box-shadow: none;
}
.verify-main-card--account > :deep(.el-card__body) {
  padding: 0;
}
.verify-main-card--account > :deep(.el-card__footer) {
  margin-top: 20px;
  border: 1px solid var(--portal-border);
  border-radius: 10px;
  background: #fff;
}
:deep(.verify-full) {
  width: 100%;
}
:deep(.verify-fields) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
:deep(.verify-fields > .el-form-item) {
  min-width: 0;
}
:deep(.verify-field-wide) {
  grid-column: 1 / -1;
}
:deep(.verify-row) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
:deep(.verify-expiry) {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
:deep(.verify-expiry .el-checkbox.is-bordered) {
  height: var(--mt-form-control-height);
  margin-right: 0;
}
:deep(.el-select),
:deep(.el-date-editor.el-input) {
  width: 100%;
}
:deep(.verify-expiry .el-date-editor) {
  width: 220px;
  max-width: 100%;
}
@include narrow {
  .verify-workspace {
    grid-template-columns: 320px minmax(0, 1fr);
    gap: 16px;
  }
}
@media (min-width: 769px) and (max-width: 1050px) {
  .verify-workspace {
    grid-template-columns: 1fr;
  }
  .verify-sidebar {
    position: static;
    max-height: none;
    overflow: visible;
  }
}
@include mobile {
  .verify-workspace {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .verify-sidebar {
    position: static;
    max-height: none;
    overflow: visible;
  }
  .verify-sidebar :deep(.el-card__body) {
    padding: 12px 14px;
  }
  .verify-sidebar__heading {
    display: none;
  }
  .verify-sidebar__mobile {
    display: flex;
    min-width: 0;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--portal-text);
    font-size: 14px;
    font-weight: 700;
  }
  .verify-sidebar__mobile > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .verify-sidebar__toggle {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--el-color-primary);
    font: inherit;
    cursor: pointer;
  }
  .verify-sidebar__mobile-bar {
    display: block;
    height: 4px;
    margin-top: 10px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--el-color-primary-light-8);
  }
  .verify-sidebar__mobile-bar span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--el-color-primary);
  }
  .verify-progress {
    display: none;
  }
  .verify-sidebar.is-mobile-open .verify-progress {
    display: grid;
    max-height: 260px;
    margin-top: 12px;
    padding-top: 12px;
    overflow-y: auto;
    border-top: 1px solid var(--portal-border);
  }
  :deep(.verify-fields) {
    grid-template-columns: 1fr;
  }
}
</style>
