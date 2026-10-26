import request from '@/api/request';
import type { AxiosResponse } from 'axios';

export interface KycCompanyDraft {
  registration_country?: string;
  company_name?: string;
  entity_type?: number;
  registration_number?: string;
  incorporation_date?: string;
  registered_address?: string;
  business_scope?: string;
  fund_source?: number;
  fund_source_other?: string;
  industry?: number;
  website?: string;
  incorporation_file_id?: number;
  business_registration_file_id?: number;
  nar1_nnc1_file_id?: number;
  articles_file_id?: number;
  continuing_registration_file_id?: number;
  incumbency_file_id?: number;
  ownership_structure_file_id?: number;
  other_document_file_id?: number;
  business_certificate_issue_date?: string;
  business_certificate_is_permanent?: 0 | 1;
  business_certificate_expiry_date?: string;
  office_country?: string;
  office_address?: string;
  address_proof_file_id?: number;
  address_proof_type?: number;
  business_country?: string;
  customer_acquisition_method?: number;
  third_party_platform?: string;
  product_types?: number[];
  api_required?: 0 | 1;
  api_service_type?: number;
  key_counterparties?: string;
  monthly_volume_range?: number;
  customer_type?: number;
  business_model?: string;
  employee_count?: string;
  contact_information?: string;
  initial_wealth_source?: number;
  ongoing_wealth_source?: number;
  expected_fund_source?: number;
  annual_turnover?: string;
  relationship_purpose?: string;
  store_ownership_file_id?: number;
  order_history_file_id?: number;
}

export interface KycBeneficiaryDraft {
  first_name?: string;
  last_name?: string;
  beneficiary_type?: number;
  nationality?: string;
  document_type?: number;
  document_number?: string;
  ownership_percentage?: string;
  document_is_permanent?: 0 | 1;
  document_expiry_date?: string;
  document_front_file_id?: number;
  document_back_file_id?: number;
  residence_country?: string;
  residential_address?: string;
}

export interface SaveKycDraftPayload {
  current_step: number;
  verification_type?: 1;
  company?: { [K in keyof KycCompanyDraft]?: KycCompanyDraft[K] | null };
  people?: KycBeneficiaryDraft[];
}

export interface KycFileResult {
  id: number;
  original_name: string;
  extension: string;
  mime_type: string;
  size: number;
}

export interface KycDraftResult {
  id?: number;
  status?: number;
  current_step?: number;
  [key: string]: unknown;
}

export interface KycSubmissionResult {
  id: number;
  status?: number;
  [key: string]: unknown;
}

export interface KycStoredFile {
  id: number;
  original_name?: string;
  extension?: string;
  mime_type?: string;
  size?: number;
  [key: string]: unknown;
}

export interface KycInfoResult {
  id?: number;
  status?: number;
  current_step?: number;
  verification_type?: number;
  company?: KycCompanyDraft | null;
  people?: KycBeneficiaryDraft[];
  files?: KycStoredFile[] | Record<string, KycStoredFile>;
  latest_submission?: Record<string, unknown> | null;
  history?: Record<string, unknown>[];
  [key: string]: unknown;
}

export interface KycSubmissionDetail {
  id?: number;
  status?: number;
  status_name?: string;
  submitted_at?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  snapshot?: Record<string, unknown>;
  company?: KycCompanyDraft;
  people?: KycBeneficiaryDraft[];
  files?: KycStoredFile[] | Record<string, KycStoredFile>;
  [key: string]: unknown;
}

export interface KycStatusResult {
  status: number;
  is_verified: boolean;
}

let pendingKycStatus: Promise<KycStatusResult> | null = null;
let latestKycStatus: KycStatusResult | null = null;
let kycStatusVersion = 0;

/** Header 与页面共享正在进行的状态请求；请求结束后允许重新获取最新状态。 */
export function fetchKycStatus() {
  if (!pendingKycStatus) {
    const version = kycStatusVersion;
    pendingKycStatus = request
      .get<unknown, KycStatusResult>('/web/getKycStatus')
      .then((result) => {
        if (version !== kycStatusVersion && latestKycStatus) return latestKycStatus;
        publishKycStatus(result);
        return result;
      })
      .finally(() => {
        pendingKycStatus = null;
      });
  }
  return pendingKycStatus;
}

export async function fetchKycInfo() {
  const version = kycStatusVersion;
  const result = await request.get<unknown, KycInfoResult>('/web/getKycInfo');
  if (version === kycStatusVersion || latestKycStatus?.status !== 1) {
    const status = Number(result?.status ?? 0);
    publishKycStatus({ status, is_verified: status === 2 });
  }
  return result;
}

export function saveKycDraft(payload: SaveKycDraftPayload) {
  return request.post<unknown, KycDraftResult>('/web/saveKycDraft', payload);
}

export function uploadKycFile(file: File) {
  const data = new FormData();
  data.append('file', file);
  return request.post<unknown, KycFileResult>('/web/uploadKycFile', data);
}

const kycStatusListeners = new Set<(status: KycStatusResult) => void>();

function publishKycStatus(status: KycStatusResult) {
  latestKycStatus = status;
  ++kycStatusVersion;
  for (const listener of kycStatusListeners) listener(status);
}

export function onKycStatusChange(listener: (status: KycStatusResult) => void) {
  kycStatusListeners.add(listener);
  if (latestKycStatus) listener(latestKycStatus);
  return () => {
    kycStatusListeners.delete(listener);
  };
}

export async function submitKyc() {
  const result = await request.post<unknown, KycSubmissionResult>('/web/submitKyc');
  // 提交成功即进入待审核，同步通知 Header，无需依赖路由切换。
  publishKycStatus({ status: 1, is_verified: false });
  return result;
}

export function fetchKycSubmission(submission_id: number) {
  return request.get<unknown, KycSubmissionDetail>('/web/getKycSubmission', {
    params: { submission_id },
  });
}

export function previewKycFile(file_id: number) {
  return request.get<unknown, AxiosResponse<Blob>>('/web/previewKycFile', {
    params: { file_id },
    responseType: 'blob',
  });
}
