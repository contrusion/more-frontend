import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { LivingCvComponent } from './living-cv.component';
import { LivingCvService } from '../services/living-cv.service';
import { GoalCategory, GoalStatus } from '../models/goal.model';

describe('LivingCvService', () => {
  it('should derive focus areas from the live Living CV payload instead of the missing interaction-insights endpoint', (done) => {
    const http = jasmine.createSpyObj('HttpClient', ['get']);
    const livingCv = {
      profile: {
        firstName: 'Jane',
        lastName: 'Doe',
        jobTitle: 'Engineer',
        industry: 'Tech',
        biography: 'Built product teams',
        publicAlias: 'jdoe',
        profileImageUrl: null,
        linkedinUrl: null,
        portfolioUrl: null
      },
      marketReadinessTier: 'GOLD',
      isAllStar: false,
      lastUpdated: '2025-01-01',
      stats: {
        completedGoals: 0,
        totalGoals: 0,
        totalMilestones: 0,
        verifiedProofItems: 0
      },
      workExperience: [{
        id: 'job-1',
        companyName: 'Alpha',
        jobTitle: 'Engineer',
        employmentType: 'FULL_TIME',
        startDate: '2023-01-01',
        endDate: '2023-06-30',
        isCurrent: false,
        location: 'Cape Town',
        description: null,
        gapReason: null,
        includeInCv: true,
        isBigCompany: false,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-06-30T00:00:00Z'
      }, {
        id: 'job-2',
        companyName: 'Beta',
        jobTitle: 'Senior Engineer',
        employmentType: 'FULL_TIME',
        startDate: '2023-07-01',
        endDate: null,
        isCurrent: true,
        location: 'Johannesburg',
        description: null,
        gapReason: null,
        includeInCv: true,
        isBigCompany: true,
        createdAt: '2023-07-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z'
      }],
      education: [],
      skills: [{
        id: 'skill-1',
        skillName: 'Java',
        skillId: 'java',
        proficiencyLevel: 'BEGINNER',
        categories: ['LANGUAGE'],
        verified: false,
        yearsOfExperience: 0,
        endorsements: 0,
        createdAt: '2024-12-01',
        updatedAt: '2024-12-01'
      }],
      certifications: [],
      goals: [],
      references: []
    } as any;

    http.get.and.callFake((url: string) => {
      if (url.includes('/living-cv')) {
        return of(livingCv);
      }
      return throwError(() => new Error(`Unexpected endpoint: ${url}`));
    });

    const service = new LivingCvService(http as any);
    service.getWeaknessesAndFocusAreas().subscribe(summary => {
      expect(summary.skillGaps.length).toBe(1);
      expect(summary.dealBreakers.length).toBe(0);
      expect(summary.skillGaps[0].name).toBe('Java');
      done();
    });
  });
});

