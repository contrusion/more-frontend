import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { FileUploadHandlerEvent, FileUploadModule } from 'primeng/fileupload';
import { JobSpecAnalysis, JobSpecFit, JobSpecScanReassessment, JobSpecScanSummary } from '../../../interactions/models/job-spec-analysis.model';
import { JobSpecAnalysisService } from '../../../interactions/services/job-spec-analysis.service';
import { GoalService } from '../services/goal.service';
import { CareerGrowthStateService } from '../services/career-growth-state.service';
import { CreateGoalRequest, GoalCategory } from '../models/goal.model';

interface ComparisonWeakPoint {
  key: string;
  requirement: string;
  suggestedAction: string;
  occurrenceCount: number;
  scanLabels: string[];
}

interface ScanComparisonResult {
  firstScanId: string;
  secondScanId: string;
  firstLabel: string;
  secondLabel: string;
  firstFit: JobSpecFit;
  secondFit: JobSpecFit;
  recurringWeakPoints: ComparisonWeakPoint[];
}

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

      @if (isLoading) {
        <div class="status-block" role="status">Loading your latest job-spec scans…</div>
      }

      @if (!isLoading && errorMessage) {
        <div class="status-block error" role="alert">
          <span>{{ errorMessage }}</span>
          <button type="button" class="ghost-button" (click)="refresh()">Retry</button>
        </div>
      }

      @if (!isLoading && !errorMessage && scans.length > 0) {
        <div class="scan-history">
          <div class="scan-history__top">
            <h4>Recent scans</h4>
            <div class="scan-history__controls">
              <button
                type="button"
                class="scan-action"
                (click)="compareSelectedScans()"
                [disabled]="!canCompareSelectedScans() || isComparing"
              >
                {{ isComparing ? 'Comparing…' : 'Compare selected scans' }}
              </button>
              <button
                type="button"
                class="scan-action"
                (click)="clearScanSelection()"
                [disabled]="selectedScanIds.size === 0"
              >
                Clear selection
              </button>
              <div class="scan-legend" aria-label="Scan status legend">
                <span class="scan-legend__item"><span class="scan-status scan-status--done">Done</span></span>
                <span class="scan-legend__item"><span class="scan-status scan-status--pending">Pending</span></span>
                <span class="scan-legend__item"><span class="scan-status scan-status--failed">Failed</span></span>
              </div>
            </div>
          </div>
          <p class="scan-selection-hint" role="status">{{ getScanSelectionHint() }}</p>
          <div class="scan-history__table-wrap">
            <table class="scan-history__table" aria-label="Recent job-spec scans">
              <thead>
                <tr>
                  <th scope="col">Compare</th>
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
                      <input
                        type="checkbox"
                        class="scan-compare-checkbox"
                        [checked]="isScanSelected(scan.id)"
                        [disabled]="scan.status !== 'DONE' || (!isScanSelected(scan.id) && selectedScanIds.size >= 2)"
                        (change)="onScanSelectionChange(scan.id, $event)"
                        [attr.aria-label]="'Select scan ' + scan.id + ' for comparison'"
                      />
                    </td>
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

          @if (comparisonErrorMessage) {
            <div class="status-block error" role="alert">{{ comparisonErrorMessage }}</div>
          }

          @if (comparisonResult) {
            <section class="scan-comparison" aria-label="Role fit comparison">
              <div class="scan-comparison__header">
                <h5>Role target comparison</h5>
                <span>{{ comparisonResult.firstLabel }} vs {{ comparisonResult.secondLabel }}</span>
              </div>
              <div class="scan-comparison__metrics">
                <div class="scan-comparison__metric-card">
                  <strong>{{ comparisonResult.firstLabel }}</strong>
                  <span>Strong {{ comparisonResult.firstFit.verdict.strong }}</span>
                  <span>Missing {{ comparisonResult.firstFit.verdict.missing }}</span>
                </div>
                <div class="scan-comparison__metric-card">
                  <strong>{{ comparisonResult.secondLabel }}</strong>
                  <span>Strong {{ comparisonResult.secondFit.verdict.strong }}</span>
                  <span>Missing {{ comparisonResult.secondFit.verdict.missing }}</span>
                </div>
              </div>

              <div class="scan-comparison__focus">
                <h6>Recurring weak points</h6>
                @if (comparisonResult.recurringWeakPoints.length === 0) {
                  <p>No recurring weak points across the selected scans.</p>
                } @else {
                  <ul>
                    @for (item of comparisonResult.recurringWeakPoints; track item.key) {
                      <li>
                        <div>
                          <strong>{{ item.requirement }}</strong>
                          <p>{{ item.suggestedAction }}</p>
                          <small>Found in {{ item.occurrenceCount }} scans: {{ item.scanLabels.join(', ') }}</small>
                        </div>
                      </li>
                    }
                  </ul>
                  <button
                    type="button"
                    class="primary-button"
                    (click)="acceptComparisonGrowthPlan()"
                    [disabled]="isSavingGrowthPlan"
                  >
                    {{ isSavingGrowthPlan ? 'Creating plan…' : 'Create focus plan from recurring gaps' }}
                  </button>
                }
              </div>
            </section>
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

              <div class="growth-plan" aria-live="polite">
                @if (planDecision === 'accepted') {
                  <div class="status-block status-block--success">
                    {{ planDecisionMessage || 'Growth plan accepted. Your active Goals queue has been created and the next milestones are ready to work through.' }}
                  </div>
                } @else if (planDecision === 'declined') {
                  <div class="status-block status-block--info">
                    {{ planDecisionMessage || 'Growth plan declined. The fit review remains available for later, and no active improvement queue was forced onto your profile.' }}
                  </div>
                } @else {
                  <div class="growth-plan__summary">
                    <p>Turn the top gaps into an active improvement queue and start the next role-growth plan.</p>
                    <div class="growth-plan__actions">
                      <button type="button" class="primary-button" (click)="acceptGrowthPlan()" [disabled]="isSavingGrowthPlan">
                        {{ isSavingGrowthPlan ? 'Creating plan…' : 'Accept growth plan' }}
                      </button>
                      <button type="button" class="ghost-button" (click)="declineGrowthPlan()">Decline plan</button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      } @else if (!isLoading && !errorMessage) {
        <div class="empty-state" aria-live="polite">
          <h4>No scans yet</h4>
          <p>Upload your first job spec to start role-fit tracking and recurring weak-point comparisons.</p>
          <ul>
            <li>Upload a PDF, DOCX, or TXT job spec.</li>
            <li>Review fit and reassess as your Living CV improves.</li>
            <li>Compare two scans to rank recurring weak points and create a focused plan.</li>
          </ul>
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
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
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

      .status-block--success {
        border-color: color-mix(in srgb, var(--color-success-text) 24%, var(--color-border-subtle));
        color: var(--color-success-text);
        background: color-mix(in srgb, var(--color-success-bg) 58%, var(--color-surface));
      }

      .growth-plan {
        margin-top: 0.9rem;
        padding-top: 0.8rem;
        border-top: 1px solid var(--color-border-subtle);
      }

      .growth-plan__summary {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .growth-plan__summary p {
        margin: 0;
        color: var(--color-text-secondary);
      }

      .growth-plan__actions {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        flex-wrap: wrap;
      }

      .empty-state {
        text-align: center;
        color: var(--color-text-secondary);
      }

      .empty-state h4 {
        margin: 0 0 0.4rem;
        color: var(--color-text-primary);
        font-size: 0.95rem;
      }

      .empty-state ul {
        margin: 0.65rem auto 0;
        padding-left: 1rem;
        max-width: 32rem;
        text-align: left;
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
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

      .scan-history__controls {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
      }

      .scan-history h4 {
        margin: 0;
        font-size: 0.95rem;
        color: var(--color-text-primary);
      }

      .scan-selection-hint {
        margin: 0;
        color: var(--color-text-muted);
        font-size: 0.8rem;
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

      .scan-compare-checkbox {
        width: 1rem;
        height: 1rem;
        accent-color: var(--color-accent);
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

      .scan-comparison {
        margin-top: 0.8rem;
        background: var(--color-surface);
        border: 1px solid var(--color-border-subtle);
        border-radius: 12px;
        padding: 0.85rem;
        box-shadow: var(--elevation-soft);
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
      }

      .scan-comparison__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .scan-comparison__header h5 {
        margin: 0;
        font-size: 0.9rem;
        color: var(--color-text-primary);
      }

      .scan-comparison__header span {
        color: var(--color-text-muted);
        font-size: 0.78rem;
      }

      .scan-comparison__metrics {
        display: grid;
        gap: 0.6rem;
        grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
      }

      .scan-comparison__metric-card {
        border: 1px solid var(--color-border-subtle);
        border-radius: 10px;
        padding: 0.65rem;
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        color: var(--color-text-secondary);
      }

      .scan-comparison__metric-card strong {
        color: var(--color-text-primary);
      }

      .scan-comparison__focus {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }

      .scan-comparison__focus h6 {
        margin: 0;
        color: var(--color-text-primary);
        font-size: 0.86rem;
      }

      .scan-comparison__focus p {
        margin: 0;
        color: var(--color-text-secondary);
      }

      .scan-comparison__focus ul {
        margin: 0;
        padding-left: 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }

      .scan-comparison__focus li {
        color: var(--color-text-secondary);
      }

      .scan-comparison__focus small {
        color: var(--color-text-muted);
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
  comparisonResult: ScanComparisonResult | null = null;
  comparisonErrorMessage = '';
  isComparing = false;
  planDecision: 'accepted' | 'declined' | null = null;
  planDecisionMessage = '';
  isSavingGrowthPlan = false;
  readonly selectedScanIds = new Set<string>();

  constructor(
    private readonly jobSpecAnalysisService: JobSpecAnalysisService,
    private readonly goalService: GoalService,
    private readonly careerGrowthStateService: CareerGrowthStateService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.restorePlanDecisionState();
    this.refresh();
  }

  get hasClosedPlanDecision(): boolean {
    return this.planDecision === 'accepted' || this.planDecision === 'declined';
  }

  refresh(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.reviewErrorMessage = '';
    this.comparisonErrorMessage = '';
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
    this.comparisonErrorMessage = '';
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
    this.comparisonErrorMessage = '';
    this.isReviewLoading = true;
    this.planDecision = null;
    this.planDecisionMessage = '';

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
    this.comparisonErrorMessage = '';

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
    this.comparisonErrorMessage = '';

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

  acceptGrowthPlan(): void {
    if (!this.reviewedFit || this.isSavingGrowthPlan || this.planDecision === 'accepted') {
      return;
    }

    const goals = this.buildGrowthPlanGoals(this.reviewedFit);
    this.isSavingGrowthPlan = true;
    this.reviewErrorMessage = '';
    this.planDecision = null;
    this.planDecisionMessage = '';

    forkJoin(goals.map(goal => this.goalService.createGoal(goal))).subscribe({
      next: () => {
        this.isSavingGrowthPlan = false;
        this.setPlanDecision('accepted', 'Growth plan accepted. Your active improvement queue is ready in Goals.');
        void this.router.navigate(['/career-development/goals']);
      },
      error: () => {
        this.isSavingGrowthPlan = false;
        this.reviewErrorMessage = 'The growth plan could not be saved. Please try again.';
      }
    });
  }

  declineGrowthPlan(): void {
    if (this.planDecision === 'declined') {
      return;
    }
    this.setPlanDecision('declined', 'Growth plan declined. The fit review stays available for later, and no active queue was forced onto your profile.');
  }

  toggleScanSelection(scanId: string, checked: boolean): void {
    if (checked) {
      if (this.selectedScanIds.size >= 2 && !this.selectedScanIds.has(scanId)) {
        return;
      }
      this.selectedScanIds.add(scanId);
    } else {
      this.selectedScanIds.delete(scanId);
    }

    this.comparisonErrorMessage = '';
    if (this.selectedScanIds.size < 2) {
      this.comparisonResult = null;
    }
  }

  onScanSelectionChange(scanId: string, event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.toggleScanSelection(scanId, target?.checked === true);
  }

  isScanSelected(scanId: string): boolean {
    return this.selectedScanIds.has(scanId);
  }

  canCompareSelectedScans(): boolean {
    return this.selectedScanIds.size === 2;
  }

  clearScanSelection(): void {
    this.selectedScanIds.clear();
    this.comparisonResult = null;
    this.comparisonErrorMessage = '';
  }

  getScanSelectionHint(): string {
    const selectedCount = this.selectedScanIds.size;
    if (selectedCount === 0) {
      return 'Select two completed scans to compare recurring weak points.';
    }

    if (selectedCount === 1) {
      return 'Select one more completed scan to enable comparison.';
    }

    return 'Two scans selected. Run comparison to rank recurring weak points.';
  }

  compareSelectedScans(): void {
    if (!this.canCompareSelectedScans()) {
      return;
    }

    const [firstScanId, secondScanId] = [...this.selectedScanIds];
    this.isComparing = true;
    this.comparisonErrorMessage = '';
    this.reviewErrorMessage = '';

    forkJoin([
      this.jobSpecAnalysisService.getFitForCandidateScan(firstScanId),
      this.jobSpecAnalysisService.getFitForCandidateScan(secondScanId),
    ]).subscribe({
      next: ([first, second]) => {
        this.isComparing = false;
        this.comparisonResult = this.buildComparisonResult(firstScanId, secondScanId, first.fit, second.fit);
      },
      error: () => {
        this.isComparing = false;
        this.comparisonErrorMessage = 'Could not compare the selected scans. Please try again.';
      }
    });
  }

  acceptComparisonGrowthPlan(): void {
    if (!this.comparisonResult || this.comparisonResult.recurringWeakPoints.length === 0 || this.isSavingGrowthPlan) {
      return;
    }

    const goals = this.comparisonResult.recurringWeakPoints.slice(0, 3).map((item, index) => ({
      title: item.requirement.length > 40 ? `Strengthen ${item.requirement}` : `Strengthen ${item.requirement} gap`,
      description: item.suggestedAction,
      category: GoalCategory.SKILL,
      targetDate: this.nextTargetDate(index),
      isPublic: false,
    } satisfies CreateGoalRequest));

    this.isSavingGrowthPlan = true;
    this.comparisonErrorMessage = '';

    forkJoin(goals.map(goal => this.goalService.createGoal(goal))).subscribe({
      next: () => {
        this.isSavingGrowthPlan = false;
        this.setPlanDecision('accepted', 'Comparison plan accepted. Your recurring weak points are now in your active Goals queue.');
        void this.router.navigate(['/career-development/goals']);
      },
      error: () => {
        this.isSavingGrowthPlan = false;
        this.comparisonErrorMessage = 'The comparison plan could not be saved. Please try again.';
      }
    });
  }

  private restorePlanDecisionState(): void {
    this.careerGrowthStateService.getPlanDecisionFromServer().subscribe({
      next: (decision) => {
        if (!decision) {
          const storedDecision = this.careerGrowthStateService.getPlanDecision();
          if (!storedDecision) {
            return;
          }
          this.planDecision = storedDecision;
          this.planDecisionMessage = this.careerGrowthStateService.getDecisionMessage(storedDecision);
          return;
        }

        this.planDecision = decision;
        this.planDecisionMessage = this.careerGrowthStateService.getDecisionMessage(decision);
      },
      error: () => {
        const storedDecision = this.careerGrowthStateService.getPlanDecision();
        if (!storedDecision) {
          return;
        }

        this.planDecision = storedDecision;
        this.planDecisionMessage = this.careerGrowthStateService.getDecisionMessage(storedDecision);
      }
    });
  }

  private setPlanDecision(decision: 'accepted' | 'declined', message: string): void {
    this.planDecision = decision;
    this.planDecisionMessage = message;
    this.careerGrowthStateService.setPlanDecision(decision, message);
  }

  private buildGrowthPlanGoals(fit: JobSpecFit): CreateGoalRequest[] {
    const gaps = fit.gaps.length > 0 ? fit.gaps.slice(0, 3) : [{ requirement: 'Target-role readiness', explanation: fit.verdict.summary, suggestedAction: 'Build a role-focused improvement plan.' }];

    return gaps.map((gap, index) => ({
      title: gap.requirement.length > 40 ? `Strengthen ${gap.requirement}` : `Strengthen ${gap.requirement} gap`,
      description: gap.explanation || gap.suggestedAction,
      category: GoalCategory.SKILL,
      targetDate: this.nextTargetDate(index),
      isPublic: false,
    }));
  }

  private nextTargetDate(weeksAhead: number): string {
    const date = new Date();
    date.setDate(date.getDate() + 21 + (weeksAhead * 14));
    return date.toISOString().slice(0, 10);
  }

  private applyReassessment(scan: JobSpecScanSummary, response: JobSpecScanReassessment): void {
    this.reviewingScanId = scan.id;
    this.reviewedFit = response.current;
    this.reviewAssessedAt = response.assessedAt;
    this.planDecision = null;
    this.planDecisionMessage = '';
    this.reassessmentSummary = this.buildReassessmentSummary(response.previous, response.current);
  }

  private buildComparisonResult(firstScanId: string, secondScanId: string, firstFit: JobSpecFit, secondFit: JobSpecFit): ScanComparisonResult {
    const firstLabel = this.getScanLabel(firstScanId);
    const secondLabel = this.getScanLabel(secondScanId);
    const weakPointMap = new Map<string, ComparisonWeakPoint>();

    const registerGaps = (gaps: JobSpecFit['gaps'], label: string): void => {
      gaps.forEach(gap => {
        const key = this.normalizeRequirement(gap.requirement);
        const existing = weakPointMap.get(key);
        if (!existing) {
          weakPointMap.set(key, {
            key,
            requirement: gap.requirement,
            suggestedAction: gap.suggestedAction,
            occurrenceCount: 1,
            scanLabels: [label],
          });
          return;
        }

        existing.occurrenceCount += 1;
        if (!existing.scanLabels.includes(label)) {
          existing.scanLabels.push(label);
        }
      });
    };

    registerGaps(firstFit.gaps, firstLabel);
    registerGaps(secondFit.gaps, secondLabel);

    const recurringWeakPoints = [...weakPointMap.values()]
      .filter(item => item.scanLabels.length > 1)
      .sort((a, b) => b.occurrenceCount - a.occurrenceCount || a.requirement.localeCompare(b.requirement));

    return {
      firstScanId,
      secondScanId,
      firstLabel,
      secondLabel,
      firstFit,
      secondFit,
      recurringWeakPoints,
    };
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
        const validScanIds = new Set(scans.map(scan => scan.id));
        [...this.selectedScanIds].forEach(scanId => {
          if (!validScanIds.has(scanId)) {
            this.selectedScanIds.delete(scanId);
          }
        });
      },
      error: () => {
        this.scans = [];
        this.selectedScanIds.clear();
      }
    });
  }

  private getScanLabel(scanId: string): string {
    const scan = this.scans.find(item => item.id === scanId);
    if (!scan) {
      return 'Scan';
    }

    const scope = this.scopeLabel(scan);
    const datePart = new Date(scan.updatedAt).toLocaleDateString();
    return `${scope} ${datePart}`;
  }

  private normalizeRequirement(requirement: string): string {
    return requirement.trim().toLowerCase();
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
