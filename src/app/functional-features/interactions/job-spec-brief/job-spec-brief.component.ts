import { ChangeDetectionStrategy, Component, computed, input, output, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Popover, PopoverModule } from 'primeng/popover';
import { JobSpecAnalysisResult, JobSpecFactMatch, JobSpecGap, JobSpecFitVerdict, JobSpecMatchStatus } from '../models/job-spec-analysis.model';
import { BriefItem, buildJobSpecBrief, summarizeRequirementCoverage } from '../utils/job-spec-brief.util';

export interface JobSpecFactAction {
  factId?: string;
  action: 'edit' | 'remove' | 'add' | 'confirm';
  category?: string;
  value?: string;
}

const RESPONSIBILITY_PREVIEW = 4;

const STATUS_ICONS: Record<JobSpecMatchStatus, string> = {
  strong: 'check_circle',
  partial: 'timelapse',
  missing: 'cancel',
  unknown: 'help_outline'
};

const STATUS_LABELS: Record<JobSpecMatchStatus, string> = {
  strong: 'Strong match',
  partial: 'Partial match',
  missing: 'Not found in your profile',
  unknown: 'Not checked yet'
};

/**
 * Presentational brief of an analysed job spec. It is fed only by the analysis result (which carries the
 * category metadata it was produced with), so categories added by an admin render without code changes.
 *
 * Profile-fit slots (filled by US-I12b, empty today): `matches` keyed by fact id adds a status to each requirement row and
 * profile evidence to its popover, `editable` shows edit/remove actions, and the `[briefVerdict]` content slot
 * sits in the header beside the coverage summary.
 */
@Component({
  selector: 'app-job-spec-brief',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, PopoverModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './job-spec-brief.component.html',
  styleUrls: ['./job-spec-brief.component.css']
})
export class JobSpecBriefComponent {
  readonly result = input.required<JobSpecAnalysisResult>();
  readonly matches = input<Record<string, JobSpecFactMatch>>({});
  readonly editable = input(false);
  readonly verdict = input<JobSpecFitVerdict | null>(null);
  readonly gaps = input<JobSpecGap[]>([]);
  readonly interviewTips = input<string[]>([]);
  readonly reviewed = input(false);
  readonly factAction = output<JobSpecFactAction>();

  private readonly popover = viewChild.required(Popover);

  readonly brief = computed(() => buildJobSpecBrief(this.result()));
  readonly coverage = computed(() => summarizeRequirementCoverage(this.brief(), this.matches()));
  readonly hasFacts = computed(() => this.result().facts.length > 0);

  readonly selected = signal<BriefItem | null>(null);
  readonly selectedMatch = computed(() => {
    const item = this.selected();
    return item ? this.matches()[item.key] ?? null : null;
  });
  readonly addableCategories = computed(() => this.result().categories?.filter(category =>
    category.group === 'REQUIREMENTS' && category.requirementLevel !== 'NONE') ?? []);

  readonly showAllResponsibilities = signal(false);
  readonly profileFitModalOpen = signal(false);
  readonly editing = signal(false);
  readonly adding = signal(false);
  readonly editValue = signal('');
  readonly addValue = signal('');
  readonly addCategory = signal('');
  readonly visibleResponsibilities = computed(() => {
    const items = this.brief().responsibilities;
    return this.showAllResponsibilities() ? items : items.slice(0, RESPONSIBILITY_PREVIEW);
  });
  readonly hiddenResponsibilityCount = computed(() =>
    Math.max(0, this.brief().responsibilities.length - RESPONSIBILITY_PREVIEW));

  openEvidence(event: Event, item: BriefItem): void {
    this.selected.set(item);
    this.popover().toggle(event);
  }

  toggleResponsibilities(): void {
    this.showAllResponsibilities.update(value => !value);
  }

  openProfileFitModal(): void {
    this.profileFitModalOpen.set(true);
  }

  closeProfileFitModal(): void {
    this.profileFitModalOpen.set(false);
  }

  launchImprovementPlanPlaceholder(): void {
    // Placeholder CTA for US-I12f intentionally has no side effects in v1.
  }

  emitAction(action: JobSpecFactAction['action']): void {
    const item = this.selected();
    if (action === 'confirm') {
      this.factAction.emit({ action });
      return;
    }
    if (action === 'remove' && item?.fact.id) {
      this.factAction.emit({ factId: item.fact.id, action });
      this.popover().hide();
    }
  }

  startEditing(): void {
    if (this.selected()) {
      this.editValue.set(this.selected()?.fact.value ?? '');
      this.editing.set(true);
    }
  }

  saveEdit(event: Event): void {
    event.preventDefault();
    const item = this.selected();
    const value = this.editValue().trim();
    if (item?.fact.id && value) {
      this.factAction.emit({ factId: item.fact.id, action: 'edit', value });
      this.editing.set(false);
      this.popover().hide();
    }
  }

  startAdding(): void {
    const category = this.addableCategories()[0];
    this.addCategory.set(category?.key ?? '');
    this.addValue.set('');
    this.adding.set(true);
  }

  saveAdd(event: Event): void {
    event.preventDefault();
    const category = this.addCategory();
    const value = this.addValue().trim();
    if (category && value) {
      this.factAction.emit({ action: 'add', category, value });
      this.adding.set(false);
    }
  }

  cancelEdit(): void {
    this.editing.set(false);
  }

  cancelAdd(): void {
    this.adding.set(false);
  }

  updateEditValue(event: Event): void {
    this.editValue.set((event.target as HTMLInputElement).value);
  }

  updateAddValue(event: Event): void {
    this.addValue.set((event.target as HTMLInputElement).value);
  }

  updateAddCategory(event: Event): void {
    this.addCategory.set((event.target as HTMLSelectElement).value);
  }

  statusFor(item: BriefItem): JobSpecMatchStatus | null {
    return this.matches()[item.key]?.status ?? null;
  }

  statusIcon(status: JobSpecMatchStatus): string {
    return STATUS_ICONS[status];
  }

  statusLabel(status: JobSpecMatchStatus): string {
    return STATUS_LABELS[status];
  }

  requirementClasses(item: BriefItem): string[] {
    const classes: string[] = [];
    if (!item.fact.grounded) {
      classes.push('unverified');
    }
    return classes;
  }

  requirementLabel(item: BriefItem): string {
    const status = this.statusFor(item);
    const parts = [item.fact.value];
    if (status) {
      parts.push(STATUS_LABELS[status]);
    } else {
      parts.push('profile match not assessed');
    }
    if (!item.fact.grounded) {
      parts.push('not found in the document, verify this');
    }
    return parts.join(', ');
  }
}
