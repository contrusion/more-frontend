import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, of } from 'rxjs';
import { environment } from '../../../../../environments/environment';

export type CareerGrowthPlanDecision = 'accepted' | 'declined';

interface CareerGrowthPlanDecisionApiResponse {
  id?: string;
  status?: 'ACCEPTED' | 'DECLINED';
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CareerGrowthStateService {
  private readonly storageKey = 'job-spec-fit-plan-decision';
  private readonly apiUrl = `${environment.apiUrl}/api/candidates/me/growth-plan-decision`;

  constructor(private readonly http: HttpClient) {}

  getPlanDecision(): CareerGrowthPlanDecision | null {
    try {
      const value = window.localStorage.getItem(this.storageKey);
      return value === 'accepted' || value === 'declined' ? value : null;
    } catch {
      return null;
    }
  }

  getPlanDecisionFromServer(): Observable<CareerGrowthPlanDecision | null> {
    return this.http.get<CareerGrowthPlanDecisionApiResponse | null>(this.apiUrl).pipe(
      map((response) => this.mapPersistedStatus(response?.status)),
      catchError(() => of(this.getPlanDecision()))
    );
  }

  setPlanDecision(decision: CareerGrowthPlanDecision, message: string): void {
    try {
      window.localStorage.setItem(this.storageKey, decision);
    } catch {
      // local storage is optional in restricted browser contexts
    }

    const payload = {
      status: decision.toUpperCase(),
      message,
    };

    this.http.put<CareerGrowthPlanDecisionApiResponse>(this.apiUrl, payload)
      .pipe(
        catchError(() => of(null))
      )
      .subscribe();
  }

  clearPlanDecision(): void {
    try {
      window.localStorage.removeItem(this.storageKey);
    } catch {
      // local storage is optional in restricted browser contexts
    }

    this.http.delete<void>(this.apiUrl)
      .pipe(
        catchError(() => of(null))
      )
      .subscribe();
  }

  getDecisionMessage(decision: CareerGrowthPlanDecision | null): string {
    if (decision === 'accepted') {
      return 'Role-fit plan accepted. Your active improvement queue is ready to work through.';
    }

    if (decision === 'declined') {
      return 'Role-fit plan declined. You can review the fit again at any time.';
    }

    return '';
  }

  private mapPersistedStatus(status: 'ACCEPTED' | 'DECLINED' | undefined): CareerGrowthPlanDecision | null {
    if (status === 'ACCEPTED') {
      return 'accepted';
    }

    if (status === 'DECLINED') {
      return 'declined';
    }

    return null;
  }
}
