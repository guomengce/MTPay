import { useI18n } from 'vue-i18n';
import { verifyTranslations } from './verifyTranslations';

// 认证模块沿用后端原型的三语文案；字段值和下拉 value 不随语言改变。
const rows = new Map(verifyTranslations.map(([hk, cn, en]) => [cn, { hk, cn, en }]));
const normalize = (value: string) =>
  value
    .replace(/（非必填）/g, '')
    .replace(/[／/：:，,。、？?（）()\s]/g, '')
    .toLowerCase();

const normalizedRows = new Map(
  verifyTranslations.map(([hk, cn, en]) => [normalize(cn), { hk, cn, en }]),
);

const aliases: Record<string, string> = {
  '公司是否打算开通API网关支付？': '是否打算开通 API 网关支付',
  '如上答是，请选择API业务类型': '如上答是，请选择 API 业务类型',
  '证件号码（受益人）': '证件号码',
  '证件有效期（受益人）': '证件有效期',
  '持股占比（百分比）': '持股占比（%）',
  '所在国家/地区（企业）': '所在国家／地区（企业）',
  '全年总收入（美金）': '全年总收入（美元）',
  '联系人信息：姓名、联系电话和邮箱地址': '联系人信息（姓名、电话和邮箱地址）',
  公司与客户之间的业务模式以及与交易对手的资金流说明:
    '公司与客户的业务模式及与交易对手的资金流说明',
  '初始财富来源：整个主体的总资产来源': '初始财富来源（整个主体的总资产来源）',
  '预期资金来源：将充值到 MTPay 的资金来源': '预期资金来源（将充值到 MTPay 的资金来源）',
  '该业务的主要交易对手（如有，非必填）': '该业务的主要交易对手（如有）',
  '公司/有限公司/股份有限公司': '公司／有限公司／股份有限公司',
  '合营企业/独资企业': '合营企业／独资企业',
  '预付货款/货款': '预付货款／货款',
  '业务/资产出售': '业务／资产出售',
  '借贷/银行贷款': '借贷／银行贷款',
  '股东/母公司注资': '股东／母公司注资',
  '同时为董事/股东/法人': '同时为董事／股东／法人',
  '银行转账（代收/代发渠道）': '银行转账（代收／代发渠道）',
  其他资金来源说明: '其他资金来源说明',
  '50,000及以下': '50,000 及以下',
  '1,000,001及以上': '1,000,001 及以上',
  资金来源: '资金来源（企业）',
  所属行业: '所属行业（企业）',
  '产品/服务类型': '预计使用的产品／服务类型',
  初始财富来源: '初始财富来源（整个主体的总资产来源）',
  预期资金来源: '预期资金来源（将充值到 MTPay 的资金来源）',
  预计每月交易总额: '预计每月交易总额（美元）',
  生效日期: '商业登记证生效日期',
  有效期: '证件有效期',
  API类型: '如上答是，请选择 API 业务类型',
  '所在国家/地区': '所在国家／地区（企业）',
  是否开通API网关支付: '是否打算开通 API 网关支付',
  字母和数字: '仅可输入字母及数字',
  全年总收入: '全年总收入（美元）',
  持股占比: '持股占比（%）',
  '预计每月交易总额（美金）': '预计每月交易总额（美元）',
  其它: '其他',
  上一步: '← 上一步',
  下一步: '下一步 →',
};

