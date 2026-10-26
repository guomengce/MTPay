<template>
  <div class="submission-details">
    <el-collapse v-model="openedSteps" class="submission-details__list">
      <el-collapse-item
        v-for="section in sections"
        :key="section.step"
        :name="section.step"
        class="submission-details__card"
        :class="{ 'is-open': openedSteps.includes(section.step) }"
      >
        <template #title>
          <span class="submission-details__title">
            <span class="submission-details__step-icon" aria-hidden="true">
              <i :class="stepIcons[section.step - 1]" />
            </span>
            <strong>{{ section.step }}. {{ vt(section.title) }}</strong>
          </span>
        </template>
        <div v-if="section.step === 5 && people.length" class="submission-details__owners">
          <div v-for="(person, index) in people" :key="index" class="submission-details__owner">
            <strong class="submission-details__owner-title"
              >{{ vt('实际受益人') }} {{ index + 1 }}</strong
            >
            <div class="submission-details__fields">
              <div
                v-for="field in ownerFields.map(([key, label]) => makeField(person, key, label))"
                :key="field.key"
                class="submission-details__field"
                :class="{ 'submission-details__field--wide': field.key === 'document_number' }"
              >
                <span class="submission-details__label">{{ vt(field.label) }}</span>
                <span class="submission-details__value">
                  <template v-if="field.fileId">
                    <el-button type="primary" link @click="preview(field.fileId)">{{
                      fileName(field.fileId)
                    }}</el-button>
                  </template>
                  <template v-else>{{ display(field.value, field.options, field.key) }}</template>
                </span>
              </div>
            </div>
          </div>
        </div>
        <div v-else-if="section.fields.length" class="submission-details__fields">
          <div v-for="field in section.fields" :key="field.key" class="submission-details__field">
            <span class="submission-details__label">{{ vt(field.label) }}</span>
            <span class="submission-details__value">
              <template v-if="field.fileId">
                <el-button type="primary" link @click="preview(field.fileId)">{{
                  fileName(field.fileId)
                }}</el-button>
              </template>
              <template v-else>{{ display(field.value, field.options, field.key) }}</template>
            </span>
          </div>
        </div>
        <el-empty v-else :description="vt('暂无认证结果')" :image-size="60" />
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { previewKycFile, type KycStoredFile, type KycSubmissionDetail } from '@/api/modules/verify';
import { useVerifyText } from '../useVerifyText';
import { getCountryLabel } from '@/constants/countries';
import { useI18n } from 'vue-i18n';

