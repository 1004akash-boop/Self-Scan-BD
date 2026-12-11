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
  idNumber: string;
  gender: string;
  address: string;
  bloodGroup: string;
  documentType: string;
}

export type FieldConfidenceMap = Record<keyof ExtractedDocumentData, ConfidenceLevel>;

export interface ExtractionResponsePayload {
  data: ExtractedDocumentData;
  confidence: FieldConfidenceMap;
  verificationRequired: Array<keyof ExtractedDocumentData>;
}

export const EMPTY_EXTRACTED_DATA: ExtractedDocumentData = {
  fullNameBn: '',
  fullNameEn: '',
  fatherNameBn: '',
  fatherNameEn: '',
  motherNameBn: '',
  motherNameEn: '',
  dateOfBirth: '',
  idNumber: '',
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
  idNumber: 'high',
  gender: 'high',
  address: 'high',
  bloodGroup: 'high',
  documentType: 'high',
};