// 原型没有的页面操作和占位提示，放在这里补充三语。
const extra: Record<string, { hk: string; cn: string; en: string }> = Object.fromEntries(
  (
    [
      ['请输入', '請輸入', 'Please enter'],
      ['内容加载失败，请重试', '內容載入失敗，請重試', 'Unable to load content. Please try again.'],
      ['重新加载', '重新載入', 'Retry'],
      ['暂无内容', '暫無內容', 'No content available'],
      ['图片暂时无法显示', '圖片暫時無法顯示', 'Image unavailable'],
      ['移除后重新上传', '移除後重新上傳', 'Remove and upload again'],
      ['请选择', '請選擇', 'Please select'],
      ['认证进度', '認證進度', 'Progress'],
      ['选择企业注册地', '選擇企業註冊地', 'Select Company Registration Location'],
      ['选择账户类型', '選擇帳戶類型', 'Select Account Type'],
      ['第 {step} / {total} 步', '第 {step} / {total} 步', 'Step {step} of {total}'],
      ['收起', '收起', 'Collapse'],
      ['查看步骤', '查看步驟', 'View Steps'],
      ['验证中', '驗證中', 'In Progress'],
      ['已验证', '已驗證', 'Completed'],
      ['跳过校验，预览下一步', '跳過校驗，預覽下一步', 'Skip Validation, Preview Next'],
      [
        '暂存暂未开放，资料仅保留在当前页面。',
        '暫存暫未開放，資料僅保留在當前頁面。',
        'Draft saving is not available yet. Your details remain on this page only.',
      ],
      [
        '请先选择企业账户并完成授权。',
        '請先選擇企業帳戶並完成授權。',
        'Select the company account and authorize the collection of information first.',
      ],
      [
        '请完善第{step}步的必填信息。',
        '請完善第 {step} 步的必填信息。',
        'Complete the required fields in step {step}.',
      ],
      [
        '资料校验通过，提交暂未开放。',
        '資料校驗通過，提交暫未開放。',
        'Validation passed. Submission is not available yet.',
      ],
      ['查看文件', '查看文件', 'View File'],
      ['删除文件', '刪除文件', 'Remove File'],
      [
        'JPG / PNG / JPEG / PDF，单个文件不超过 12MB',
        'JPG / PNG / JPEG / PDF，單個文件不超過 12MB',
        'JPG / PNG / JPEG / PDF, up to 12 MB per file',
      ],
      [
        '只支持 JPG、PNG、JPEG、PDF 文件',
        '只支援 JPG、PNG、JPEG、PDF 文件',
        'Only JPG, PNG, JPEG and PDF files are supported.',
      ],
      ['单个文件不能超过 12MB', '單個文件不能超過 12MB', 'Each file must be 12 MB or smaller.'],
      ['持股占比总数：', '持股占比總數：', 'Total Ownership: '],
      [
        '持股占比总数不能超过100%',
        '持股占比總數不能超過100%',
        'Total ownership must not exceed 100%.',
      ],
      ['＋ 继续添加实际受益人信息', '＋ 繼續添加實際受益人信息', '＋ Add Beneficial Owner'],

      ['温馨提示', '溫馨提示', 'Notice'],
      [
        '企业存在持股比例≥25%的股东',
        '企業存在持股比例≥25%的股東',
        'Shareholders Holding 25% or More',
      ],
      [
        '需提供所有持股≥25%股东的信息',
        '需提供所有持股≥25%股東的信息',
        'Provide details of all shareholders holding 25% or more.',
      ],
      ['企业无持股比例≥25%的股东', '企業無持股比例≥25%的股東', 'No Shareholder Holds 25% or More'],
      [
        '企业董事人数≤2人，需提供全部董事的信息',
        '企業董事人數≤2人，需提供全部董事的信息',
        'If there are two or fewer directors, provide details of all directors.',
      ],
      [
        '企业董事人数＞2人，需至少提供2位董事的信息',
        '企業董事人數＞2人，需至少提供2位董事的信息',
        'If there are more than two directors, provide details of at least two.',
      ],
      ['知道了', '知道了', 'Got It'],
      [
        '注册号只能包含字母和数字',
        '註冊號只能包含字母和數字',
        'The registration number may contain letters and numbers only.',
      ],
      [
        '若通过第三方平台获客，请提供第三方平台的名称',
        '若通過第三方平台獲客，請提供第三方平台的名稱',
        'Enter the name of the third-party platform if applicable.',
      ],
      ['请列出主要交易对手', '請列出主要交易對手', 'List the key counterparties.'],
      [
        '请填写业务关系的目的',
        '請填寫業務關係的目的',
        'Describe the purpose of the business relationship.',
      ],
      [
        '请填写业务模式及资金流说明',
        '請填寫業務模式及資金流說明',
        'Describe the business model and flow of funds.',
      ],
      ['请填写联系人信息', '請填寫聯絡人信息', 'Enter contact person details.'],
      [
        '请选择产品/服务类型（可多选）',
        '請選擇產品／服務類型（可多選）',
        'Select product/service types (multiple choices allowed)',
      ],
      ['请说明其他资金来源', '請說明其他資金來源', 'Specify the other source of funds.'],
      [
        '请输入0至100之间的持股占比',
        '請輸入0至100之間的持股占比',
        'Enter an ownership percentage from 0 to 100.',
      ],
      [
        '请至少填写一位实际受益人',
        '請至少填寫一位實際受益人',
        'Provide at least one beneficial owner.',
      ],
      ['认证通过', '認證通過', 'Verification Approved'],
      ['资料已提交', '資料已提交', 'Application Submitted'],
      ['待审核', '待審核', 'Pending Review'],
      ['审核通过', '審核通過', 'Review Approved'],
      ['审核失败', '審核失敗', 'Review Rejected'],
      ['已完成', '已完成', 'Completed'],
      ['提交编号', '提交編號', 'Submission ID'],
      ['企业认证资料详情', '企業認證資料詳情', 'Business Verification Details'],

      ['暂无认证结果', '暫無認證結果', 'No Verification Result Yet'],
      ['企业认证已完成。', '企業認證已完成。', 'Business verification is complete.'],
      ['请等待审核结果。', '請等待審核結果。', 'Please wait for the review result.'],
      [
        '完成资料填写并提交后，可查看认证状态。',
        '完成資料填寫並提交後，可查看認證狀態。',
        'Complete and submit the form to view your verification status.',
      ],
      ['我已阅读并同意', '我已閱讀並同意', 'I have read and agree to the'],
      ['MTPay 用户协议', 'MTPay 用戶協議', 'MTPay User Agreement'],
      ['与', '與', 'and'],
      ['隐私政策', '隱私政策', 'Privacy Policy'],
      [
        '，授权平台收集上述资料用于身份核实。',
        '，授權平台收集上述資料用於身份核實。',
        ', and authorize the collection of the information above for identity verification.',
      ],
      [
        '企业认证将收集企业注册信息、注册证明、地址证明及实际受益人资料，用于人工核实企业身份。请确保证件清晰，且与填报信息一致。',
        '企業認證將收集企業註冊信息、註冊證明、地址證明及實際受益人資料，用於人工核實企業身份。請確保證件清晰，且與填報信息一致。',
        'Business verification collects company registration information, registration documents, address proof and beneficial owner details for manual identity verification. Ensure all documents are clear and match the information provided.',
      ],
    ] as [string, string, string][]
  ).map(([cn, hk, en]) => [cn, { cn, hk, en }]),
);

