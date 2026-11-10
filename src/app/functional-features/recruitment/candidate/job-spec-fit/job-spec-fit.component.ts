import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FileUploadHandlerEvent, FileUploadModule } from 'primeng/fileupload';
import { JobSpecAnalysis, JobSpecFit, JobSpecScanReassessment, JobSpecScanSummary } from '../../../interactions/models/job-spec-analysis.model';
import { JobSpecAnalysisService } from '../../../interactions/services/job-spec-analysis.service';

@Component({
  selector: 'app-job-spec-fit',
  standalone: true,
  imports: [CommonModule, FileUploadModule],
  template: `
    <section class="job-spec-fit-inline">
      <div class="job-spec-fit-inline__header">
        <div class="job-spec-fit-inline__heading">
          <span class="job-spec-fit-inline__eyebrow">Role fit assessment</span>
          <p>Compare a job description against your Living CV.</p>
        </div>

        <div class="job-spec-fit-inline__actions">
          <p-fileupload
            mode="basic"
            name="jobSpec"
            accept=".pdf,.docx,.txt"
            [maxFileSize]="10485760"
            [auto]="true"
            [customUpload]="true"
            [disabled]="isUploading"
            chooseLabel="Choose job spec"
            (uploadHandler)="uploadFromPicker($event)"
          />
        </div>
      </div>

      @if (scans.length > 0) {
        <div class="scan-history">
          <div class="scan-history__top">
            <h4>Recent scans</h4>
            <div class="scan-legend" aria-label="Scan status legend">
              <span class="scan-legend__item"><span class="scan-status scan-status--done">Done</span></span>
              <span class="scan-legend__item"><span class="scan-status scan-status--pending">Pending</span></span>
              <span class="scan-legend__item"><span class="scan-status scan-status--failed">Failed</span></span>
            </div>
          </div>
          <div class="scan-history__table-wrap">
            <table class="scan-history__table" aria-label="Recent job-spec scans">
              <thead>
                <tr>
                  <th scope="col">Scope</th>
                  <th scope="col">Status</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (scan of scans; track trackScan($index, scan)) {
                  <tr>
                    <td>
                      <div class="scope-cell">
                        <span class="scope-chip" [class.scope-chip--interaction]="scan.scopeType === 'INTERACTION'" [class.scope-chip--standalone]="scan.scopeType !== 'INTERACTION'">
                          {{ scopeLabel(scan) }}
                        </span>
                        @if (scan.interactionId) {
                          <span class="scope-meta">{{ scan.interactionId }}</span>
                        }
                      </div>
                    </td>
                    <td>
                      <span class="scan-status" [class.scan-status--done]="scan.status === 'DONE'" [class.scan-status--pending]="scan.status === 'PENDING'" [class.scan-status--failed]="scan.status === 'FAILED'">
                        {{ formatStatus(scan) }}
                      </span>
                    </td>
                    <td>{{ scan.updatedAt | date: 'medium' }}</td>
                    <td>
                      <div class="scan-actions">
                        <button type="button" class="scan-action" (click)="reviewScan(scan)" [disabled]="isReviewLoading || scan.status !== 'DONE'">Review fit</button>
                        <button type="button" class="scan-action" (click)="reassessFromScan(scan)" [disabled]="isReassessingScanId === scan.id || scan.status !== 'DONE'">
                          {{ isReassessingScanId === scan.id ? 'Reassessing…' : 'Reassess' }}
                        </button>
                        @if (isStandaloneScan(scan)) {
                          <button type="button" class="scan-action scan-action--danger" (click)="deleteFromScan(scan)" [disabled]="isDeletingScanId === scan.id">
                            {{ isDeletingScanId === scan.id ? 'Deleting…' : 'Delete' }}
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (reviewErrorMessage) {
            <div class="status-block error" role="alert">{{ reviewErrorMessage }}</div>
          }

          @if (reviewingScanId && reviewedFit) {
            <div class="scan-review" role="region" aria-label="Scan fit review">
              <div class="scan-review__header">
                <h5>Fit review</h5>
                <span class="scan-review__meta">
                  @if (reviewAssessedAt) {
                    Assessed {{ reviewAssessedAt | date: 'medium' }}
                  } @else {
                    Live profile comparison
                  }
                </span>
              </div>
              <p class="scan-review__summary">{{ reviewedFit.verdict.summary }}</p>
              <div class="scan-review__metrics">
                <span>Strong: {{ reviewedFit.verdict.strong }}</span>
                <span>Partial: {{ reviewedFit.verdict.partial }}</span>
                <span>Missing: {{ reviewedFit.verdict.missing }}</span>
              </div>
              @if (reviewedFit.gaps.length > 0) {
                <ul class="scan-review__gaps">
                  @for (gap of reviewedFit.gaps.slice(0, 3); track gap.factId) {
                    <li>
                      <strong>{{ gap.requirement }}:</strong>
                      <span>{{ gap.explanation }}</span>
                    </li>
                  }
                </ul>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .job-spec-fit-inline {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .job-spec-fit-inline__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding-top: 0.25rem;
      }

      .job-spec-fit-inline__heading {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      .job-spec-fit-inline__eyebrow {
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--color-accent);
      }

      .job-spec-fit-inline__heading p {
        margin: 0;
        color: var(--color-text-secondary);
      }

      .job-spec-fit-inline__actions,
      .job-spec-fit-inline__brief-actions {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
      }

      :host ::ng-deep .job-spec-fit-inline .p-fileupload .p-button {
        border: 1px solid transparent;
        border-radius: 999px;
        padding: 0.68rem 1rem;
        font-size: 0.9rem;
        font-weight: 600;
        line-height: 1.2;
        background: linear-gradient(135deg, var(--color-accent), var(--color-accent-hover));
        color: var(--color-text-on-dark);
      }

      :host ::ng-deep .job-spec-fit-inline .p-fileupload .p-button:hover {
        background: linear-gradient(135deg, var(--color-accent-hover), var(--color-accent));
      }

      :host ::ng-deep .job-spec-fit-inline .p-fileupload .p-button:focus-visible {
        outline: 2px solid color-mix(in srgb, var(--color-accent) 70%, white);
        outline-offset: 2px;
      }

      :host ::ng-deep .job-spec-fit-inline .p-fileupload .p-button:disabled,
      :host ::ng-deep .job-spec-fit-inline .p-fileupload .p-button.p-disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .primary-button,
      .secondary-button,
      .ghost-button {
        border: 1px solid transparent;
        border-radius: 999px;
        padding: 0.68rem 1rem;
        font-size: 0.9rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
      }

      .primary-button {
        background: linear-gradient(135deg, var(--color-accent), var(--color-accent-hover));
        color: var(--color-text-on-dark);
      }

      .secondary-button {
        border-color: color-mix(in srgb, var(--color-accent) 38%, var(--color-border-subtle));
        background: color-mix(in srgb, var(--color-accent) 10%, var(--color-surface));
        color: var(--color-text-primary);
      }

      .ghost-button {
        border-color: var(--color-border-subtle);
        background: transparent;
        color: var(--color-text-secondary);
      }

      .primary-button:disabled,
      .secondary-button:disabled,
      .ghost-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .status-block,
      .empty-state {
        background: var(--color-surface);
        border: 1px solid var(--color-border-subtle);
        border-radius: 14px;
        padding: 0.9rem 1rem;
        box-shadow: var(--elevation-soft);
      }

      .status-block {
        color: var(--color-text-secondary);
      }

      .status-block.error {
        border-color: color-mix(in srgb, var(--color-danger-text) 26%, var(--color-border-subtle));
        color: var(--color-danger-text);
        background: var(--color-danger-bg);
      }

      .status-block--info {
        border-color: color-mix(in srgb, var(--color-info-text) 24%, var(--color-border-subtle));
        color: var(--color-info-text);
        background: color-mix(in srgb, var(--color-info-bg) 58%, var(--color-surface));
      }

      .empty-state {
        text-align: center;
        color: var(--color-text-secondary);
      }

      .scan-history {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .scan-history__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
      }

      .scan-history h4 {
        margin: 0;
        font-size: 0.95rem;
        color: var(--color-text-primary);
      }

      .scan-history__table-wrap {
        border: 1px solid var(--color-border-subtle);
        border-radius: 12px;
        overflow: hidden;
        background: var(--color-surface);
        box-shadow: var(--elevation-soft);
      }

      .scan-history__table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.85rem;
      }

      .scan-history__table th,
      .scan-history__table td {
        text-align: left;
        padding: 0.6rem 0.75rem;
        border-bottom: 1px solid var(--color-border-subtle);
      }

      .scan-history__table tbody tr:last-child td {
        border-bottom: none;
      }

      .scan-history__table th {
        color: var(--color-text-muted);
        font-weight: 600;
      }

      .scan-status {
        border: 1px solid transparent;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        padding: 0.2rem 0.55rem;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.02em;
      }

      .scan-status--done {
        color: var(--color-success-text);
        background: color-mix(in srgb, var(--color-success-bg) 52%, var(--color-surface));
        border-color: color-mix(in srgb, var(--color-success-text) 34%, var(--color-border-subtle));
      }

      .scan-status--pending {
        color: var(--color-warning-text);
        background: color-mix(in srgb, var(--color-warning-bg) 58%, var(--color-surface));
        border-color: color-mix(in srgb, var(--color-warning-text) 34%, var(--color-border-subtle));
      }

      .scan-status--failed {
        color: var(--color-danger-text);
        background: color-mix(in srgb, var(--color-danger-bg) 52%, var(--color-surface));
        border-color: color-mix(in srgb, var(--color-danger-text) 34%, var(--color-border-subtle));
      }

      .scan-legend {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        flex-wrap: wrap;
      }

      .scan-legend__item {
        display: inline-flex;
      }

      .scope-cell {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        flex-wrap: wrap;
      }

      .scope-chip {
        border: 1px solid var(--color-border-subtle);
        border-radius: 999px;
        padding: 0.2rem 0.55rem;
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        text-transform: uppercase;
      }

      .scope-chip--interaction {
        color: var(--color-accent);
        background: color-mix(in srgb, var(--color-accent) 14%, var(--color-surface));
        border-color: color-mix(in srgb, var(--color-accent) 30%, var(--color-border-subtle));
      }

      .scope-chip--standalone {
        color: var(--color-text-secondary);
        background: color-mix(in srgb, var(--color-border-subtle) 24%, var(--color-surface));
        border-color: color-mix(in srgb, var(--color-border-subtle) 76%, var(--color-text-muted));
      }

      .scope-meta {
        color: var(--color-text-muted);
        font-size: 0.76rem;
      }

      .scan-actions {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        flex-wrap: wrap;
      }

      .scan-action {
        border: 1px solid var(--color-border-subtle);
        border-radius: 999px;
        padding: 0.25rem 0.55rem;
        font-size: 0.74rem;
        font-weight: 600;
        background: var(--color-surface);
        color: var(--color-text-secondary);
        cursor: pointer;
      }

      .scan-action:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      .scan-action--danger {
        color: var(--color-danger-text);
        border-color: color-mix(in srgb, var(--color-danger-text) 28%, var(--color-border-subtle));
        background: color-mix(in srgb, var(--color-danger-bg) 48%, var(--color-surface));
      }

      .scan-review {
        margin-top: 0.8rem;
        background: var(--color-surface);
        border: 1px solid var(--color-border-subtle);
        border-radius: 12px;
        padding: 0.85rem;
        box-shadow: var(--elevation-soft);
      }

      .scan-review__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .scan-review__header h5 {
        margin: 0;
        font-size: 0.9rem;
        color: var(--color-text-primary);
      }

      .scan-review__meta {
        color: var(--color-text-muted);
        font-size: 0.75rem;
      }

      .scan-review__summary {
        margin: 0.45rem 0 0.6rem;
        color: var(--color-text-secondary);
      }

      .scan-review__metrics {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
        color: var(--color-text-secondary);
        font-size: 0.8rem;
        font-weight: 600;
      }

      .scan-review__gaps {
        margin: 0.65rem 0 0;
        padding-left: 1rem;
        color: var(--color-text-secondary);
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }

      .scan-review__gaps li {
        display: flex;
        align-items: baseline;
        gap: 0.35rem;
      }

      .empty-state p {
        margin: 0;
      }

      @media (max-width: 740px) {
        .job-spec-fit-inline__header {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    `
  ]
})
export class JobSpecFitComponent implements OnInit {
  analysis: JobSpecAnalysis | null = null;
  fit: JobSpecFit | null = null;
  scans: JobSpecScanSummary[] = [];
  isLoading = false;
  isUploading = false;
  isReviewLoading = false;
  isReassessingScanId: string | null = null;
  isDeletingScanId: string | null = null;
  errorMessage = '';
  reviewErrorMessage = '';
  reassessmentSummary = '';
  reviewingScanId: string | null = null;
  reviewedFit: JobSpecFit | null = null;
  reviewAssessedAt: string | null = null;

