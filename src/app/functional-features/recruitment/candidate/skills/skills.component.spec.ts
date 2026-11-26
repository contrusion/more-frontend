import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';
import { SkillsComponent } from './skills.component';
import { CandidateSkillService } from '../services/candidate-skill.service';

describe('SkillsComponent', () => {
  let fixture: ComponentFixture<SkillsComponent>;
  let component: SkillsComponent;
  const skillService = jasmine.createSpyObj('CandidateSkillService', ['getAll']);

  beforeEach(async () => {
    skillService.getAll.and.returnValue(of([
      {
        id: 'skill-1',
        skillId: 'skill-123',
        skillName: 'Angular',
        skillCategory: 'Frontend',
        proficiencyLevel: 'INTERMEDIATE',
        yearsExperience: 2,
        isVerified: false,
        endorsementCount: 0,
        includeInCv: true,
        lastUsed: '2025-06-01',
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z'
      }
    ]));

    await TestBed.configureTestingModule({
      imports: [SkillsComponent, RouterTestingModule],
      providers: [{ provide: CandidateSkillService, useValue: skillService }]
    }).compileComponents();

    fixture = TestBed.createComponent(SkillsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should show a verify action for unverified skills', () => {
    const button = fixture.nativeElement.querySelector('[data-testid="verify-skill-btn"]');
    expect(button).toBeTruthy();
    expect(button.textContent).toContain('Verify');
    expect(button.classList.contains('btn-verify')).toBeTrue();
  });

  it('should render verified skills as green text without a filled status pill', () => {
    component.items = [{
      ...component.items[0],
      isVerified: true,
      endorsementCount: 0,
      includeInCv: true
    }];
    fixture.detectChanges();

    const verifiedText = fixture.nativeElement.querySelector('.verified-text');
    expect(verifiedText).toBeTruthy();
    expect(verifiedText.textContent).toContain('Verified');
    expect(fixture.nativeElement.querySelector('.tag--verified')).toBeNull();
  });
});
