import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { JobSpecBriefComponent } from './job-spec-brief.component';
import { JobSpecAnalysisResult, JobSpecCategory, JobSpecFact, JobSpecFactMatch, JobSpecFitVerdict, JobSpecGap } from '../models/job-spec-analysis.model';

const category = (key: string, sortOrder: number, group: string, overrides: Partial<JobSpecCategory> = {}): JobSpecCategory => ({
  key,
  label: key.replaceAll('_', ' ').toLowerCase(),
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
  evidenceSnippet: `Evidence for ${value}`,
  grounded: true,
  id: `id-${value}`,
  ...overrides
});

const categories: JobSpecCategory[] = [
  category('TITLE', 10, 'ROLE', { role: 'TITLE', label: 'Job title' }),
  category('EMPLOYER', 25, 'ROLE', { label: 'Employer' }),
  category('REQUIRED_SKILL', 30, 'REQUIREMENTS', { role: 'SKILL', requirementLevel: 'REQUIRED', matchType: 'SKILL', label: 'Required skills' }),
  category('NICE_TO_HAVE_SKILL', 40, 'REQUIREMENTS', { role: 'SKILL', requirementLevel: 'PREFERRED', matchType: 'SKILL' }),
  category('RESPONSIBILITY', 80, 'RESPONSIBILITIES', { label: 'Responsibilities' }),
  category('LOCATION', 100, 'ARRANGEMENT', { matchType: 'LOCATION', label: 'Location' }),
  category('ACCREDITATION', 140, 'REQUIREMENTS', { requirementLevel: 'REQUIRED', matchType: 'CERTIFICATION', label: 'Accreditation' })
];

