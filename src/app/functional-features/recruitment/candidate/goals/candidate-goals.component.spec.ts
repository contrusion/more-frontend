import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { CandidateGoalsComponent } from './candidate-goals.component';
import { GoalService } from '../services/goal.service';
import { MilestoneService } from '../services/milestone.service';
import { CareerGrowthStateService } from '../services/career-growth-state.service';

describe('CandidateGoalsComponent', () => {
  let component: CandidateGoalsComponent;
  let fixture: ComponentFixture<CandidateGoalsComponent>;
  let goalService: jasmine.SpyObj<GoalService>;
  let milestoneService: jasmine.SpyObj<MilestoneService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    goalService = jasmine.createSpyObj('GoalService', ['getGoals', 'createGoal', 'updateGoal', 'deleteGoal', 'reopenGoal']);
    milestoneService = jasmine.createSpyObj('MilestoneService', ['createMilestone']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    goalService.getGoals.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [CandidateGoalsComponent],
      providers: [
        { provide: GoalService, useValue: goalService },
        { provide: MilestoneService, useValue: milestoneService },
        { provide: Router, useValue: router },
        CareerGrowthStateService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CandidateGoalsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('routes back to the role-fit diagnosis when the candidate wants to review their fit again', () => {
    component.navigateToRoleFit();

    expect(router.navigate).toHaveBeenCalledWith(['/jobs/job-spec-fit']);
  });

  it('routes the candidate to the challenges practice lane when they want to sharpen a gap', () => {
    component.navigateToChallenges();

    expect(router.navigate).toHaveBeenCalledWith(['/career-development/challenges']);
  });

  it('routes the candidate to the assessment lane when they want to verify a skill', () => {
    component.navigateToAssessments();

    expect(router.navigate).toHaveBeenCalledWith(['/career-development/assessments']);
  });

  it('shows the accepted role-fit plan banner when a decision is persisted', () => {
    window.localStorage.setItem('job-spec-fit-plan-decision', 'accepted');

    component.ngOnInit();
    fixture.detectChanges();

    expect(component.planDecision).toBe('accepted');
    expect(component.hasAcceptedPlanDecision).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Role-fit plan accepted');
  });

  it('does not show the accepted plan banner after a decline decision', () => {
    window.localStorage.setItem('job-spec-fit-plan-decision', 'declined');

    component.ngOnInit();
    fixture.detectChanges();

    expect(component.planDecision).toBe('declined');
    expect(component.hasAcceptedPlanDecision).toBeFalse();
    expect(fixture.nativeElement.textContent).not.toContain('Role-fit plan accepted');
  });
});
