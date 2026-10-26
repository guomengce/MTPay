import {
  type KycBeneficiaryDraft,
  type KycCompanyDraft,
  type KycInfoResult,
  type SaveKycDraftPayload,
} from '@/api/modules/verify';
import type { ProofFile, VerifyForm } from './types';
import { waitForKycUploads } from './uploadQueue';

const entityTypes: Record<string, number> = { company: 1, partnership: 2 };
const fundSources: Record<string, number> = {
  property: 1,
  investment: 2,
  loan: 3,
  company_sale: 4,
  profit: 5,
  gift: 6,
  payment: 7,
  other: 8,
};
const industries: Record<string, number> = {
  finance: 1,
  agent: 2,
  ecommerce: 3,
  technology: 4,
  marketing: 5,
  logistics: 6,
  entertainment: 7,
  travel: 8,
  education: 9,
  other: 10,
};
const addressProofTypes: Record<string, number> = {
  water: 1,
  electricity: 2,
  gas: 3,
  bank: 4,
  credit_card: 5,
  other: 6,
};
const acquisitionMethods: Record<string, number> = { website: 1, platform: 2, other: 3 };
const productTypes: Record<string, number> = {
  bank: 1,
  wire: 2,
  wallet: 3,
  rmb: 4,
  cash: 5,
  pix: 6,
  latin_america: 7,
};
const apiTypes: Record<string, number> = { collect: 1, pay: 2 };
const monthlyVolumes: Record<string, number> = {
  up_to_50000: 1,
  '50001_200000': 2,
  '200001_500000': 3,
  '500001_1000000': 4,
  over_1000000: 5,
};
const customerTypes: Record<string, number> = { company: 1, person: 2, both: 3 };
const initialWealth: Record<string, number> = {
  parent: 1,
  affiliate: 2,
  loan: 3,
  savings: 4,
  sale: 5,
  other: 6,
};
const ongoingWealth: Record<string, number> = {
  parent: 1,
  affiliate: 2,
  loan: 3,
  profit: 4,
  other: 5,
};
const expectedFunds: Record<string, number> = { sale: 1, business: 2, investment: 3, other: 4 };
const beneficiaryTypes: Record<string, number> = {
  shareholder: 1,
  legal_person: 2,
  director: 3,
  director_legal_person: 4,
  director_shareholder: 5,
  shareholder_legal_person: 6,
  all: 7,
};
const documentTypes: Record<string, number> = { identity_card: 1, passport: 2 };

function valueForCode(options: Record<string, number>, code: unknown) {
  const match = Object.entries(options).find(([, value]) => value === Number(code));
  return match?.[0] || '';
}

function text(value: string | null | undefined) {
  const result = value?.trim();
  return result || undefined;
}

function add<T extends object, K extends keyof T>(target: T, key: K, value: T[K] | undefined) {
  if (value !== undefined) target[key] = value;
}

function fileId(file: ProofFile | null) {
  return file?.id;
}

function selectedFiles(form: VerifyForm) {
  return [
    form.files.certificate,
    form.files.business_certificate,
    form.files.annual_return,
    form.files.articles,
    form.files.standing,
    form.files.directors,
    form.files.ownership,
    form.files.other,
    form.address.proof,
    form.survey.ownership_proof,
    form.survey.shopping_proof,
    ...form.owners.flatMap((owner) => [
      owner.document_front,
      owner.document_type === 'passport' ? null : owner.document_back,
    ]),
  ].filter((file): file is ProofFile => Boolean(file));
}

/** 保存只等待选中文件时发起的上传，不在这里再次调用上传接口。 */
export async function waitForKycFileUploads(form: VerifyForm) {
  await waitForKycUploads();
  if (selectedFiles(form).some((file) => file.raw && !file.id)) {
    throw new Error('KYC file has not finished uploading');
  }
}

