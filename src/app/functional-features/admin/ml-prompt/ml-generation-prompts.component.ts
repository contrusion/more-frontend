import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import {
  GENERATION_FAMILY_LABELS,
  GenerationFamily,
  GenerationPromptConfig,
  GenerationPromptPreview,
  GenerationPromptVersionDetail,
  GenerationPromptVersionSummary
} from './ml-generation-prompt.model';
import { MlGenerationPromptService } from './ml-generation-prompt.service';

type GenerationTab = 'prompt' | 'preview' | 'versions';

@Component({
  selector: 'app-ml-generation-prompts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, ReactiveFormsModule, ButtonModule, TextareaModule],
  template: `
    <div class="mlp-page">
      <header class="mlp-header">
        <div class="mlp-header__content">
          <div class="mlp-header__text">
            <h1>{{ title() }}</h1>
            <p>Configure the model instructions for this generation task. Changes stay in draft until you publish.</p>
          </div>
          <div class="mlp-header__aside">
            @if (config(); as current) {
              <span class="header-status">
                <span class="header-status__label">Running</span>
                <span class="mlp-status-badge">{{ current.runningVersion === null ? 'none' : 'v' + current.runningVersion }}</span>
              </span>
              <span class="header-status">
                <span class="header-status__label">Latest published</span>
                <span class="mlp-status-badge mlp-status-badge--secondary">{{ current.publishedVersion === null ? 'none' : 'v' + current.publishedVersion }}</span>
              </span>
              @if (current.restartPending) {
                <span class="mlp-status-badge mlp-status-badge--warning">Restart pending</span>
              }
              @if (current.unpublishedChanges) {
                <span class="mlp-status-badge mlp-status-badge--warning">Unpublished changes</span>
              } @else {
                <span class="mlp-status-badge mlp-status-badge--success">Draft matches published</span>
              }
            }
            <button pButton type="button" label="Refresh" icon="pi pi-refresh" class="p-button-outlined header-refresh" [disabled]="loading()" (click)="loadConfig()"></button>
            <button pButton type="button" label="Save draft" icon="pi pi-save" [disabled]="loading() || saving() || form.invalid" [loading]="saving()" (click)="saveDraft()"></button>
            <button pButton type="button" label="Publish" icon="pi pi-cloud-upload" [disabled]="!canPublish() || publishing()" [loading]="publishing()" (click)="publish()"></button>
          </div>
        </div>
      </header>

      <div class="mlp-body">
        @if (errors().length > 0) {
          <div class="error-banner" role="alert">
            @for (message of errors(); track $index) {
              <div>{{ message }}</div>
            }
          </div>
        }
        @if (successMessage(); as message) {
          <div class="success-banner" role="status">{{ message }}</div>
        }

        @if (config(); as current) {
          @if (current.validationErrors.length > 0) {
            <div class="warning-banner" role="alert">
              <strong>The draft cannot be published yet:</strong>
              <ul class="issue-list">
                @for (issue of current.validationErrors; track $index) {
                  <li>{{ issue }}</li>
                }
              </ul>
            </div>
          }
        }

        <div class="filter-section">
          <div class="filter-bar" role="tablist" aria-label="Generation configuration tabs">
            @for (item of tabs; track item.id) {
              <button type="button" class="filter-pill" role="tab"
                      [class.filter-pill--active]="tab() === item.id"
                      [attr.aria-selected]="tab() === item.id"
                      (click)="selectTab(item.id)">{{ item.label }}</button>
            }
          </div>
        </div>

        @if (loading()) {
          <div class="state-block" role="status">
            <div class="spinner"></div>
            <p>Loading generation configuration…</p>
          </div>
        } @else {
          @switch (tab()) {
            @case ('prompt') {
              <section class="panel">
                <h2 class="panel-title">Prompt text</h2>
                <p class="panel-hint">Instructions used to generate the structured response for this model task.</p>
                <label class="field-label" for="generation-instructions">Instructions</label>
                <textarea id="generation-instructions" pTextarea rows="12" [formControl]="form.controls.instructions"></textarea>
                @if (form.controls.instructions.invalid && form.controls.instructions.touched) {
                  <span class="field-error">Instructions are required.</span>
                }
              </section>
            }
            @case ('preview') {
              <section class="panel">
                <h2 class="panel-title">Rendered prompt</h2>
                <p class="panel-hint">The exact instructions that will be sent to the model with the runtime context attached.</p>
                @if (preview(); as currentPreview) {
                  @if (currentPreview.validationErrors.length > 0) {
                    <div class="warning-banner" role="alert">
                      <ul class="issue-list">
                        @for (issue of currentPreview.validationErrors; track $index) {
                          <li>{{ issue }}</li>
                        }
                      </ul>
                    </div>
                  }
                  <pre class="prompt-preview mono">{{ currentPreview.prompt }}</pre>
                } @else {
                  <p class="empty-hint">Rendering preview…</p>
                }
              </section>
            }
            @case ('versions') {
              <section class="panel">
                <h2 class="panel-title">Published versions</h2>
                <p class="panel-hint">Restoring a version copies it into the draft instead of changing the running configuration.</p>
                @if (versions().length === 0) {
                  <p class="empty-hint">Nothing has been published yet. Publish the draft to create version 1.</p>
                }
                <ul class="row-list">
                  @for (version of versions(); track version.id) {
                    <li class="row">
                      <div class="row-body">
                        <span class="row-title">
                          Version {{ version.versionNumber }}
                          @if (version.running) {
                            <span class="mlp-status-badge mlp-status-badge--success">Running</span>
                          }
                        </span>
                        <span class="row-text">{{ version.publishedAt | date: 'medium' }} @if (version.publishedBy) { by {{ version.publishedBy }} }</span>
                        @if (version.note) {
                          <span class="row-text">{{ version.note }}</span>
                        }
                      </div>
                      <div class="row-actions">
                        <button pButton type="button" label="View" icon="pi pi-eye" class="p-button-sm p-button-text" (click)="viewVersion(version)"></button>
                        <button pButton type="button" label="Restore to draft" icon="pi pi-history" class="p-button-sm p-button-text" [disabled]="!!selectedVersion()" (click)="restore(version)"></button>
                      </div>
                    </li>
                  }
                </ul>
                @if (selectedVersion(); as selected) {
                  <div class="version-view">
                    <div class="version-view-head">
                      <h3 class="panel-title">Version {{ selected.version.versionNumber }} prompt</h3>
                      <button pButton type="button" label="Close" class="p-button-sm p-button-text" (click)="closeVersion()"></button>
                    </div>
                    <pre class="prompt-preview mono">{{ selected.renderedPrompt }}</pre>
                  </div>
                }
              </section>
            }
          }
        }
      </div>
    </div>
  `,
  styles: [
    `
      .mlp-status-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 1.5rem;
        padding: 0.2rem 0.6rem;
        border-radius: 9999px;
        background: rgba(14, 165, 233, 0.15);
        color: var(--color-text-on-dark);
        border: 1px solid rgba(14, 165, 233, 0.35);
        font-size: 0.7rem;
        font-weight: 600;
      }

      .mlp-status-badge--secondary {
        background: rgba(148, 163, 184, 0.15);
        border-color: rgba(148, 163, 184, 0.36);
      }

      .mlp-status-badge--warning {
        background: rgba(245, 158, 11, 0.16);
        border-color: rgba(245, 158, 11, 0.4);
        color: var(--color-warning-text);
      }

      .mlp-status-badge--success {
        background: rgba(34, 197, 94, 0.15);
        border-color: rgba(34, 197, 94, 0.35);
        color: var(--color-success-text);
      }
    `
  ],
  styleUrls: ['./ml-prompt-shared.css']
})
export class MlGenerationPromptsComponent implements OnInit {
  private readonly service = inject(MlGenerationPromptService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly family = signal<GenerationFamily>('CAREER_PATHWAY');
  readonly config = signal<GenerationPromptConfig | null>(null);
  readonly title = computed(() => GENERATION_FAMILY_LABELS[this.family()] ?? 'Generation Prompt');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly publishing = signal(false);
  readonly errors = signal<string[]>([]);
  readonly successMessage = signal<string | null>(null);
  readonly tab = signal<GenerationTab>('prompt');
  readonly tabs: { id: GenerationTab; label: string }[] = [
    { id: 'prompt', label: 'Prompt text' },
    { id: 'preview', label: 'Preview' },
    { id: 'versions', label: 'Versions' }
  ];
  readonly form = this.fb.group({
    instructions: this.fb.nonNullable.control('', [Validators.required])
  });
  readonly preview = signal<GenerationPromptPreview | null>(null);
  readonly versions = signal<GenerationPromptVersionSummary[]>([]);
  readonly selectedVersion = signal<GenerationPromptVersionDetail | null>(null);

  ngOnInit(): void {
    const routeFamily: unknown = this.route.snapshot.data['family'];
    const allowedFamilies: GenerationFamily[] = ['CAREER_PATHWAY', 'KNOWLEDGE_FRESHNESS', 'SKILLS_VERIFICATION', 'INQUIRY_EMAIL', 'ACTION_EMAIL', 'OUTBOUND_EMAIL'];
    if (typeof routeFamily === 'string' && allowedFamilies.includes(routeFamily as GenerationFamily)) {
      this.family.set(routeFamily as GenerationFamily);
    }
    this.loadConfig();
  }

  selectTab(tab: GenerationTab): void {
    this.tab.set(tab);
    if (tab === 'preview') {
      this.loadPreview();
    } else if (tab === 'versions') {
      this.loadVersions();
    }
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
        this.config.set(config);
        this.form.patchValue({ instructions: config.instructions });
        this.loading.set(false);
        this.successMessage.set(null);
        this.loadPreview();
        this.loadVersions();
      },
      error: () => {
        this.loading.set(false);
        this.errors.set(['Could not load generation configuration.']);
      }
    });
  }

  loadPreview(): void {
    this.service.getPreview(this.family()).subscribe({
      next: preview => this.preview.set(preview),
      error: () => this.preview.set(null)
    });
  }

  loadVersions(): void {
    this.service.getVersions(this.family()).subscribe({
      next: versions => this.versions.set(versions),
      error: () => this.versions.set([])
    });
  }

  viewVersion(version: GenerationPromptVersionSummary): void {
    this.service.getVersion(this.family(), version.versionNumber).subscribe({
      next: detail => this.selectedVersion.set(detail),
      error: () => this.selectedVersion.set(null)
    });
  }

  closeVersion(): void {
    this.selectedVersion.set(null);
  }

  restore(version: GenerationPromptVersionSummary): void {
    this.service.restoreToDraft(this.family(), version.versionNumber).subscribe({
      next: config => {
        this.config.set(config);
        this.form.patchValue({ instructions: config.instructions });
        this.successMessage.set(`Version ${version.versionNumber} copied into the draft. Review it and publish to use it.`);
        this.loadPreview();
        this.loadVersions();
      },
      error: () => this.errors.set(['Could not restore that version.'])
    });
  }

  saveDraft(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errors.set([]);
    this.service.saveDraft(this.family(), {
      instructions: this.form.getRawValue().instructions,
      categories: this.config()?.categories ?? []
    }).subscribe({
      next: config => {
        this.config.set(config);
        this.form.patchValue({ instructions: config.instructions });
        this.saving.set(false);
        this.successMessage.set('Draft saved. Publish it when it is ready to use.');
        this.loadPreview();
      },
      error: () => {
        this.saving.set(false);
        this.errors.set(['Could not save the generation draft.']);
      }
    });
  }

  publish(): void {
    this.publishing.set(true);
    this.errors.set([]);
    this.service.publish(this.family(), { note: 'Published from admin' }).subscribe({
      next: config => {
        this.config.set(config);
        this.publishing.set(false);
        this.successMessage.set('Generation prompt published. Restart the API for the running version to update.');
        this.loadVersions();
      },
      error: () => {
        this.publishing.set(false);
        this.errors.set(['Could not publish the generation prompts.']);
      }
    });
  }

  canPublish(): boolean {
    const current = this.config();
    return !!current && !this.loading() && !this.form.invalid && current.unpublishedChanges && current.validationErrors.length === 0;
  }
}
