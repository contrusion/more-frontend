import { JobSpecAnalysisResult, JobSpecCategory, JobSpecFact, JobSpecFactMatch } from '../models/job-spec-analysis.model';

export interface BriefItem {
  fact: JobSpecFact;
  category: JobSpecCategory;
  /** Stable key for tracking and for matching: the fact id, or a positional fallback for legacy results. */
  key: string;
}

export interface BriefTermRow {
  category: JobSpecCategory;
  icon: string;
  items: BriefItem[];
}

export type RequirementTierLevel = 'REQUIRED' | 'PREFERRED' | 'NONE';

export interface BriefRequirementTier {
  level: RequirementTierLevel;
  label: string;
  items: BriefItem[];
}

export interface JobSpecBrief {
  title: BriefItem | null;
  roleMeta: BriefItem[];
  terms: BriefTermRow[];
  requirements: BriefRequirementTier[];
  responsibilities: BriefItem[];
  /** Facts of the generic group, including categories the snapshot does not know. */
  other: BriefTermRow[];
  counts: { required: number; preferred: number; ungrounded: number };
}

export interface RequirementCoverage {
  total: number;
  strong: number;
  partial: number;
  missing: number;
}

const TIER_LABELS: Record<RequirementTierLevel, string> = {
  REQUIRED: 'Required',
  PREFERRED: 'Preferred',
  NONE: 'Also mentioned'
};

const KEY_ICONS: Record<string, string> = {
  SALARY: 'payments',
  LOCATION: 'place',
  WORK_MODE: 'home_work',
  VISA: 'badge',
  SCHEDULE_TRAVEL: 'schedule',
  BENEFIT: 'redeem',
  EMPLOYMENT_TYPE: 'work',
  EMPLOYER: 'apartment'
};

/** Icon for a category row. Decorative only; unknown categories fall back to a neutral label icon. */
export function iconForCategory(category: JobSpecCategory): string {
  if (category.matchType === 'LOCATION') {
    return 'place';
  }
  return KEY_ICONS[category.key] ?? 'label';
}

function humanize(key: string): string {
  const text = key.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function tierLevel(category: JobSpecCategory): RequirementTierLevel {
  return category.requirementLevel === 'REQUIRED' || category.requirementLevel === 'PREFERRED'
    ? category.requirementLevel
    : 'NONE';
}

function knownGroup(group: string): 'ROLE' | 'ARRANGEMENT' | 'REQUIREMENTS' | 'RESPONSIBILITIES' | 'OTHER' {
  return group === 'ROLE' || group === 'ARRANGEMENT' || group === 'REQUIREMENTS' || group === 'RESPONSIBILITIES'
    ? group
    : 'OTHER';
}

function toRows(items: BriefItem[]): BriefTermRow[] {
  const rows = new Map<string, BriefTermRow>();
  for (const item of items) {
    const row = rows.get(item.category.key) ?? { category: item.category, icon: iconForCategory(item.category), items: [] };
    row.items.push(item);
    rows.set(item.category.key, row);
  }
  return [...rows.values()];
}

/**
 * Groups the facts of an analysis by the category metadata stored with it. A fact whose category is not in
 * the snapshot (an admin-added category, or a result created before the metadata existed) is shown in the
 * generic group, so nothing extracted is ever hidden.
 */
export function buildJobSpecBrief(result: JobSpecAnalysisResult): JobSpecBrief {
  const categories = new Map<string, JobSpecCategory>();
  for (const category of result.categories ?? []) {
    categories.set(category.key.toUpperCase(), category);
  }

  const items: BriefItem[] = result.facts.map((fact, index) => {
    const known = categories.get(fact.category.toUpperCase());
    const category = known ?? {
      key: fact.category,
      label: humanize(fact.category),
      role: 'FACT',
      group: 'OTHER',
      requirementLevel: 'NONE',
      matchType: 'NONE',
      sortOrder: 10_000 + index
    };
    return { fact, category, key: fact.id ?? `${fact.category}:${index}` };
  });

  const ordered = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.category.sortOrder - b.item.category.sortOrder || a.index - b.index)
    .map(entry => entry.item);

  const title = ordered.find(item => item.category.role === 'TITLE') ?? null;
  const rest = ordered.filter(item => item !== title);
  const inGroup = (group: string) => rest.filter(item => knownGroup(item.category.group) === group);

  const requirementItems = inGroup('REQUIREMENTS');
  const requirements = (['REQUIRED', 'PREFERRED', 'NONE'] as RequirementTierLevel[])
    .map(level => ({
      level,
      label: TIER_LABELS[level],
      items: requirementItems.filter(item => tierLevel(item.category) === level)
    }))
    .filter(tier => tier.items.length > 0);

  return {
    title,
    roleMeta: inGroup('ROLE'),
    terms: toRows(inGroup('ARRANGEMENT')),
    requirements,
    responsibilities: inGroup('RESPONSIBILITIES'),
    other: toRows(inGroup('OTHER')),
    counts: {
      required: requirements.find(tier => tier.level === 'REQUIRED')?.items.length ?? 0,
      preferred: requirements.find(tier => tier.level === 'PREFERRED')?.items.length ?? 0,
      ungrounded: items.filter(item => !item.fact.grounded).length
    }
  };
}

/**
 * Coverage of the required items by status, or null when no required item has a match result yet.
 * Uses the same item list the chips render, so the header count and the chips cannot disagree.
 */
export function summarizeRequirementCoverage(
  brief: JobSpecBrief,
  matches: Record<string, JobSpecFactMatch>
): RequirementCoverage | null {
  const required = brief.requirements.find(tier => tier.level === 'REQUIRED')?.items ?? [];
  const matched = required.filter(item => matches[item.key]);
  if (matched.length === 0) {
    return null;
  }
  const count = (status: string) => matched.filter(item => matches[item.key].status === status).length;
  return { total: required.length, strong: count('strong'), partial: count('partial'), missing: count('missing') };
}