function buildCompany(form: VerifyForm) {
  const company: KycCompanyDraft = {};
  add(company, 'registration_country', text(form.account.registration_country));
  add(company, 'company_name', text(form.company.company_name));
  add(company, 'entity_type', entityTypes[form.company.company_type]);
  add(company, 'registration_number', text(form.company.registration_no));
  add(company, 'incorporation_date', text(form.company.registration_date));
  add(company, 'registered_address', text(form.company.address));
  add(company, 'business_scope', text(form.company.business_scope));
  add(company, 'fund_source', fundSources[form.company.fund_source]);
  add(company, 'fund_source_other', text(form.company.other_fund_source));
  add(company, 'industry', industries[form.company.industry]);
  add(company, 'website', text(form.company.website));

  add(company, 'incorporation_file_id', fileId(form.files.certificate));
  add(company, 'business_registration_file_id', fileId(form.files.business_certificate));
  add(company, 'nar1_nnc1_file_id', fileId(form.files.annual_return));
  add(company, 'articles_file_id', fileId(form.files.articles));
  add(company, 'continuing_registration_file_id', fileId(form.files.standing));
  add(company, 'incumbency_file_id', fileId(form.files.directors));
  add(company, 'ownership_structure_file_id', fileId(form.files.ownership));
  add(company, 'other_document_file_id', fileId(form.files.other));
  add(company, 'business_certificate_issue_date', text(form.files.effective_date));
  const hasCertificateValidity = Boolean(
    form.files.effective_date || form.files.expiry_date || form.files.business_certificate,
  );
  if (hasCertificateValidity) {
    company.business_certificate_is_permanent = form.files.long_term ? 1 : 0;
    if (!form.files.long_term)
      add(company, 'business_certificate_expiry_date', text(form.files.expiry_date));
  }

  add(company, 'office_country', text(form.address.country));
  add(company, 'office_address', text(form.address.address));
  add(company, 'address_proof_file_id', fileId(form.address.proof));
  add(company, 'address_proof_type', addressProofTypes[form.address.proof_type]);

  add(company, 'business_country', text(form.business.country));
  add(company, 'customer_acquisition_method', acquisitionMethods[form.business.customer_source]);
  add(company, 'third_party_platform', text(form.business.platform_name));
  if (form.business.products.length) {
    company.product_types = form.business.products
      .map((value) => productTypes[value])
      .filter((value): value is number => Boolean(value));
  }
  if (form.business.api_enabled !== null) company.api_required = form.business.api_enabled ? 1 : 0;
  add(company, 'api_service_type', apiTypes[form.business.api_type]);
  add(company, 'key_counterparties', text(form.business.counterparties));
  add(company, 'monthly_volume_range', monthlyVolumes[form.business.monthly_volume]);

  add(company, 'customer_type', customerTypes[form.survey.customer_type]);
  add(company, 'business_model', text(form.survey.business_description));
  add(company, 'employee_count', text(form.survey.employee_count));
  add(company, 'contact_information', text(form.survey.contact));
  add(company, 'initial_wealth_source', initialWealth[form.survey.initial_wealth]);
  add(company, 'ongoing_wealth_source', ongoingWealth[form.survey.ongoing_income]);
  add(company, 'expected_fund_source', expectedFunds[form.survey.expected_funds]);
  add(company, 'annual_turnover', text(form.survey.annual_income));
  add(company, 'relationship_purpose', text(form.survey.purpose));
  add(company, 'store_ownership_file_id', fileId(form.survey.ownership_proof));
  add(company, 'order_history_file_id', fileId(form.survey.shopping_proof));
  return company;
}

function ownerHasContent(owner: VerifyForm['owners'][number]) {
  return Boolean(
    text(owner.given_name) ||
    text(owner.surname) ||
    owner.owner_type ||
    owner.nationality ||
    owner.document_type ||
    owner.share_percent !== null ||
    text(owner.document_no) ||
    owner.expiry_date ||
    owner.document_front ||
    owner.document_back ||
    owner.residence_country ||
    text(owner.residence_address),
  );
}

function buildPeople(form: VerifyForm) {
  const owners = form.owners.filter(ownerHasContent);
  if (!owners.length) return undefined;
  return owners.map((owner) => {
    const person: KycBeneficiaryDraft = {};
    add(person, 'first_name', text(owner.given_name));
    add(person, 'last_name', text(owner.surname));
    add(person, 'beneficiary_type', beneficiaryTypes[owner.owner_type]);
    add(person, 'nationality', text(owner.nationality));
    add(person, 'document_type', documentTypes[owner.document_type]);
    add(person, 'document_number', text(owner.document_no));
    if (owner.share_percent !== null) person.ownership_percentage = owner.share_percent.toFixed(2);
    person.document_is_permanent = owner.long_term ? 1 : 0;
    if (!owner.long_term) add(person, 'document_expiry_date', text(owner.expiry_date));
    add(person, 'document_front_file_id', fileId(owner.document_front));
    if (owner.document_type !== 'passport') {
      add(person, 'document_back_file_id', fileId(owner.document_back));
    }
    add(person, 'residence_country', text(owner.residence_country));
    add(person, 'residential_address', text(owner.residence_address));
    return person;
  });
}

export function buildKycDraftPayload(form: VerifyForm, currentStep: number): SaveKycDraftPayload {
  const company = buildCompany(form);
  const people = buildPeople(form);
  return {
    current_step: Math.min(7, Math.max(1, currentStep)),
    verification_type: 1,
    ...(Object.keys(company).length ? { company } : {}),
    ...(people ? { people } : {}),
  };
}

/** 比较已保存资料：省略未修改字段，显式 null 清空旧值；人员变更时整组替换。 */
export function buildKycDraftChanges(
  current: SaveKycDraftPayload,
  saved: SaveKycDraftPayload | null,
): SaveKycDraftPayload {
  const company: NonNullable<SaveKycDraftPayload['company']> = {};
  const previousCompany = saved?.company || {};
  const nextCompany = current.company || {};
  const keys = new Set([...Object.keys(previousCompany), ...Object.keys(nextCompany)]);
  for (const rawKey of keys) {
    const key = rawKey as keyof KycCompanyDraft;
    const before = previousCompany[key];
    const after = nextCompany[key];
    if (JSON.stringify(before ?? null) === JSON.stringify(after ?? null)) continue;
    Object.assign(company, { [key]: after === undefined ? null : after });
  }
  const previousPeople = saved?.people || [];
  const nextPeople = current.people || [];
  const peopleChanged = JSON.stringify(previousPeople) !== JSON.stringify(nextPeople);
  return {
    current_step: current.current_step,
    verification_type: current.verification_type,
    ...(Object.keys(company).length ? { company } : {}),
    ...(peopleChanged ? { people: nextPeople } : {}),
  };
}