const { vt } = useVerifyText();
const { locale } = useI18n();
const props = defineProps<{ detail: KycSubmissionDetail }>();
const openedSteps = ref<number[]>([1]);
const stepIcons = [
  'ri-global-line',
  'ri-building-line',
  'ri-file-text-line',
  'ri-map-pin-line',
  'ri-group-line',
  'ri-briefcase-line',
  'ri-survey-line',
];
const temporaryUrls = new Set<string>();
type Field = { key: string; label: string; value?: unknown; options?: string[]; fileId?: number };
type Section = { step: number; title: string; fields: Field[] };
const snapshot = computed(() => props.detail.snapshot || {});
const company = computed(
  () => (snapshot.value.company || props.detail.company || {}) as Record<string, unknown>,
);
const people = computed(
  () => (snapshot.value.people || props.detail.people || []) as Record<string, unknown>[],
);
const files = computed<KycStoredFile[]>(() => {
  const source = snapshot.value.files || props.detail.files || [];
  return Array.isArray(source)
    ? (source as KycStoredFile[])
    : Object.values(source as Record<string, KycStoredFile>);
});
const optionNames: Record<string, string[]> = {
  entity_type: ['公司/有限公司/股份有限公司', '合营企业/独资企业'],
  fund_source: [
    '物业买卖所得',
    '出售股份或其他投资所得',
    '贷款',
    '出售公司所得',
    '公司利润/股息',
    '礼物所得',
    '预付货款/货款',
    '其他',
  ],
  industry: [
    '金融服务',
    '代理商',
    '电商',
    '数字科技（包括线上游戏和直播）',
    '市场营销和广告',
    '国际物流',
    '休闲娱乐',
    '旅游及住宿',
    '教育',
    '其他',
  ],
  address_proof_type: ['水费单', '电费单', '燃气单', '银行月结单', '信用卡月结单', '其他'],
  beneficiary_type: [
    '股东',
    '法人',
    '董事',
    '董事和法人',
    '董事和股东',
    '股东和法人',
    '同时为董事/股东/法人',
  ],
  document_type: ['身份证', '护照'],
  customer_acquisition_method: ['自营网站获客', '第三方平台引流获客', '其他'],
  product_types: [
    '银行转账（代收/代发渠道）',
    '电汇转账',
    '电子钱包',
    '人民币结汇',
    '现金（仅限提现）',
    'PIX（二维码）',
    '拉丁美洲结汇（电子商务，如MercadoLibre）',
  ],
  api_service_type: ['API代收', 'API代付'],
  monthly_volume_range: [
    '50,000及以下',
    '50,001–200,000',
    '200,001–500,000',
    '500,001–1,000,000',
    '1,000,001及以上',
  ],
  customer_type: ['企业', '个人', '企业和个人都有'],
  initial_wealth_source: [
    '股东/母公司注资',
    '联营公司注资',
    '借贷/银行贷款',
    '股东个人储蓄',
    '业务/资产出售',
    '其他',
  ],
  ongoing_wealth_source: [
    '股东/母公司注资',
    '联营公司注资',
    '借贷/银行贷款',
    '营业收入及利润',
    '其他',
  ],
  expected_fund_source: [
    '出售资产所得的资金',
    '经营业务所得的资金',
    '股东、母公司或联营公司的资金',
    '其他',
  ],
};
const groups: { title: string; fields: [string, string][] }[] = [
  { title: '账户类型和国家/地区', fields: [['registration_country', '企业注册地']] },
  {
    title: '企业基础信息',
    fields: [
      ['company_name', '公司名称'],
      ['entity_type', '实体类型'],
      ['registration_number', '商业登记号/注册号'],
      ['incorporation_date', '注册日期'],
      ['registered_address', '注册地址'],
      ['business_scope', '经营范围'],
      ['fund_source', '资金来源（企业）'],
      ['fund_source_other', '其他资金来源说明'],
      ['industry', '所属行业（企业）'],
      ['website', '网站地址'],
    ],
  },
  {
    title: '企业注册证明',
    fields: [
      ['incorporation_file_id', '公司注册证书'],
      ['business_registration_file_id', '商业登记证'],
      ['nar1_nnc1_file_id', '周年申报表／法团成立表格'],
      ['business_certificate_issue_date', '商业登记证生效日期'],
      ['business_certificate_is_permanent', '长期有效'],
      ['business_certificate_expiry_date', '商业登记证有效期'],
      ['articles_file_id', '公司章程'],
      ['continuing_registration_file_id', '公司迄今仍注册证书'],
      ['incumbency_file_id', '股东及董事记录证明书'],
      ['ownership_structure_file_id', '股权结构证明文件'],
      ['other_document_file_id', '其他文件'],
    ],
  },
  {
    title: '企业地址信息',
    fields: [
      ['office_country', '所在国家/地区（企业）'],
      ['office_address', '办公地址'],
      ['address_proof_type', '地址证明文件类型'],
      ['address_proof_file_id', '地址证明文件'],
    ],
  },
  { title: '实际受益人信息', fields: [] },
  {
    title: '企业背景信息',
    fields: [
      ['business_country', '主要业务所在国家/地区'],
      ['customer_acquisition_method', '主要获客方式'],
      ['third_party_platform', '第三方平台名称'],
      ['product_types', '预计使用的产品/服务类型'],
      ['api_required', '公司是否打算开通API网关支付？'],
      ['api_service_type', '如上答是，请选择API业务类型'],
      ['key_counterparties', '该业务的主要交易对手（如有）'],
      ['monthly_volume_range', '预计每月交易总额（美金）'],
    ],
  },
  {
    title: '业务调查问卷',
    fields: [
      ['customer_type', '主要客户类型'],
      ['business_model', '公司与客户之间的业务模式以及与交易对手的资金流说明'],
      ['employee_count', '员工数目'],
      ['contact_information', '联系人信息：姓名、联系电话和邮箱地址'],
      ['initial_wealth_source', '初始财富来源：整个主体的总资产来源'],
      ['ongoing_wealth_source', '持续的财富及收入来源'],
      ['expected_fund_source', '预期资金来源：将充值到 MTPay 的资金来源'],
      ['annual_turnover', '全年总收入（美金）'],
      ['relationship_purpose', '与 MTPay 建立业务关系的目的'],
      ['store_ownership_file_id', '店铺或网站所属权证明'],
      ['order_history_file_id', '电商后台历史订单截图'],
    ],
  },
];
const ownerFields: [string, string][] = [
  ['first_name', '名字'],
  ['last_name', '姓'],
  ['beneficiary_type', '受益人类型'],
  ['nationality', '国籍'],
  ['document_type', '证件类型'],
  ['ownership_percentage', '持股占比（百分比）'],
  ['document_number', '证件号码（受益人）'],
  ['document_is_permanent', '长期有效'],
  ['document_expiry_date', '证件有效期（受益人）'],
  ['document_front_file_id', '证件照正面'],
  ['document_back_file_id', '证件照反面'],
  ['residence_country', '居住国家'],
  ['residential_address', '居住地址'],
];
const countryKeys = new Set([
  'registration_country',
  'office_country',
  'business_country',
  'residence_country',
  'nationality',
]);
function makeField(
  source: Record<string, unknown>,
  key: string,
  label: string,
  prefix = '',
): Field {
  const value = source[key];
  return {
    key: `${prefix}${key}`,
    label: prefix ? `${prefix} · ${label}` : label,
    value,
    options: optionNames[key],
    fileId: key.endsWith('_file_id') && Number(value) > 0 ? Number(value) : undefined,
  };
}
const sections = computed<Section[]>(() =>
  groups.map((group, index) => ({
    step: index + 1,
    title: group.title,
    fields:
      index === 4
        ? people.value.flatMap((person, personIndex) =>
            ownerFields.map(([key, label]) =>
              makeField(person, key, label, `${vt('实际受益人')} ${personIndex + 1}`),
            ),
          )
        : group.fields.map(([key, label]) => makeField(company.value, key, label)),
  })),
);
function display(value: unknown, options?: string[], key = '') {
  if (value === null || value === undefined || value === '') return '—';
  if (countryKeys.has(key)) return getCountryLabel(value, locale.value);
  if (options) {
    const codes = Array.isArray(value) ? value : [value];
    return codes.map((code) => vt(options[Number(code) - 1] || String(code))).join('、');
  }
  if (typeof value === 'boolean' || /(?:is_permanent|api_required)$/.test(key))
    return vt(Number(value) === 1 ? '是' : '否');
  return String(value);
}
function fileName(id: number) {
  return files.value.find((file) => Number(file.id) === id)?.original_name || `#${id}`;
}
async function preview(id: number) {
  const response = await previewKycFile(id);
  const url = URL.createObjectURL(response.data);
  temporaryUrls.add(url);
  window.open(url, '_blank', 'noopener,noreferrer');
}
onBeforeUnmount(() => {
  temporaryUrls.forEach((url) => URL.revokeObjectURL(url));
});
</script>