const result: JobSpecAnalysisResult = {
  categories,
  facts: [
    fact('TITLE', 'Platform Engineer'),
    fact('EMPLOYER', 'Acme Cloud'),
    fact('REQUIRED_SKILL', 'Kubernetes'),
    fact('REQUIRED_SKILL', 'Terraform', { grounded: false, evidenceSnippet: null }),
    fact('NICE_TO_HAVE_SKILL', 'Go'),
    fact('ACCREDITATION', 'CKA certification'),
    fact('LOCATION', 'Cape Town'),
    fact('LOCATION', 'Durban'),
    ...['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map(name => fact('RESPONSIBILITY', `Responsibility ${name}`))
  ]
};

@Component({
  standalone: true,
  imports: [JobSpecBriefComponent],
  template: `
    <app-job-spec-brief [result]="result" [matches]="matches" [editable]="editable" [verdict]="verdict"
      [gaps]="gaps" [interviewTips]="interviewTips" [reviewed]="reviewed" (factAction)="actions.push($event)">
      <span briefVerdict class="test-verdict">Strong fit</span>
      <span briefHint class="test-hint">AI-read, please check.</span>
      <button briefActions class="test-upload-action" type="button">Choose job spec</button>
      <button briefSecondaryAction class="test-remove-action" type="button">Remove analyzed spec</button>
    </app-job-spec-brief>`
})
class HostComponent {
  result: JobSpecAnalysisResult = result;
  matches: Record<string, JobSpecFactMatch> = {};
  editable = false;
  verdict: JobSpecFitVerdict | null = null;
  gaps: JobSpecGap[] = [];
  interviewTips: string[] = [];
  reviewed = false;
  actions: unknown[] = [];
}

describe('JobSpecBriefComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let element: HTMLElement;

  const render = () => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    element = render();
  });

  it('shows the title and employer in the role strip', () => {
    expect(element.querySelector('.brief-title')?.textContent).toContain('Platform Engineer');
    expect(element.querySelector('.role-meta')?.textContent).toContain('Employer');
    expect(element.querySelector('.role-meta')?.textContent).toContain('Acme Cloud');
  });

  it('renders requirements as ranked tiers of status-list rows in the modal review', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const tiers = Array.from(element.querySelectorAll('.profile-fit-modal__main .tier-label')).map(label => label.textContent?.trim());
    expect(tiers[0]).toContain('Required');
    expect(tiers[1]).toContain('Preferred');
    expect(element.querySelectorAll('.profile-fit-modal__main .requirement-row').length).toBe(4);
    expect(element.querySelector('.profile-fit-modal__main .tier-required .tier-icon mat-icon')?.textContent).toContain('task_alt');
    expect(element.querySelector('.profile-fit-modal__main .tier-required .tier-count')?.textContent).toContain('3');
    expect(element.querySelector('.profile-fit-modal__main .requirement-indicator.match-unchecked')).toBeTruthy();
    expect(element.querySelector('.profile-fit-modal__main .requirement-row')?.textContent).toContain('Not assessed');
  });

  it('lays category groups out in a responsive grid without chip-style value pills', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const categoryGrid = element.querySelector('.profile-fit-modal__main .requirements-grid') as HTMLElement;
    const termValue = element.querySelector('.profile-fit-modal__main .term-value') as HTMLElement;

    expect(getComputedStyle(categoryGrid).display).toBe('grid');
    expect(element.querySelector('mat-chip-option')).toBeNull();
    expect(element.querySelector('.meta-pill')).toBeNull();
    expect(getComputedStyle(termValue).borderRadius).toBe('0px');
  });

  it('renders an admin-added category in the group its metadata declares, without code changes', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const required = element.querySelector('.profile-fit-modal__main .tier-required');
    expect(required?.textContent).toContain('CKA certification');
  });

  it('marks facts missing from the document as unverified, in text and not only colour', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const unverified = element.querySelector('.profile-fit-modal__main .requirement-list li.unverified button[aria-label]');
    expect(unverified?.getAttribute('aria-label')).toContain('verify this');
    expect(element.querySelector('.brief-metrics')?.textContent).toContain('To verify');
    expect(element.querySelector('.metric-value--warning')?.textContent).toContain('1');
  });

  it('shows the key-value terms grid with the location in the full-screen review', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const modal = element.querySelector('.profile-fit-modal--fullscreen') as HTMLElement;
    const location = Array.from(modal.querySelectorAll('.term')).find(term => term.textContent?.includes('Location'));
    expect(location?.querySelector('.term-icon mat-icon')?.textContent).toContain('place');
    expect(location?.querySelector('.term-label')?.textContent).toContain('Location');
    expect(location?.querySelector('.term-count')?.textContent).toContain('2');
    expect(location?.textContent).toContain('Cape Town');
    expect(location?.textContent).toContain('Durban');
    expect(getComputedStyle(location?.querySelector('.term-label') as HTMLElement).fontWeight).toBe('400');
  });

  it('stacks term blocks vertically from top to bottom inside the modal review', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const grid = element.querySelector('.profile-fit-modal__main .terms-grid') as HTMLElement;
    const style = getComputedStyle(grid);
    expect(style.display).toBe('flex');
    expect(style.flexDirection).toBe('column');
  });

  it('previews four responsibilities and expands on request inside the full-screen review', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    expect(element.querySelectorAll('.profile-fit-modal__main .responsibility-list li').length).toBe(4);

    (element.querySelector('.profile-fit-modal__main .show-all') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(element.querySelectorAll('.profile-fit-modal__main .responsibility-list li').length).toBe(6);
    expect(element.querySelector('.profile-fit-modal__main .show-all')?.textContent).toContain('Show fewer');
  });

  it('opens the evidence popover with the spec snippet when a requirement row is activated', () => {
    host.verdict = { label: 'Strong', summary: 'Good fit', strong: 2, partial: 1, missing: 1, unknown: 0 };
    element = render();
    const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    component.openProfileFitModal();
    fixture.detectChanges();

    const row = element.querySelector('.profile-fit-modal__main .requirement-row') as HTMLButtonElement;
    row.click();
    fixture.detectChanges();

    const popover = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
    expect(popover.selected()?.fact.value).toBe('Kubernetes');
  });

  it('shows required, preferred and verification metrics in a compact summary rail', () => {
    const metrics = element.querySelector('.brief-metrics');
    expect(metrics?.textContent).toContain('3');
    expect(metrics?.textContent).toContain('Required');
    expect(metrics?.textContent).toContain('1');
    expect(metrics?.textContent).toContain('Preferred');
    expect(metrics?.textContent).toContain('To verify');
    expect(metrics?.textContent).toContain('Unverified facts');
  });

  it('projects a fit verdict into the header slot', () => {
    expect(element.querySelector('.brief-header .test-verdict')?.textContent).toContain('Strong fit');
  });

  it('shows the guidance text with the role details and the upload action on the right of the same gradient header', () => {
    const header = element.querySelector('.brief-header') as HTMLElement;
    const heading = header.querySelector('.brief-heading') as HTMLElement;
    const action = header.querySelector('.brief-summary .brief-actions .test-upload-action') as HTMLElement;

    expect(heading.querySelector('.brief-hint .test-hint')?.textContent).toContain('AI-read, please check.');
    expect(action.textContent).toContain('Choose job spec');
    expect(heading.contains(action)).toBeFalse();
    expect(action.getBoundingClientRect().left).toBeGreaterThan(heading.getBoundingClientRect().left);
  });

  describe('with profile-fit inputs (slots for US-I12b)', () => {
    beforeEach(() => {
      host.matches = {
        'id-Kubernetes': {
          status: 'strong',
          summary: 'requires 5y, your profile shows 6y',
          profileEvidence: [{
            source: 'WORK_EXPERIENCE',
            label: 'Backend Engineer at Acme',
            dateRange: '2019-2023',
            derivedYears: 4,
            snippet: 'Ran the Kubernetes platform'
          }]
        },
        'id-Terraform': { status: 'missing' },
        'id-CKA certification': { status: 'partial' },
        'id-Go': { status: 'unknown' }
      };
      host.editable = true;
      host.verdict = { label: 'Partial', summary: 'Review the gaps.', strong: 1, partial: 1, missing: 1, unknown: 0 };
      host.gaps = [{ factId: 'id-Terraform', requirement: 'Terraform', explanation: 'Not listed in your profile.', suggestedAction: 'Add relevant evidence.' }];
      host.interviewTips = ['Prepare a Terraform example.'];
      element = render();
    });

    it('colours the status circles according to profile-fit results', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.openProfileFitModal();
      fixture.detectChanges();

      expect(element.querySelector('.profile-fit-modal__main .requirement-indicator.match-strong')).toBeTruthy();
      expect(element.querySelector('.profile-fit-modal__main .requirement-indicator.match-missing')).toBeTruthy();
      expect(element.querySelector('.profile-fit-modal__main .requirement-indicator.match-partial')).toBeTruthy();
      expect(element.querySelector('.profile-fit-modal__main .requirement-indicator.match-unknown')).toBeTruthy();
    });

    it('puts the status in the accessible name and visible status text', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.openProfileFitModal();
      fixture.detectChanges();

      const row = element.querySelector('.profile-fit-modal__main .requirement-row[aria-label*="Strong match"]');
      expect(row?.getAttribute('aria-label')).toContain('Strong match');
      expect(row?.textContent).toContain('Strong match');
    });

    it('shows required coverage and partial/missing detail in the summary rail', () => {
      const metrics = element.querySelector('.brief-metrics');
      expect(metrics?.textContent).toContain('1 / 3');
      expect(metrics?.textContent).toContain('Required covered');
      expect(metrics?.textContent).toContain('1 partial');
      expect(metrics?.textContent).toContain('1 not found');
    });

    it('exposes the matched item with its profile evidence to the popover and emits edit actions', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.openProfileFitModal();
      fixture.detectChanges();

      (element.querySelector('.profile-fit-modal__main .requirement-row[aria-label*="Strong match"]') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(component.selectedMatch()?.profileEvidence?.[0].label).toBe('Backend Engineer at Acme');
      component.startEditing();
      component.editValue.set('Kubernetes and cloud platform engineering');
      component.saveEdit(new Event('submit'));
      expect(host.actions).toEqual([{ factId: 'id-Kubernetes', action: 'edit', value: 'Kubernetes and cloud platform engineering' }]);
    });

    it('shows profile fit, suggested gap actions and interview preparation inside the full-screen modal', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.openProfileFitModal();
      fixture.detectChanges();

      const modal = element.querySelector('.profile-fit-modal--fullscreen') as HTMLElement;
      expect(modal?.textContent).toContain('Partial fit');
      expect(modal?.querySelector('.fit-gap-list')?.textContent).toContain('Add relevant evidence');
      expect(modal?.querySelector('.interview-tip-list')?.textContent).toContain('Prepare a Terraform example');
      expect(modal?.querySelector('.review-button')?.textContent).toContain('Confirm spec');
    });

    it('opens the full-screen modal and shows the action rail', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.openProfileFitModal();
      fixture.detectChanges();

      const modal = element.querySelector('.profile-fit-modal--fullscreen') as HTMLElement;
      expect(modal?.textContent).toContain('Partial fit');
      expect(modal?.querySelector('.profile-fit-modal__sidebar')?.textContent).toContain('Quick action');
      expect(modal?.querySelector('.fit-chart')).toBeTruthy();
    });

    it('shows the improvement-plan placeholder action for weak points and keeps it no-op', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.openProfileFitModal();
      fixture.detectChanges();

      const action = element.querySelector('.placeholder-improvement-action') as HTMLButtonElement;
      expect(action?.textContent).toContain('Launch improvement plan');

      action.click();
      fixture.detectChanges();

      expect(host.actions).toEqual([]);
    });

    it('lets the candidate add a missed requirement', () => {
      const component = fixture.debugElement.query(By.directive(JobSpecBriefComponent)).componentInstance as JobSpecBriefComponent;
      component.startAdding();
      component.addCategory.set('REQUIRED_SKILL');
      component.addValue.set('Docker');
      component.saveAdd(new Event('submit'));

      expect(host.actions).toContain({ action: 'add', category: 'REQUIRED_SKILL', value: 'Docker' });
    });
  });

  it('shows a guided empty state when nothing was extracted', () => {
    host.result = { facts: [], categories };
    element = render();

    expect(element.querySelector('.state-block')?.textContent).toContain('Nothing was extracted');
    expect(element.querySelector('.brief-header .test-upload-action')?.textContent).toContain('Choose job spec');
  });
});