function storedFile(info: KycInfoResult, id: number | undefined) {
  if (!id) return null;
  const files = Array.isArray(info.files) ? info.files : Object.values(info.files || {});
  const metadata = files.find((file) => Number(file.id) === Number(id));
  return {
    id: Number(id),
    name:
      metadata?.original_name || `KYC-${id}${metadata?.extension ? `.${metadata.extension}` : ''}`,
    preview_url: '',
  };
}

/** 将后端草稿恢复为页面字段；后端没有的字段继续使用页面初始值。 */
export function hydrateKycForm(form: VerifyForm, info: KycInfoResult) {
  const company = info.company;
  if (company) {
    form.account.registration_country = company.registration_country || '';
    form.company.company_name = company.company_name || '';
    form.company.company_type = valueForCode(entityTypes, company.entity_type);
    form.company.registration_no = company.registration_number || '';
    form.company.registration_date = company.incorporation_date || '';
    form.company.address = company.registered_address || '';
    form.company.business_scope = company.business_scope || '';
    form.company.fund_source = valueForCode(fundSources, company.fund_source);
    form.company.other_fund_source = company.fund_source_other || '';
    form.company.industry = valueForCode(industries, company.industry);
    form.company.website = company.website || '';

    form.files.certificate = storedFile(info, company.incorporation_file_id);
    form.files.business_certificate = storedFile(info, company.business_registration_file_id);
    form.files.annual_return = storedFile(info, company.nar1_nnc1_file_id);
    form.files.articles = storedFile(info, company.articles_file_id);
    form.files.standing = storedFile(info, company.continuing_registration_file_id);
    form.files.directors = storedFile(info, company.incumbency_file_id);
    form.files.ownership = storedFile(info, company.ownership_structure_file_id);
    form.files.other = storedFile(info, company.other_document_file_id);
    form.files.effective_date = company.business_certificate_issue_date || '';
    form.files.long_term = Number(company.business_certificate_is_permanent) === 1;
    form.files.expiry_date = company.business_certificate_expiry_date || '';

    form.address.country = company.office_country || '';
    form.address.address = company.office_address || '';
    form.address.proof = storedFile(info, company.address_proof_file_id);
    form.address.proof_type = valueForCode(addressProofTypes, company.address_proof_type);

    form.business.country = company.business_country || '';
    form.business.customer_source = valueForCode(
      acquisitionMethods,
      company.customer_acquisition_method,
    );
    form.business.platform_name = company.third_party_platform || '';
    form.business.products = Array.isArray(company.product_types)
      ? company.product_types.map((code) => valueForCode(productTypes, code)).filter(Boolean)
      : [];
    form.business.api_enabled =
      company.api_required === undefined || company.api_required === null
        ? null
        : Number(company.api_required) === 1;
    form.business.api_type = valueForCode(apiTypes, company.api_service_type);
    form.business.counterparties = company.key_counterparties || '';
    form.business.monthly_volume = valueForCode(monthlyVolumes, company.monthly_volume_range);

    form.survey.customer_type = valueForCode(customerTypes, company.customer_type);
    form.survey.business_description = company.business_model || '';
    form.survey.employee_count = company.employee_count || '';
    form.survey.contact = company.contact_information || '';
    form.survey.initial_wealth = valueForCode(initialWealth, company.initial_wealth_source);
    form.survey.ongoing_income = valueForCode(ongoingWealth, company.ongoing_wealth_source);
    form.survey.expected_funds = valueForCode(expectedFunds, company.expected_fund_source);
    form.survey.annual_income = company.annual_turnover || '';
    form.survey.purpose = company.relationship_purpose || '';
    form.survey.ownership_proof = storedFile(info, company.store_ownership_file_id);
    form.survey.shopping_proof = storedFile(info, company.order_history_file_id);
  }

  if (Array.isArray(info.people) && info.people.length) {
    form.owners = info.people.map((person, index) => ({
      key: index + 1,
      given_name: person.first_name || '',
      surname: person.last_name || '',
      owner_type: valueForCode(beneficiaryTypes, person.beneficiary_type),
      nationality: person.nationality || '',
      document_type: valueForCode(documentTypes, person.document_type),
      share_percent:
        person.ownership_percentage === undefined || person.ownership_percentage === null
          ? null
          : Number(person.ownership_percentage),
      document_no: person.document_number || '',
      long_term: Number(person.document_is_permanent) === 1,
      expiry_date: person.document_expiry_date || '',
      document_front: storedFile(info, person.document_front_file_id),
      document_back: storedFile(info, person.document_back_file_id),
      residence_country: person.residence_country || '',
      residence_address: person.residential_address || '',
    }));
  }
}
