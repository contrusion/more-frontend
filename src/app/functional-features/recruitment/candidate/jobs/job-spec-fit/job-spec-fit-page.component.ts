import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { JobSpecFitComponent } from '../../job-spec-fit/job-spec-fit.component';

@Component({
  selector: 'app-job-spec-fit-page',
  standalone: true,
  imports: [CommonModule, JobSpecFitComponent],
  template: `
    <div class="job-spec-fit-page">
      <header class="job-spec-fit-page__hero">
        <div>
          <p class="job-spec-fit-page__eyebrow">Jobs</p>
          <h1>Role fit assessment</h1>
          <p>Compare a job description against your Living CV and review scan history in one place.</p>
        </div>
      </header>

      <section class="job-spec-fit-page__body">
        <app-job-spec-fit></app-job-spec-fit>
      </section>
    </div>
  `,
  styles: [`
    .job-spec-fit-page {
      min-height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--color-bg-page);
    }

    .job-spec-fit-page__hero {
      background: linear-gradient(135deg, var(--color-header-start) 0%, var(--color-header-mid) 50%, var(--color-header-end) 100%);
      color: var(--color-text-on-dark);
      padding: clamp(1rem, 2vw, 1.6rem) clamp(1rem, 2.2vw, 1.8rem);
      border-bottom-left-radius: 1rem;
      border-bottom-right-radius: 1rem;
      border-bottom: 1px solid color-mix(in srgb, var(--color-primary) 24%, transparent);
    }

    .job-spec-fit-page__eyebrow {
      margin: 0;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.9;
    }

    .job-spec-fit-page__hero h1 {
      margin: 0.35rem 0 0.45rem;
      font-size: clamp(1.2rem, 1.8vw, 1.7rem);
      line-height: 1.2;
    }

    .job-spec-fit-page__hero p {
      margin: 0;
      max-width: 42rem;
      color: color-mix(in srgb, var(--color-text-on-dark) 84%, transparent);
    }

    .job-spec-fit-page__body {
      padding: clamp(1rem, 2vw, 1.6rem);
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
  `]
})
export class JobSpecFitPageComponent {}
