import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';
import { CareerPathwayTemplate } from '../models/career-pathway.model';
import { CareerPathwayService } from '../services/career-pathway.service';

@Component({
  selector: 'app-career-pathway-library',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './career-pathway-library.component.html',
  styleUrls: ['./career-pathway-library.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CareerPathwayLibraryComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(CareerPathwayService);

  readonly templates = signal<CareerPathwayTemplate[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly togglingId = signal<string | null>(null);

  readonly subscribedCount = computed(() => this.templates().filter(template => template.isSubscribed).length);

  ngOnInit(): void {
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service.getPublicTemplates()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.error.set('We could not load the current pathway library. Please try again in a moment.');
          return of([] as CareerPathwayTemplate[]);
        }),
        finalize(() => this.loading.set(false))
      )
      .subscribe((templates) => {
        this.templates.set(templates);
      });
  }

  toggleSubscription(template: CareerPathwayTemplate): void {
    const nextSubscribed = !template.isSubscribed;
    this.togglingId.set(template.id);

    this.service.toggleSubscription(template.id, nextSubscribed)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.error.set('Your subscription update did not save. Please retry.');
          return of(null);
        })
      )
      .subscribe((updatedTemplate) => {
        if (!updatedTemplate) {
          this.togglingId.set(null);
          return;
        }

        this.templates.update((items) => items.map((item) => item.id === updatedTemplate.id ? updatedTemplate : item));
        this.togglingId.set(null);
      });
  }

  formatDate(value: string | null): string {
    if (!value) {
      return 'Recently added';
    }

    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}
