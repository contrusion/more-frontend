import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { JobSpecFitComponent } from './job-spec-fit.component';
import { JobSpecAnalysisService } from '../../../interactions/services/job-spec-analysis.service';
import { GoalService } from '../services/goal.service';
import { CareerGrowthStateService } from '../services/career-growth-state.service';
import { GoalCategory } from '../models/goal.model';

describe('JobSpecFitComponent', () => {
  let component: JobSpecFitComponent;
  let fixture: ComponentFixture<JobSpecFitComponent>;
  let jobSpecAnalysisService: jasmine.SpyObj<JobSpecAnalysisService>;
  let goalService: jasmine.SpyObj<GoalService>;
  let router: jasmine.SpyObj<Router>;
  let careerGrowthStateService: jasmine.SpyObj<CareerGrowthStateService>;

  beforeEach(async () => {
    jobSpecAnalysisService = jasmine.createSpyObj('JobSpecAnalysisService', [
      'getCurrentForCandidate',
      'getFitForCandidate',
      'getScansForCandidate',
      'getFitForCandidateScan',
      'reassessCandidateScan',
      'deleteCandidateScan',
      'uploadForCandidate',
    ]);
    jobSpecAnalysisService.getCurrentForCandidate.and.returnValue(of(null));
    jobSpecAnalysisService.getScansForCandidate.and.returnValue(of([]));

    goalService = jasmine.createSpyObj('GoalService', ['createGoal']);
    goalService.createGoal.and.returnValue(of({ id: 'goal-1', title: 'Plan item', description: 'Plan description', category: GoalCategory.SKILL, targetDate: '2026-12-01', status: 'NOT_STARTED', isPublic: false, createdAt: '2026-11-10', updatedAt: '2026-11-10', milestoneCount: 0, completedMilestoneCount: 0 } as any));

    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    careerGrowthStateService = jasmine.createSpyObj('CareerGrowthStateService', ['getPlanDecision', 'getPlanDecisionFromServer', 'setPlanDecision', 'clearPlanDecision', 'getDecisionMessage']);
    careerGrowthStateService.getPlanDecision.and.returnValue(null);
    careerGrowthStateService.getPlanDecisionFromServer.and.returnValue(of(null));
    careerGrowthStateService.getDecisionMessage.and.callFake((decision: 'accepted' | 'declined' | null) => {
      if (decision === 'accepted') {
        return 'Role-fit plan accepted. Your active improvement queue is ready to work through.';
      }
      if (decision === 'declined') {
        return 'Role-fit plan declined. You can review the fit again at any time.';
      }
      return '';
    });

    await TestBed.configureTestingModule({
      imports: [JobSpecFitComponent],
      providers: [
        provideHttpClient(),
        { provide: JobSpecAnalysisService, useValue: jobSpecAnalysisService },
        { provide: GoalService, useValue: goalService },
        { provide: Router, useValue: router },
        { provide: CareerGrowthStateService, useValue: careerGrowthStateService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(JobSpecFitComponent);
    component = fixture.componentInstance;
  });

  it('creates candidate goals from the strongest fit gaps and routes to the active queue when the growth plan is accepted', () => {
    component.reviewedFit = {
      analysisId: 'analysis-1',
      result: { facts: [] },
      matches: {},
      verdict: { label: 'Needs work', summary: 'You are below target for the role.', strong: 1, partial: 2, missing: 3, unknown: 0 },
      gaps: [
        { factId: '1', requirement: 'Kafka', explanation: 'Kafka experience is missing.', suggestedAction: 'Learn Kafka and build a streaming project.' },
        { factId: '2', requirement: 'Cloud', explanation: 'Cloud architecture is missing.', suggestedAction: 'Get cloud-ready and deploy a small app.' },
      ],
      interviewTips: [],
      reviewed: true,
    } as any;

    component.acceptGrowthPlan();

    expect(goalService.createGoal).toHaveBeenCalledTimes(2);
    expect(goalService.createGoal.calls.allArgs()[0][0].title).toContain('Kafka');
    expect(router.navigate).toHaveBeenCalledWith(['/career-development/goals']);
  });

  it('keeps the analysis history without creating a queue when the growth plan is declined', () => {
    component.reviewedFit = {
      analysisId: 'analysis-2',
      result: { facts: [] },
      matches: {},
      verdict: { label: 'Below target', summary: 'You need more proof for the role.', strong: 1, partial: 1, missing: 3, unknown: 0 },
      gaps: [{ factId: '3', requirement: 'Security', explanation: 'Security knowledge is missing.', suggestedAction: 'Study secure design patterns.' }],
      interviewTips: [],
      reviewed: true,
    } as any;

    component.declineGrowthPlan();

    expect(goalService.createGoal).not.toHaveBeenCalled();
    expect(component.planDecision).toBe('declined');
    expect(component.planDecisionMessage).toContain('declined');
  });

  it('compares two selected scans and surfaces recurring weak points', () => {
    component.scans = [
      {
        id: 'scan-a',
        scopeType: 'CANDIDATE',
        interactionId: null,
        status: 'DONE',
        failureReason: null,
        superseded: false,
        createdAt: '2026-11-11T09:00:00Z',
        updatedAt: '2026-11-11T09:00:00Z',
      },
      {
        id: 'scan-b',
        scopeType: 'CANDIDATE',
        interactionId: null,
        status: 'DONE',
        failureReason: null,
        superseded: false,
        createdAt: '2026-11-12T09:00:00Z',
        updatedAt: '2026-11-12T09:00:00Z',
      },
    ];
    component.toggleScanSelection('scan-a', true);
    component.toggleScanSelection('scan-b', true);

    jobSpecAnalysisService.getFitForCandidateScan.and.callFake((scanId: string) => {
      if (scanId === 'scan-a') {
        return of({
          scanId: 'scan-a',
          assessedAt: '2026-11-11T10:00:00Z',
          fromSnapshot: true,
          fit: {
            analysisId: 'analysis-a',
            result: { facts: [] },
            matches: {},
            verdict: { label: 'Needs work', summary: 'Role A', strong: 2, partial: 1, missing: 2, unknown: 0 },
            gaps: [
              { factId: 'a-1', requirement: 'Kafka', explanation: 'Missing Kafka exposure', suggestedAction: 'Build a Kafka stream project.' },
              { factId: 'a-2', requirement: 'AWS', explanation: 'Missing cloud production depth', suggestedAction: 'Deploy an AWS production-ready service.' },
            ],
            interviewTips: [],
            reviewed: true,
          }
        } as any);
      }

      return of({
        scanId: 'scan-b',
        assessedAt: '2026-11-12T10:00:00Z',
        fromSnapshot: true,
        fit: {
          analysisId: 'analysis-b',
          result: { facts: [] },
          matches: {},
          verdict: { label: 'Needs work', summary: 'Role B', strong: 1, partial: 2, missing: 3, unknown: 0 },
          gaps: [
            { factId: 'b-1', requirement: 'Kafka', explanation: 'Kafka project evidence missing', suggestedAction: 'Build a Kafka stream project.' },
            { factId: 'b-2', requirement: 'Leadership', explanation: 'Leadership examples are weak', suggestedAction: 'Lead a delivery initiative end-to-end.' },
          ],
          interviewTips: [],
          reviewed: true,
        }
      } as any);
    });

    component.compareSelectedScans();

    expect(component.comparisonResult).not.toBeNull();
    expect(component.comparisonResult?.recurringWeakPoints.length).toBe(1);
    expect(component.comparisonResult?.recurringWeakPoints[0].requirement).toBe('Kafka');
    expect(component.comparisonResult?.recurringWeakPoints[0].occurrenceCount).toBe(2);
  });

  it('creates focus goals from recurring comparison weak points', () => {
    component.comparisonResult = {
      firstScanId: 'scan-a',
      secondScanId: 'scan-b',
      firstLabel: 'Standalone 11/11/2026',
      secondLabel: 'Standalone 11/12/2026',
      firstFit: {
        analysisId: 'analysis-a',
        result: { facts: [] },
        matches: {},
        verdict: { label: 'Needs work', summary: 'Role A', strong: 2, partial: 1, missing: 2, unknown: 0 },
        gaps: [],
        interviewTips: [],
        reviewed: true,
      },
      secondFit: {
        analysisId: 'analysis-b',
        result: { facts: [] },
        matches: {},
        verdict: { label: 'Needs work', summary: 'Role B', strong: 1, partial: 2, missing: 3, unknown: 0 },
        gaps: [],
        interviewTips: [],
        reviewed: true,
      },
      recurringWeakPoints: [
        {
          key: 'kafka',
          requirement: 'Kafka',
          suggestedAction: 'Build a Kafka stream project.',
          occurrenceCount: 2,
          scanLabels: ['Standalone 11/11/2026', 'Standalone 11/12/2026'],
        },
      ],
    };

    component.acceptComparisonGrowthPlan();

    expect(goalService.createGoal).toHaveBeenCalledTimes(1);
    expect(goalService.createGoal.calls.mostRecent().args[0].title).toContain('Kafka');
    expect(router.navigate).toHaveBeenCalledWith(['/career-development/goals']);
  });

  it('renders guided empty-state guidance when no scans exist', () => {
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No scans yet');
    expect(text).toContain('Upload your first job spec to start role-fit tracking and recurring weak-point comparisons.');
  });

  it('updates selection hint text as scan selection changes', () => {
    expect(component.getScanSelectionHint()).toContain('Select two completed scans');

    component.toggleScanSelection('scan-1', true);
    expect(component.getScanSelectionHint()).toContain('Select one more completed scan');

    component.toggleScanSelection('scan-2', true);
    expect(component.getScanSelectionHint()).toContain('Two scans selected');

    component.clearScanSelection();
    expect(component.getScanSelectionHint()).toContain('Select two completed scans');
  });
});