export function useVerifyText() {
  const { locale } = useI18n();
  function vt(source: string): string {
    const language =
      locale.value.startsWith('zh-HK') || locale.value.startsWith('zh-TW')
        ? 'hk'
        : locale.value.startsWith('en')
          ? 'en'
          : 'cn';
    const direct = rows.get(source) || extra[source];
    if (direct) return direct[language];
    const optional = /[，,]?非必填）$/.test(source);
    const base = optional ? source.replace(/[，,]?非必填）$/, '）').replace(/（）$/, '') : source;
    const prefix = /^(请选择|请输入|请填写|请上传)/.exec(base)?.[0];
    if (prefix) {
      const translated = vt(base.slice(prefix.length));
      if (language === 'en') {
        return `${prefix === '请选择' ? 'Please select ' : prefix === '请上传' ? 'Please upload ' : 'Please enter '}${translated}`;
      }
      return `${language === 'hk' ? { 请选择: '請選擇', 请输入: '請輸入', 请填写: '請填寫', 请上传: '請上傳' }[prefix] : prefix}${translated}`;
    }
    const key = aliases[base] || base;
    const row = rows.get(key) || normalizedRows.get(normalize(key)) || extra[key];
    const translated = row?.[language] || base;
    return translated;
  }
  function vtf(source: string, params: Record<string, string | number>): string {
    return vt(source).replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));
  }
  return { vt, vtf };
}