<style scoped lang="scss">
.submission-details {
  max-height: min(65vh, 640px);
  overflow-y: auto;
  padding: 4px 8px 4px 2px;
}
.submission-details__list {
  display: grid;
  gap: 14px;
  border: 0;
}
.submission-details__card {
  overflow: hidden;
  border: 1px solid var(--portal-border);
  border-radius: 10px;
  box-shadow: 0 3px 12px rgb(8 37 81 / 5%);
}
.submission-details__card.is-open {
  border-color: var(--el-color-primary-light-5);
}
.submission-details__card :deep(.el-collapse-item__header) {
  min-height: 54px;
  height: 54px;
  padding: 8px 16px;
  border: 0;
  background: #fff;
  color: var(--portal-text);
}
.submission-details__card :deep(.el-collapse-item__wrap) {
  border: 0;
}
.submission-details__card :deep(.el-collapse-item__content) {
  padding: 10px 20px 16px;
}
.submission-details__title {
  display: inline-flex;
  min-width: 0;
  height: 30px;
  align-items: center;
  gap: 10px;
  line-height: 1;
}
.submission-details__title strong {
  display: block;
  font-size: 15px;
  line-height: 1.25;
}
.submission-details__step-icon {
  display: grid;
  width: 30px;
  height: 30px;
  flex: none;
  place-items: center;
  border-radius: 50%;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 16px;
  line-height: 1;
}
.submission-details__step-icon i {
  display: block;
  line-height: 1;
}
.submission-details__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 24px;
}
.submission-details__owners {
  display: grid;
  gap: 14px;
}
.submission-details__owner {
  overflow: hidden;
  border: 1px solid var(--portal-border);
  border-radius: 8px;
}
.submission-details__owner-title {
  display: block;
  padding: 10px 14px;
  background: var(--el-color-primary-light-9);
  color: var(--portal-text);
}
.submission-details__owner .submission-details__fields {
  padding: 0 14px;
}
.submission-details__field {
  display: grid;
  grid-template-columns: minmax(110px, 38%) minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 66px;
  padding: 9px 0;
  border-bottom: 1px solid var(--portal-border);
}
.submission-details__label {
  color: var(--portal-text-secondary);
}
.submission-details__field--wide {
  grid-column: 1 / -1;
  grid-template-columns: minmax(110px, calc((100% - 24px) * 0.19)) minmax(0, 1fr);
}
.submission-details__value {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--portal-text);
  font-weight: 500;
}
.submission-details__value .el-button {
  max-width: 100%;
  margin-left: 0;
  white-space: normal;
}
@media (max-width: 900px) {
  .submission-details__fields {
    grid-template-columns: 1fr;
  }
  .submission-details__field--wide {
    grid-template-columns: minmax(110px, 38%) minmax(0, 1fr);
  }
}
@include mobile {
  .submission-details {
    padding-right: 2px;
  }
  .submission-details__card :deep(.el-collapse-item__content) {
    padding-inline: 12px;
  }
  .submission-details__field {
    grid-template-columns: minmax(96px, 38%) minmax(0, 1fr);
    padding: 8px 0;
  }
}
</style>
