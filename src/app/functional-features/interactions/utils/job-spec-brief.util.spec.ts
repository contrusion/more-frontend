import { JobSpecAnalysisResult, JobSpecCategory, JobSpecFact } from '../models/job-spec-analysis.model';
import { buildJobSpecBrief, iconForCategory, summarizeRequirementCoverage } from './job-spec-brief.util';

const category = (
  key: string,
  sortOrder: number,
  group: string,
  overrides: Partial<JobSpecCategory> = {}
): JobSpecCategory => ({
  key,
  label: key.replaceAll('_', ' '),
  role: 'FACT',
  group,
  requirementLevel: 'NONE',
  matchType: 'NONE',
  sortOrder,
  ...overrides
});

const fact = (categoryKey: string, value: string, overrides: Partial<JobSpecFact> = {}): JobSpecFact => ({
  category: categoryKey,
  value,
  evidenceSnippet: `...${value}...`,
  grounded: true,
  id: `${categoryKey}-${value}`,
  ...overrides
});

describe('job-spec-brief util', () => {
  const categories: JobSpecCategory[] = [
    category('TITLE', 10, 'ROLE', { role: 'TITLE' }),
    category('SENIORITY', 20, 'ROLE'),
    category('REQUIRED_SKILL', 30, 'REQUIREMENTS', { role: 'SKILL', requirementLevel: 'REQUIRED', matchType: 'SKILL' }),
    category('NICE_TO_HAVE_SKILL', 40, 'REQUIREMENTS', { role: 'SKILL', requirementLevel: 'PREFERRED', matchType: 'SKILL' }),
    category('TECH_STACK', 70, 'REQUIREMENTS', { role: 'SKILL', matchType: 'SKILL' }),
    category('RESPONSIBILITY', 80, 'RESPONSIBILITIES'),
    category('LOCATION', 100, 'ARRANGEMENT', { matchType: 'LOCATION' }),
    category('SALARY', 90, 'ARRANGEMENT')
  ];

  const result = (facts: JobSpecFact[], withCategories: JobSpecCategory[] | undefined = categories): JobSpecAnalysisResult =>
    ({ facts, categories: withCategories });

  it('takes the title for the header and keeps the other role facts as meta', () => {
    const brief = buildJobSpecBrief(result([fact('SENIORITY', 'Senior'), fact('TITLE', 'Platform Engineer')]));

    expect(brief.title?.fact.value).toBe('Platform Engineer');
    expect(brief.roleMeta.map(item => item.fact.value)).toEqual(['Senior']);
  });

  it('ranks requirements into required, preferred and also-mentioned tiers in category order', () => {
    const brief = buildJobSpecBrief(result([
      fact('TECH_STACK', 'AWS'),
      fact('NICE_TO_HAVE_SKILL', 'Terraform'),
      fact('REQUIRED_SKILL', 'Kubernetes'),
      fact('REQUIRED_SKILL', 'Docker')
    ]));

    expect(brief.requirements.map(tier => tier.label)).toEqual(['Required', 'Preferred', 'Also mentioned']);
    expect(brief.requirements[0].items.map(item => item.fact.value)).toEqual(['Kubernetes', 'Docker']);
    expect(brief.counts.required).toBe(2);
    expect(brief.counts.preferred).toBe(1);
  });

  it('groups arrangement facts by category in display order', () => {
    const brief = buildJobSpecBrief(result([
      fact('LOCATION', 'Cape Town'),
      fact('LOCATION', 'Durban'),
      fact('SALARY', 'R80k')
    ]));

    expect(brief.terms.map(row => row.category.key)).toEqual(['SALARY', 'LOCATION']);
    expect(brief.terms[1].items.map(item => item.fact.value)).toEqual(['Cape Town', 'Durban']);
    expect(brief.terms[1].icon).toBe('place');
  });

  it('shows facts of an unknown category in the generic group instead of hiding them', () => {
    const brief = buildJobSpecBrief(result([fact('DRESS_CODE', 'Smart casual')]));

    expect(brief.other.length).toBe(1);
    expect(brief.other[0].category.label).toBe('Dress code');
    expect(brief.other[0].icon).toBe('label');
  });

  it('renders legacy results without category metadata in the generic group', () => {
    const brief = buildJobSpecBrief({ facts: [fact('TITLE', 'Engineer'), fact('REQUIRED_SKILL', 'Java')] });

    expect(brief.title).toBeNull();
    expect(brief.other.map(row => row.category.key)).toEqual(['TITLE', 'REQUIRED_SKILL']);
  });

  it('treats a category with an unrecognised group as generic', () => {
    const odd = [category('CULTURE', 5, 'SOMETHING_NEW')];

    expect(buildJobSpecBrief(result([fact('CULTURE', 'Collaborative')], odd)).other.length).toBe(1);
  });

  it('counts ungrounded facts', () => {
    const brief = buildJobSpecBrief(result([
      fact('REQUIRED_SKILL', 'Kubernetes', { grounded: false, evidenceSnippet: null }),
      fact('REQUIRED_SKILL', 'Docker')
    ]));

    expect(brief.counts.ungrounded).toBe(1);
  });

  it('falls back to a positional key when a legacy fact has no id', () => {
    const brief = buildJobSpecBrief(result([fact('REQUIRED_SKILL', 'Java', { id: null })]));

    expect(brief.requirements[0].items[0].key).toBe('REQUIRED_SKILL:0');
  });

  describe('summarizeRequirementCoverage', () => {
    const brief = buildJobSpecBrief(result([
      fact('REQUIRED_SKILL', 'Kubernetes'),
      fact('REQUIRED_SKILL', 'Docker'),
      fact('REQUIRED_SKILL', 'Go')
    ]));

    it('returns null while no required item has a match', () => {
      expect(summarizeRequirementCoverage(brief, {})).toBeNull();
    });

    it('counts required items by match status', () => {
      const keys = brief.requirements[0].items.map(item => item.key);

      expect(summarizeRequirementCoverage(brief, {
        [keys[0]]: { status: 'strong' },
        [keys[1]]: { status: 'partial' },
        [keys[2]]: { status: 'missing' }
      })).toEqual({ total: 3, strong: 1, partial: 1, missing: 1 });
    });
  });

  it('uses a location icon for location-matched categories and a fallback otherwise', () => {
    expect(iconForCategory(category('BASE', 1, 'ARRANGEMENT', { matchType: 'LOCATION' }))).toBe('place');
    expect(iconForCategory(category('SALARY', 1, 'ARRANGEMENT'))).toBe('payments');
    expect(iconForCategory(category('SOMETHING', 1, 'OTHER'))).toBe('label');
  });
});