  constructor(private readonly jobSpecAnalysisService: JobSpecAnalysisService) {}

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.reviewErrorMessage = '';
    this.reassessmentSummary = '';
    this.loadScans();
    this.jobSpecAnalysisService.getCurrentForCandidate().subscribe({
      next: analysis => {
        this.analysis = analysis;
        this.isLoading = false;
        if (analysis?.result) {
          this.loadFit();
        } else {
          this.fit = null;
        }
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Job spec status could not be loaded. Please try again.';
      }
    });
  }

  uploadFromPicker(event: FileUploadHandlerEvent): void {
    const file = event.files[0];
    if (!file) {
      return;
    }
    this.upload(file);
  }

  upload(file: File): void {
    this.isUploading = true;
    this.errorMessage = '';
    this.reviewErrorMessage = '';
    this.reassessmentSummary = '';

    this.jobSpecAnalysisService.uploadForCandidate(file).subscribe({
      next: analysis => {
        this.analysis = analysis;
        this.isUploading = false;
        this.loadScans();
        if (analysis.status === 'DONE' && analysis.result) {
          this.loadFit();
        } else {
          this.fit = null;
        }
      },
      error: () => {
        this.isUploading = false;
        this.errorMessage = 'The file could not be uploaded. Please choose a valid PDF, DOCX, or TXT document.';
      }
    });
  }

  private loadFit(): void {
    this.jobSpecAnalysisService.getFitForCandidate().subscribe({
      next: fit => {
        this.fit = fit;
      },
      error: () => {
        this.fit = null;
      }
    });
  }

  reviewScan(scan: JobSpecScanSummary): void {
    if (scan.status !== 'DONE') {
      return;
    }

    this.reviewErrorMessage = '';
    this.isReviewLoading = true;

    this.jobSpecAnalysisService.getFitForCandidateScan(scan.id).subscribe({
      next: snapshot => {
        this.isReviewLoading = false;
        this.reviewingScanId = scan.id;
        this.reviewedFit = snapshot.fit;
        this.reviewAssessedAt = snapshot.assessedAt;
      },
      error: () => {
        this.isReviewLoading = false;
        this.reviewErrorMessage = 'Could not load fit review for this scan.';
      }
    });
  }

  reassessFromScan(scan: JobSpecScanSummary): void {
    if (scan.status !== 'DONE' || this.isReassessingScanId === scan.id) {
      return;
    }

    this.isReassessingScanId = scan.id;
    this.errorMessage = '';

    this.jobSpecAnalysisService.reassessCandidateScan(scan.id).subscribe({
      next: response => {
        this.isReassessingScanId = null;
        this.applyReassessment(scan, response);
      },
      error: () => {
        this.isReassessingScanId = null;
        this.errorMessage = 'Reassessment failed. Please try again.';
      }
    });
  }

  deleteFromScan(scan: JobSpecScanSummary): void {
    if (!this.isStandaloneScan(scan)) {
      return;
    }

    this.isDeletingScanId = scan.id;
    this.errorMessage = '';

    this.jobSpecAnalysisService.deleteCandidateScan(scan.id).subscribe({
      next: () => {
        this.isDeletingScanId = null;
        if (this.reviewingScanId === scan.id) {
          this.reviewingScanId = null;
          this.reviewedFit = null;
          this.reviewAssessedAt = null;
        }
        if (this.analysis?.id === scan.id) {
          this.analysis = null;
          this.fit = null;
          this.reassessmentSummary = '';
          this.loadScans();
          return;
        }
        this.loadScans();
      },
      error: () => {
        this.isDeletingScanId = null;
        this.errorMessage = 'Delete failed. Only standalone scans can be removed.';
      }
    });
  }

  isStandaloneScan(scan: JobSpecScanSummary): boolean {
    return scan.scopeType === 'CANDIDATE';
  }

  private applyReassessment(scan: JobSpecScanSummary, response: JobSpecScanReassessment): void {
    this.reviewingScanId = scan.id;
    this.reviewedFit = response.current;
    this.reviewAssessedAt = response.assessedAt;
    this.reassessmentSummary = this.buildReassessmentSummary(response.previous, response.current);
  }

  private buildReassessmentSummary(previous: JobSpecFit | null, current: JobSpecFit): string {
    if (!previous?.verdict) {
      return 'Assessment refreshed with your latest Living CV data.';
    }

    const strongDelta = current.verdict.strong - previous.verdict.strong;
    const missingDelta = current.verdict.missing - previous.verdict.missing;
    const parts: string[] = [];

    if (strongDelta !== 0) {
      parts.push(`${strongDelta > 0 ? '+' : ''}${strongDelta} required covered`);
    }
    if (missingDelta !== 0) {
      parts.push(`${missingDelta > 0 ? '+' : ''}${missingDelta} not found`);
    }

    if (parts.length === 0) {
      return 'Reassessment complete. No change since last assessment.';
    }

    return `Progress since last assessment: ${parts.join(', ')}.`;
  }

  private loadScans(): void {
    this.jobSpecAnalysisService.getScansForCandidate().subscribe({
      next: scans => {
        this.scans = scans;
      },
      error: () => {
        this.scans = [];
      }
    });
  }

  trackScan(index: number, scan: JobSpecScanSummary): string {
    return `${scan.id}-${index}`;
  }

  scopeLabel(scan: JobSpecScanSummary): string {
    return scan.scopeType === 'INTERACTION' ? 'Interaction' : 'Standalone';
  }

  formatStatus(scan: JobSpecScanSummary): string {
    if (scan.status !== 'FAILED' || !scan.failureReason) {
      return scan.status;
    }
    return `${scan.status} (${scan.failureReason})`;
  }
}
