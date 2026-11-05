import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import {
  ExtractionCategory,
  ExtractionFamily,
  ExtractionPromptConfig,
  ExtractionPromptPreview,
  ExtractionPromptVersionDetail,
  ExtractionPromptVersionSummary
} from './ml-extraction-prompt.model';
import { MlExtractionPromptService } from './ml-extraction-prompt.service';
import { extractErrorMessages } from './ml-prompt-error.util';

type CategoryControls = {
  key: FormControl<string>;
  displayName: FormControl<string>;
  description: FormControl<string>;
  valueType: FormControl<string>;
  semanticRole: FormControl<string>;
  enabled: FormControl<boolean>;
  sortOrder: FormControl<number>;
  group: FormControl<string>;
  requirementLevel: FormControl<string>;
  matchType: FormControl<string>;
};

type CategoryForm = FormGroup<CategoryControls>;
type ExtractionTab = 'prompt' | 'labels' | 'preview' | 'versions';

@Component({
  selector: 'app-ml-extraction-prompts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, ReactiveFormsModule, ButtonModule, CheckboxModule, TagModule, TextareaModule],
  templateUrl: './ml-extraction-prompts.component.html',
  styleUrls: ['./ml-prompt-shared.css', './ml-extraction-prompts.component.css']
})
export class MlExtractionPromptsComponent implements OnInit {
  private readonly service = inject(MlExtractionPromptService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly family = signal<ExtractionFamily>('JOB_SPEC');
  readonly title = computed(() => this.family() === 'JOB_SPEC' ? 'Job Spec Extraction' : 'Opportunity Email Extraction');
  readonly config = signal<ExtractionPromptConfig | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly publishing = signal(false);
  readonly errors = signal<string[]>([]);
  readonly successMessage = signal<string | null>(null);
  readonly tabs: { id: ExtractionTab; label: string }[] = [
    { id: 'prompt', label: 'Prompt text' },
    { id: 'labels', label: 'Labels' },
    { id: 'preview', label: 'Preview' },
    { id: 'versions', label: 'Versions' }
  ];
  readonly tab = signal<ExtractionTab>('prompt');
  readonly preview = signal<ExtractionPromptPreview | null>(null);
  readonly previewLoading = signal(false);
  readonly versions = signal<ExtractionPromptVersionSummary[]>([]);
  readonly versionsLoading = signal(false);
  readonly selectedVersion = signal<ExtractionPromptVersionDetail | null>(null);
  readonly restoring = signal(false);

  readonly form = this.fb.group({
    instructions: this.fb.nonNullable.control('', [Validators.required]),
    categories: this.fb.array<CategoryForm>([])
  });

  get categoryForms(): FormArray<CategoryForm> {
    return this.form.controls.categories;
  }

  ngOnInit(): void {
    const routeFamily: unknown = this.route.snapshot.data['family'];
    if (routeFamily === 'JOB_SPEC' || routeFamily === 'OPPORTUNITY_EMAIL') {
      this.family.set(routeFamily);
    }
    this.loadConfig();
  }

  loadConfig(): void {
    const requestedFamily = this.family();
    this.loading.set(true);
    this.errors.set([]);
    this.service.getDraft(requestedFamily).subscribe({
      next: config => {
        if (this.family() !== requestedFamily) {
          return;
        }
        this.setConfig(config);
        this.loading.set(false);
      },
      error: err => {
        if (this.family() !== requestedFamily) {
          return;
        }
        this.errors.set(extractErrorMessages(err, 'Could not load extraction configuration.'));
        this.loading.set(false);
      }
    });
  }

  saveDraft(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errors.set([]);
    this.successMessage.set(null);
    const request = this.form.getRawValue();
    this.service.saveDraft(this.family(), {
      instructions: request.instructions,
      categories: request.categories as ExtractionCategory[]
    }).subscribe({
      next: config => {
        this.setConfig(config);
        this.saving.set(false);
        this.successMessage.set('Draft saved. Publish it when it is ready to use.');
      },
      error: err => {
        this.saving.set(false);
        this.errors.set(extractErrorMessages(err, 'Could not save the extraction draft.'));
      }
    });
  }

  publish(): void {
    const current = this.config();
    if (!current || current.validationErrors.length > 0 || !current.unpublishedChanges || this.form.dirty) {
      return;
    }
    this.publishing.set(true);
    this.errors.set([]);
    this.successMessage.set(null);
    this.service.publish(this.family(), { note: '' }).subscribe({
      next: config => {
        this.setConfig(config);
        this.publishing.set(false);
        this.successMessage.set('Extraction prompts published. Restart the API for the running version to update.');
        if (this.tab() === 'versions') {
          this.loadVersions();
        }
      },
      error: err => {
        this.publishing.set(false);
        this.errors.set(extractErrorMessages(err, 'Could not publish the extraction prompts.'));
      }
    });
  }

  canPublish(): boolean {
    const current = this.config();
    return !!current && current.unpublishedChanges && current.validationErrors.length === 0 && !this.form.dirty;
  }

  selectTab(tab: ExtractionTab): void {
    this.tab.set(tab);
    if (tab === 'preview') {
      this.loadPreview();
    } else if (tab === 'versions') {
      this.loadVersions();
    }
  }

  loadPreview(): void {
    this.previewLoading.set(true);
    this.service.getPreview(this.family()).subscribe({
      next: preview => {
        this.preview.set(preview);
        this.previewLoading.set(false);
      },
      error: err => {
        this.errors.set(extractErrorMessages(err, 'Could not render the extraction preview.'));
        this.previewLoading.set(false);
      }
    });
  }

  loadVersions(): void {
    this.versionsLoading.set(true);
    this.selectedVersion.set(null);
    this.service.getVersions(this.family()).subscribe({
      next: versions => {
        this.versions.set(versions);
        this.versionsLoading.set(false);
      },
      error: err => {
        this.errors.set(extractErrorMessages(err, 'Could not load extraction version history.'));
        this.versionsLoading.set(false);
      }
    });
  }

  viewVersion(version: ExtractionPromptVersionSummary): void {
    this.service.getVersion(this.family(), version.versionNumber).subscribe({
      next: detail => this.selectedVersion.set(detail),
      error: err => this.errors.set(extractErrorMessages(err, 'Could not load that extraction version.'))
    });
  }

  closeVersion(): void {
    this.selectedVersion.set(null);
  }

  restore(version: ExtractionPromptVersionSummary): void {
    this.restoring.set(true);
    this.errors.set([]);
    this.service.restoreToDraft(this.family(), version.versionNumber).subscribe({
      next: config => {
        this.setConfig(config);
        this.restoring.set(false);
        this.successMessage.set(`Version ${version.versionNumber} copied into the draft. Review it and publish to use it.`);
        this.loadVersions();
      },
      error: err => {
        this.restoring.set(false);
        this.errors.set(extractErrorMessages(err, 'Could not restore that extraction version.'));
      }
    });
  }

  private setConfig(config: ExtractionPromptConfig): void {
    this.config.set(config);
    this.form.controls.instructions.setValue(config.instructions);
    this.categoryForms.clear({ emitEvent: false });
    for (const category of config.categories) {
      this.categoryForms.push(this.createCategoryForm(category), { emitEvent: false });
    }
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private createCategoryForm(category: ExtractionCategory): CategoryForm {
    return this.fb.group({
      key: this.fb.nonNullable.control(category.key),
      displayName: this.fb.nonNullable.control(category.displayName),
      description: this.fb.nonNullable.control(category.description, [Validators.required]),
      valueType: this.fb.nonNullable.control(category.valueType),
      semanticRole: this.fb.nonNullable.control(category.semanticRole),
      enabled: this.fb.nonNullable.control(category.enabled),
      sortOrder: this.fb.nonNullable.control(category.sortOrder),
      group: this.fb.nonNullable.control(category.group ?? 'OTHER'),
      requirementLevel: this.fb.nonNullable.control(category.requirementLevel ?? 'NONE'),
      matchType: this.fb.nonNullable.control(category.matchType ?? 'NONE')
    });
  }
}