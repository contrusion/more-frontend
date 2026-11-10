export type JobSpecAnalysisStatus = 'PENDING' | 'DONE' | 'FAILED';

export type JobSpecFailureReason =
  | 'UNREADABLE_DOCUMENT'
  | 'NOT_A_JOB_SPEC'
  | 'MODEL_TIMEOUT'
  | 'EXTRACTION_FAILED'
  | 'PROCESSING_INTERRUPTED';

/** Presentation group of a category. Unknown values render in the generic group. */
export type JobSpecCategoryGroup = 'ROLE' | 'ARRANGEMENT' | 'REQUIREMENTS' | 'RESPONSIBILITIES' | 'OTHER';
export type JobSpecRequirementLevel = 'REQUIRED' | 'PREFERRED' | 'NONE';
export type JobSpecMatchType = 'SKILL' | 'YEARS' | 'CERTIFICATION' | 'EDUCATION' | 'LANGUAGE' | 'LOCATION' | 'NONE';

/** Category metadata snapshot stored with the analysis; rendering and matching are driven by it. */
export interface JobSpecCategory {
  key: string;
  label: string;
  /** Semantic role: TITLE, SKILL or FACT. */
  role: string;
  group: JobSpecCategoryGroup | string;
  requirementLevel: JobSpecRequirementLevel | string;
  matchType: JobSpecMatchType | string;
  sortOrder: number;
}

export interface JobSpecFact {
  category: string;
  value: string;
  evidenceSnippet: string | null;
  grounded: boolean;
  /** Stable across re-analyses (category plus normalized value); later corrections and matches key on it. */
  id?: string | null;
  normalizedValue?: string | null;
  /** Numeric minimum for categories whose match type is YEARS. */
  minYears?: number | null;
}

export interface JobSpecAnalysisResult {
  facts: JobSpecFact[];
  /** Absent on results created before category metadata existed. */
  categories?: JobSpecCategory[];
}

export interface JobSpecAnalysis {
  id: string;
  status: JobSpecAnalysisStatus;
  failureReason: JobSpecFailureReason | null;
  result: JobSpecAnalysisResult | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobSpecScanSummary {
  id: string;
  scopeType: string;
  interactionId: string | null;
  status: JobSpecAnalysisStatus;
  failureReason: JobSpecFailureReason | null;
  superseded: boolean;
  createdAt: string;
  updatedAt: string;
}

/** How well the candidate's profile covers a spec item. Filled by the profile-fit story (US-I12b). */
export type JobSpecMatchStatus = 'strong' | 'partial' | 'missing' | 'unknown';

export interface ProfileEvidence {
  source: 'WORK_EXPERIENCE' | 'SKILL' | 'CERTIFICATION' | 'EDUCATION';
  /** For example "Backend Engineer at Acme". */
  label: string;
  dateRange?: string | null;
  snippet?: string | null;
  derivedYears?: number | null;
}

/** Optional match result for one fact, keyed by the fact id in the brief's `matches` input. */
export interface JobSpecFactMatch {
  status: JobSpecMatchStatus;
  /** For example "requires 5y, your profile shows 3y". */
  summary?: string | null;
  profileEvidence?: ProfileEvidence[];
}

export interface JobSpecGap {
  factId: string;
  requirement: string;
  explanation: string;
  suggestedAction: string;
}

export interface JobSpecFitVerdict {
  label: string;
  summary: string;
  strong: number;
  partial: number;
  missing: number;
  unknown: number;
}

export interface JobSpecFit {
  analysisId: string;
  result: JobSpecAnalysisResult;
  matches: Record<string, JobSpecFactMatch>;
  verdict: JobSpecFitVerdict;
  gaps: JobSpecGap[];
  interviewTips: string[];
  reviewed: boolean;
}

export interface JobSpecScanFitSnapshot {
  scanId: string;
  fit: JobSpecFit;
  assessedAt: string | null;
  fromSnapshot: boolean;
}

export interface JobSpecScanReassessment {
  scanId: string;
  previous: JobSpecFit | null;
  current: JobSpecFit;
  assessedAt: string;
}
