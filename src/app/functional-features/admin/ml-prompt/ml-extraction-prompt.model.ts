export type ExtractionFamily = 'JOB_SPEC' | 'OPPORTUNITY_EMAIL';

export interface ExtractionCategory {
  key: string;
  displayName: string;
  description: string;
  valueType: string;
  semanticRole: string;
  enabled: boolean;
  sortOrder: number;
  /** Presentation group: ROLE, ARRANGEMENT, REQUIREMENTS, RESPONSIBILITIES or OTHER. Job-spec categories only. */
  group?: string;
  /** REQUIRED, PREFERRED or NONE; decides how a requirement is ranked in the brief. */
  requirementLevel?: string;
  /** What later profile matching compares against: SKILL, YEARS, CERTIFICATION, EDUCATION, LANGUAGE, LOCATION or NONE. */
  matchType?: string;
}

export interface ExtractionPromptConfig {
  family: ExtractionFamily;
  instructions: string;
  categories: ExtractionCategory[];
  publishedVersion: number | null;
  runningVersion: number | null;
  unpublishedChanges: boolean;
  restartPending: boolean;
  validationErrors: string[];
}

export interface ExtractionPromptUpdateRequest {
  instructions: string;
  categories: ExtractionCategory[];
}

export interface ExtractionPromptPublishRequest {
  note: string;
}

export interface ExtractionPromptPreview {
  prompt: string;
  validationErrors: string[];
}

export interface ExtractionPromptVersionSummary {
  id: string;
  versionNumber: number;
  note: string | null;
  publishedBy: string | null;
  publishedAt: string;
  running: boolean;
}

export interface ExtractionPromptVersionDetail {
  version: ExtractionPromptVersionSummary;
  instructions: string;
  categories: ExtractionCategory[];
  renderedPrompt: string;
}