import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MlExtractionPromptsComponent } from './ml-extraction-prompts.component';
import { MlExtractionPromptService } from './ml-extraction-prompt.service';
import { ExtractionFamily, ExtractionPromptConfig } from './ml-extraction-prompt.model';

describe('MlExtractionPromptsComponent', () => {
  let fixture: ComponentFixture<MlExtractionPromptsComponent>;
  let component: MlExtractionPromptsComponent;
  let service: jasmine.SpyObj<MlExtractionPromptService>;
  const routeSnapshot = { data: { family: 'JOB_SPEC' } };

  const config = (family: ExtractionFamily = 'JOB_SPEC', overrides: Partial<ExtractionPromptConfig> = {}): ExtractionPromptConfig => ({
    family,
    instructions: 'Extract structured job details.',
    categories: [{
      key: 'ROLE_TITLE',
      displayName: 'Role title',
      description: 'The position name',
      valueType: 'STRING',
      semanticRole: 'JOB_TITLE',
      enabled: true,
      sortOrder: 1
    }],
    publishedVersion: 4,
    runningVersion: 3,
    unpublishedChanges: true,
    restartPending: true,
    validationErrors: [],
    ...overrides
  });

  beforeEach(async () => {
    routeSnapshot.data.family = 'JOB_SPEC';
    service = jasmine.createSpyObj('MlExtractionPromptService', [
      'getDraft', 'saveDraft', 'publish', 'getPreview', 'getVersions', 'getVersion', 'restoreToDraft'
    ]);
    service.getDraft.and.returnValue(of(config()));
    service.saveDraft.and.returnValue(of(config()));
    service.publish.and.returnValue(of(config('JOB_SPEC', {
      publishedVersion: 5,
      unpublishedChanges: false,
      restartPending: true
    })));
    service.getPreview.and.returnValue(of({ prompt: 'Rendered job spec prompt', validationErrors: [] }));
    service.getVersions.and.returnValue(of([]));
    service.getVersion.and.returnValue(of({
      version: {
        id: 'version-4', versionNumber: 4, note: 'Reviewed', publishedBy: 'admin',
        publishedAt: '2026-11-02T10:00:00', running: true
      },
      instructions: 'Historical instructions',
      categories: config().categories,
      renderedPrompt: 'Historical rendered prompt'
    }));
    service.restoreToDraft.and.returnValue(of(config()));

    await TestBed.configureTestingModule({
      imports: [MlExtractionPromptsComponent],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: routeSnapshot } }]
    })
      .overrideProvider(MlExtractionPromptService, { useValue: service })
      .compileComponents();

    fixture = TestBed.createComponent(MlExtractionPromptsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the route-selected job spec configuration and displays its status and category metadata', () => {
    expect(service.getDraft).toHaveBeenCalledWith('JOB_SPEC');
    expect(component.config()?.runningVersion).toBe(3);
    expect(component.loading()).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Restart pending');
    expect(fixture.nativeElement.textContent).toContain('Latest published');
    expect(fixture.nativeElement.textContent).toContain('v4');
    expect(fixture.nativeElement.textContent).toContain('Job Spec Extraction');

    const labelsTab = fixture.nativeElement.querySelector('[role="tab"]#extraction-tab-labels') as HTMLButtonElement;
    labelsTab.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('ROLE_TITLE');
    expect(fixture.nativeElement.textContent).toContain('STRING');
    expect(fixture.nativeElement.textContent).toContain('JOB_TITLE');
  });

  it('shows the Prompt text, Labels, Preview, and Versions tabs and switches to labels', () => {
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    expect(buttons.map(button => button.textContent?.trim())).toEqual(['Prompt text', 'Labels', 'Preview', 'Versions']);

    buttons[1].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Extraction labels');
    expect(fixture.nativeElement.textContent).toContain('ROLE_TITLE');
  });

  it('loads and displays a rendered preview when Preview is selected', () => {
    const previewTab = fixture.nativeElement.querySelector('[role="tab"]#extraction-tab-preview') as HTMLButtonElement;
    previewTab.click();
    fixture.detectChanges();

    expect(service.getPreview).toHaveBeenCalledWith('JOB_SPEC');
    expect(fixture.nativeElement.textContent).toContain('Rendered job spec prompt');
  });

  it('loads version history and supports viewing and restoring a version', () => {
    const version = {
      id: 'version-4', versionNumber: 4, note: 'Reviewed', publishedBy: 'admin',
      publishedAt: '2026-11-02T10:00:00', running: true
    };
    service.getVersions.and.returnValue(of([version]));
    const versionTab = fixture.nativeElement.querySelector('[role="tab"]#extraction-tab-versions') as HTMLButtonElement;
    versionTab.click();
    fixture.detectChanges();

    expect(service.getVersions).toHaveBeenCalledWith('JOB_SPEC');
    expect(fixture.nativeElement.textContent).toContain('Version 4');
    expect(fixture.nativeElement.textContent).toContain('Reviewed');

    const actionButtons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const viewButton = actionButtons.find(button => button.textContent?.trim() === 'View') as HTMLButtonElement;
    viewButton.click();
    fixture.detectChanges();
    expect(service.getVersion).toHaveBeenCalledWith('JOB_SPEC', 4);
    expect(fixture.nativeElement.textContent).toContain('Historical rendered prompt');

    const restoreButton = actionButtons.find(button => button.textContent?.includes('Restore to draft')) as HTMLButtonElement;
    restoreButton.click();
    fixture.detectChanges();
    expect(service.restoreToDraft).toHaveBeenCalledWith('JOB_SPEC', 4);
    expect(component.successMessage()).toContain('copied into the draft');
  });

  it('loads Opportunity Email Extraction from its route metadata', () => {
    routeSnapshot.data.family = 'OPPORTUNITY_EMAIL';
    service.getDraft.and.returnValue(of(config('OPPORTUNITY_EMAIL')));
    const opportunityFixture = TestBed.createComponent(MlExtractionPromptsComponent);
    opportunityFixture.detectChanges();

    expect(opportunityFixture.componentInstance.family()).toBe('OPPORTUNITY_EMAIL');
    expect(service.getDraft).toHaveBeenCalledWith('OPPORTUNITY_EMAIL');
    expect(opportunityFixture.nativeElement.textContent).toContain('Opportunity Email Extraction');
  });

  it('shows a loading error with a retry action still available', () => {
    service.getDraft.and.returnValue(throwError(() => ({ error: { message: 'Configuration unavailable' } })));
    component.config.set(null);

    component.loadConfig();
    fixture.detectChanges();

    expect(component.errors()).toEqual(['Configuration unavailable']);
    expect(fixture.nativeElement.textContent).toContain('Try again');
  });

  it('saves edited instructions, enabled state, and description as a draft', () => {
    component.form.controls.instructions.setValue('Updated extraction guidance');
    component.categoryForms.at(0).controls.description.setValue('Updated role description');
    component.categoryForms.at(0).controls.enabled.setValue(false);
    const savedConfig = config('JOB_SPEC', {
      instructions: 'Updated extraction guidance',
      categories: [{
        key: 'ROLE_TITLE',
        displayName: 'Role title',
        description: 'Updated role description',
        valueType: 'STRING',
        semanticRole: 'JOB_TITLE',
        enabled: false,
        sortOrder: 1
      }]
    });
    service.saveDraft.and.returnValue(of(savedConfig));

    component.saveDraft();

    expect(service.saveDraft).toHaveBeenCalledWith('JOB_SPEC', {
      instructions: 'Updated extraction guidance',
      categories: [{
        ...savedConfig.categories[0],
        group: 'OTHER',
        requirementLevel: 'NONE',
        matchType: 'NONE'
      }]
    });
    expect(component.config()?.categories[0].enabled).toBeFalse();
    expect(component.successMessage()).toContain('Draft saved');
  });

  it('publishes the saved draft and refreshes the published status', () => {
    component.tab.set('versions');
    component.publish();

    expect(service.publish).toHaveBeenCalledWith('JOB_SPEC', { note: '' });
    expect(service.getVersions).toHaveBeenCalledWith('JOB_SPEC');
    expect(component.config()?.publishedVersion).toBe(5);
    expect(component.config()?.unpublishedChanges).toBeFalse();
    expect(component.successMessage()).toContain('published');
  });

  it('prevents publishing invalid or unsaved changes', () => {
    component.config.set(config('JOB_SPEC', { validationErrors: ['Missing category description'] }));
    expect(component.canPublish()).toBeFalse();
    component.config.set(config());
    component.form.controls.instructions.setValue('Changed but not saved');
    component.form.markAsDirty();
    expect(component.canPublish()).toBeFalse();
    component.publish();

    expect(service.publish).not.toHaveBeenCalled();
  });
});