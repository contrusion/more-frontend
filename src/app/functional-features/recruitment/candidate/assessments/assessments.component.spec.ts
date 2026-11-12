import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import { CandidateSkillService } from '../services/candidate-skill.service';
import { AssessmentsComponent } from './assessments.component';

describe('AssessmentsComponent', () => {
  let component: AssessmentsComponent;
  let fixture: ComponentFixture<AssessmentsComponent>;
  let skillService: jasmine.SpyObj<CandidateSkillService>;

  beforeEach(async () => {
    skillService = jasmine.createSpyObj('CandidateSkillService', ['update']);
    skillService.update.and.returnValue(of({ id: 'user-skill-1', isVerified: true } as any));

    await TestBed.configureTestingModule({
      imports: [AssessmentsComponent],
      providers: [
        { provide: CandidateSkillService, useValue: skillService },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ verificationMode: 'skill', userSkillId: 'user-skill-1', skillName: 'Java', skillId: 'catalog-skill-1' })) } },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AssessmentsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should keep the persisted user-skill id when the verification route is opened', () => {
    expect(component.selectedSkill()?.userSkillId).toBe('user-skill-1');
    expect(component.selectedSkill()?.name).toBe('Java');
  });

  it('should mark the selected skill as verified after a passing assessment', () => {
    component.startVerification();
    component.recordAnswer(0);
    component.recordAnswer(0);
    component.recordAnswer(0);

    expect(skillService.update).toHaveBeenCalledWith('user-skill-1', jasmine.objectContaining({ isVerified: true }));
    expect(component.verificationResult()).toBe('passed');
  });
});