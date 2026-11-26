export type GenerationFamily =
  | 'CAREER_PATHWAY'
  | 'KNOWLEDGE_FRESHNESS'
  | 'SKILLS_VERIFICATION'
  | 'INQUIRY_EMAIL'
  | 'ACTION_EMAIL'
  | 'OUTBOUND_EMAIL';

export const GENERATION_FAMILY_LABELS: Record<GenerationFamily, string> = {
  CAREER_PATHWAY: 'Career Pathways',
  KNOWLEDGE_FRESHNESS: 'Knowledge Freshness',
  SKILLS_VERIFICATION: 'Skill Verification',
  INQUIRY_EMAIL: 'Inquiry Email',
  ACTION_EMAIL: 'Action Email',
  OUTBOUND_EMAIL: 'Outbound Email'
};

export interface GenerationCategory {
  key: string;
  displayName: string;
  description: string;
  valueType: string;
  semanticRole: string;
  enabled: boolean;
  sortOrder: number;
}

export interface GenerationPromptConfig {
  family: GenerationFamily;
  instructions: string;
  categories: GenerationCategory[];
  publishedVersion: number | null;
  runningVersion: number | null;
  unpublishedChanges: boolean;
  restartPending: boolean;
  validationErrors: string[];
}

export interface GenerationPromptUpdateRequest {
  instructions: string;
  categories: GenerationCategory[];
}

export interface GenerationPromptPublishRequest {
  note: string;
}

export interface GenerationPromptPreview {
  prompt: string;
  validationErrors: string[];
}

export interface GenerationPromptVersionSummary {
  id: string;
  versionNumber: number;
  note: string | null;
  publishedBy: string | null;
  publishedAt: string;
  running: boolean;
}

export interface GenerationPromptVersionDetail {
  version: GenerationPromptVersionSummary;
  instructions: string;
  categories: GenerationCategory[];
  renderedPrompt: string;
}
