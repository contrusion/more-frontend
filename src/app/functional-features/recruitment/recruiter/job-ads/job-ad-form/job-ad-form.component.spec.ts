import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { JobAdFormComponent } from './job-ad-form.component';
import { JobAdService } from '../services/job-ad.service';
import { ExperienceLevel, ImportanceLevel, JobType } from '../models/job-advertisement.model';

describe('JobAdFormComponent', () => {
  let component: JobAdFormComponent;
  let fixture: ComponentFixture<JobAdFormComponent>;
  let jobAdService: jasmine.SpyObj<JobAdService>;

  beforeEach(async () => {
    jobAdService = jasmine.createSpyObj('JobAdService', ['getAvailableSkills', 'getAvailableBenefits', 'uploadJobSpec', 'create', 'update']);
    jobAdService.getAvailableSkills.and.returnValue(of([]));
    jobAdService.getAvailableBenefits.and.returnValue(of([]));
    jobAdService.uploadJobSpec.and.returnValue(of({
      facts: [
        { category: 'TITLE', value: 'Senior Java Developer' },
        { category: 'LOCATION', value: 'Cape Town' },
        { category: 'SENIORITY', value: 'Senior' },
        { category: 'EMPLOYMENT_TYPE', value: 'Full Time' },
        { category: 'SKILL', value: 'Java' },
        { category: 'SKILL', value: 'Spring Boot' },
        { category: 'CERTIFICATION', value: 'AWS Solutions Architect' },
      ],
      categories: [],
    }));

    await TestBed.configureTestingModule({
      imports: [JobAdFormComponent],
      providers: [{ provide: JobAdService, useValue: jobAdService }],
    }).compileComponents();

    fixture = TestBed.createComponent(JobAdFormComponent);
    component = fixture.componentInstance;
    component.availableSkills.set([
      { id: 'java', name: 'Java' },
      { id: 'spring', name: 'Spring Boot' },
    ] as any);
    fixture.detectChanges();
  });

  it('should populate the draft from an uploaded job specification before save', () => {
    const file = new File(['hello'], 'spec.txt', { type: 'text/plain' });

    component.onJobSpecSelected({ target: { files: [file], value: '' } } as any);

    expect(jobAdService.uploadJobSpec).toHaveBeenCalledWith(file);
    expect(component.title).toBe('Senior Java Developer');
    expect(component.location).toBe('Cape Town');
    expect(component.experienceLevel).toBe(ExperienceLevel.SENIOR);
    expect(component.jobType).toBe(JobType.FULL_TIME);
    expect(component.selectedSkills.map((skill) => skill.skillName)).toContain('Java');
    expect(component.selectedSkills.some((skill) => skill.importanceLevel === ImportanceLevel.REQUIRED)).toBeTrue();
    expect(component.uploadStatus()).toContain('Draft populated');
  });
});
