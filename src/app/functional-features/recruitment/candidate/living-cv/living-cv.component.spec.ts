import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LivingCvComponent } from './living-cv.component';
import { LivingCvService } from '../services/living-cv.service';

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
          gapReason: null,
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
      skills: [],
      certifications: [],
      goals: [],
      references: []
    }));

    await TestBed.configureTestingModule({
      imports: [LivingCvComponent],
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

  it('should show an empty state when there are no weakness or focus items', () => {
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

  it('should surface the job-spec fit upload inside the Living CV experience', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Choose job spec');
  });

  it('should point profile-strength actions at the active profile route', () => {
    const actions = component.getRecommendedActions();
    const biographyAction = actions.find(action => action.text.includes('Add a biography'));

    expect(biographyAction).toBeDefined();
    expect(biographyAction?.href).toBe('/profile');
  });
});