describe('LivingCvComponent', () => {
  let component: LivingCvComponent;
  let fixture: ComponentFixture<LivingCvComponent>;

  beforeEach(async () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2025-01-01'));

    const service = jasmine.createSpyObj('LivingCvService', ['getLivingCv', 'getWeaknessesAndFocusAreas']);
    service.getWeaknessesAndFocusAreas.and.returnValue(of({
      skillGaps: [
        { id: 'g1', name: 'System Design', type: 'SKILL', occurrenceCount: 3, lastSeen: '2024-12-15', severity: 'BLOCKED', suggestedAction: 'Add a system design goal', opportunityTitles: ['Platform Engineer'] }
      ],
      dealBreakers: [
        { id: 'd1', name: 'Location flexibility', type: 'DEAL_BREAKER', occurrenceCount: 2, lastSeen: '2024-12-18', severity: 'CONCERN', suggestedAction: 'Update your location preferences', opportunityTitles: ['Senior Frontend'] }
      ],
      lastUpdated: '2024-12-18'
    }));
    service.getLivingCv.and.returnValue(of({
      profile: {
        firstName: 'Jane',
        lastName: 'Doe',
        jobTitle: 'Engineer',
        industry: 'Tech',
        biography: 'Built product teams',
        publicAlias: 'jdoe',
        profileImageUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
      },
      marketReadinessTier: 'GOLD',
      isAllStar: false,
      lastUpdated: '2024-12-31',
      stats: {
        completedGoals: 2,
        totalGoals: 4,
        totalMilestones: 6,
        verifiedProofItems: 4,
      },
      workExperience: [
        {
          id: '1',
          companyName: 'Alpha',
          jobTitle: 'Engineer',
          employmentType: 'FULL_TIME',
          startDate: '2023-01-01',
          endDate: '2024-01-01',
          isCurrent: false,
          location: 'Cape Town',
          description: null,
          gapReason: 'Career break after maternity leave',
          includeInCv: true,
          isBigCompany: false,
          createdAt: '2023-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        },
        {
          id: '2',
          companyName: 'Beta',
          jobTitle: 'Senior Engineer',
          employmentType: 'FULL_TIME',
          startDate: '2024-06-01',
          endDate: null,
          isCurrent: true,
          location: 'Johannesburg',
          description: null,
          gapReason: null,
          includeInCv: true,
          isBigCompany: true,
          createdAt: '2024-06-01T00:00:00Z',
          updatedAt: '2025-01-01T00:00:00Z'
        },
        {
          id: '3',
          companyName: 'Gamma',
          jobTitle: 'Lead',
          employmentType: 'FULL_TIME',
          startDate: '2022-01-01',
          endDate: '2023-06-01',
          isCurrent: false,
          location: 'Remote',
          description: null,
          gapReason: null,
          includeInCv: true,
          isBigCompany: true,
          createdAt: '2022-01-01T00:00:00Z',
          updatedAt: '2023-06-01T00:00:00Z'
        }
      ],
      education: [],
      skills: [{
        id: 'skill-1',
        skillName: 'System Design',
        skillId: 'system-design',
        proficiencyLevel: 'BEGINNER',
        categories: ['ARCHITECTURE'],
        verified: false,
        yearsOfExperience: 0,
        endorsements: 0,
        createdAt: '2024-12-01',
        updatedAt: '2024-12-01'
      }],
      certifications: [],
      goals: [],
      references: []
    }));

    await TestBed.configureTestingModule({
      imports: [LivingCvComponent, RouterTestingModule],
      providers: [{ provide: LivingCvService, useValue: service }]
    }).compileComponents();

    fixture = TestBed.createComponent(LivingCvComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
  });

  it('should calculate average tenure and big-company count from work history', () => {
    expect(component.averageTenureMonths()).toBe(12);
    expect(component.totalBigCompanies()).toBe(2);
    expect(component.formatTenure(12)).toBe('1y');
  });

  it('should surface the candidate-only weakness and focus summary', () => {
    const summary = component.getWeaknessFocusSummary();
    expect(summary.skillGaps.length).toBe(1);
    expect(summary.dealBreakers.length).toBe(1);
    expect(summary.skillGaps[0].name).toBe('System Design');
    expect(summary.dealBreakers[0].type).toBe('DEAL_BREAKER');
  });

  it('should merge overdue goals and weak market readiness into the live summary', () => {
    const updatedCv = {
      ...component.cv()!,
      marketReadinessTier: 'BRONZE',
      marketReadinessScore: 380,
      goals: [{
        id: 'goal-1',
        title: 'Complete system design sprint',
        description: 'Finish the architecture sprint',
        category: GoalCategory.SKILL,
        targetDate: '2024-12-01',
        status: GoalStatus.IN_PROGRESS,
        isPublic: true,
        createdAt: '2024-01-01',
        updatedAt: '2024-12-15',
        milestones: []
      }]
    } as any;

    component.cv.set(updatedCv);
    component.weaknessFocus.set((component as any).buildWeaknessFocusSummary(updatedCv));

    const summary = component.getWeaknessFocusSummary();
    expect(summary.dealBreakers.some(item => item.name.includes('Market readiness'))).toBeTrue();
    expect(summary.dealBreakers.some(item => item.name.includes('goal'))).toBeTrue();
  });

  it('should show an empty state when there are no weakness or focus items', () => {
    component.weaknessFocus.set({ skillGaps: [], dealBreakers: [], lastUpdated: null });
    expect(component.hasWeaknessFocusData()).toBeFalse();
    expect(component.weaknessFocusGroups().length).toBe(0);
  });

  it('should not fabricate focus items when the backend returns an empty summary', () => {
    component.cv.set({
      profile: {
        firstName: 'Jane',
        lastName: 'Doe',
        jobTitle: 'Engineer',
        industry: 'Tech',
        biography: 'Built product teams',
        publicAlias: 'jdoe',
        profileImageUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
      },
      marketReadinessTier: 'GOLD',
      isAllStar: false,
      lastUpdated: '2024-12-31',
      stats: {
        completedGoals: 0,
        totalGoals: 0,
        totalMilestones: 0,
        verifiedProofItems: 0,
      },
      workExperience: [],
      education: [],
      skills: [],
      certifications: [],
      goals: [],
      references: []
    } as any);

    component.weaknessFocus.set({ skillGaps: [], dealBreakers: [], lastUpdated: null });

    expect(component.hasWeaknessFocusData()).toBeFalse();
    expect(component.weaknessFocusGroups().length).toBe(0);
  });

  it('should expose weaknesses in the visible summary navigation', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Weaknesses');
    const summary = fixture.nativeElement.querySelectorAll('.cv-hero__stat-label');
    expect(Array.from(summary).some(el => (el as Element).textContent?.trim() === 'Weaknesses')).toBeTrue();
  });

  it('should surface the job-spec fit prompt inside the Living CV experience', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Compare a job description against your Living CV');
    expect(text).toContain('Start assessment');
  });

  it('should point profile-strength actions at the active profile route', () => {
    component.cv.set({
      ...component.cv()!,
      profile: { ...component.cv()!.profile, biography: null }
    });

    const actions = component.getRecommendedActions();
    const biographyAction = actions.find(action => action.text.includes('Add a biography'));

    expect(biographyAction).toBeDefined();
    expect(biographyAction?.href).toBe('/profile');
  });
});
