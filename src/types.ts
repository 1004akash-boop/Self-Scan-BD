export type DocumentCategory = 'nid' | 'birth_registration';

export type UiLanguage = 'en' | 'bn';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface ExtractedDocumentData {
  fullNameBn: string;
  fullNameEn: string;
  fatherNameBn: string;
  fatherNameEn: string;
  motherNameBn: string;
  motherNameEn: string;
  dateOfBirth: string;
  nidNumber: string;
  birthCertificateNumber: string;
  gender: string;
  address: string;
  bloodGroup: string;
  documentType: string;
}

export type FieldConfidenceMap = Record<keyof ExtractedDocumentData, ConfidenceLevel>;

export type ExtractionErrorCode =
  | 'INVALID_FORMAT'
  | 'IMAGE_TOO_LARGE'
  | 'UNCLEAR_DOCUMENT'
  | 'AUTH_FAILURE'
  | 'RATE_LIMIT'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'SERVER_ERROR';

export type QuotaScope = 'minute' | 'daily' | 'unknown';

export interface ExtractionErrorPayload {
  code: ExtractionErrorCode;
  error: string;
  quotaScope?: QuotaScope;
  retryAfterSeconds?: number;
}

export interface ExtractionResponsePayload {
  data: ExtractedDocumentData;
  confidence: FieldConfidenceMap;
  verificationRequired: Array<keyof ExtractedDocumentData>;
  rawText: string;
}

export const EMPTY_EXTRACTED_DATA: ExtractedDocumentData = {
  fullNameBn: '',
  fullNameEn: '',
  fatherNameBn: '',
  fatherNameEn: '',
  motherNameBn: '',
  motherNameEn: '',
  dateOfBirth: '',
  nidNumber: '',
  birthCertificateNumber: '',
  gender: '',
  address: '',
  bloodGroup: '',
  documentType: '',
};

export const DEFAULT_CONFIDENCE_MAP: FieldConfidenceMap = {
  fullNameBn: 'high',
  fullNameEn: 'high',
  fatherNameBn: 'high',
  fatherNameEn: 'high',
  motherNameBn: 'high',
  motherNameEn: 'high',
  dateOfBirth: 'high',
  nidNumber: 'high',
  birthCertificateNumber: 'high',
  gender: 'high',
  address: 'high',
  bloodGroup: 'high',
  documentType: 'high',
};
