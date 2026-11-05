import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, timer } from 'rxjs';
import { catchError, filter, switchMap, take, takeWhile } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { JobSpecAnalysis, JobSpecFactMatch, JobSpecFit } from '../models/job-spec-analysis.model';

@Injectable({ providedIn: 'root' })
export class JobSpecAnalysisService {
  private readonly apiUrl = `${environment.apiUrl}/api/v1/interactions`;

  constructor(private readonly http: HttpClient) {}

  upload(interactionId: string, file: File): Observable<JobSpecAnalysis> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    const headers = new HttpHeaders({ 'Idempotency-Key': crypto.randomUUID() });
    return this.http.post<JobSpecAnalysis>(`${this.apiUrl}/${interactionId}/job-spec`, formData, { headers });
  }

  getCurrent(interactionId: string): Observable<JobSpecAnalysis | null> {
    return this.http.get<JobSpecAnalysis>(`${this.apiUrl}/${interactionId}/job-spec`).pipe(
      catchError((error: unknown) => {
        if (this.isNotFound(error)) {
          return of(null);
        }
        throw error;
      })
    );
  }

  getFit(interactionId: string): Observable<JobSpecFit> {
    return this.http.get<JobSpecFit>(`${this.apiUrl}/${interactionId}/job-spec/fit`);
  }

  updateFact(interactionId: string, factId: string, action: 'EDIT' | 'REMOVE', value?: string): Observable<JobSpecFit> {
    return this.http.patch<JobSpecFit>(`${this.apiUrl}/${interactionId}/job-spec/facts/${encodeURIComponent(factId)}`, {
      action,
      value
    });
  }

  addFact(interactionId: string, category: string, value: string): Observable<JobSpecFit> {
    return this.http.post<JobSpecFit>(`${this.apiUrl}/${interactionId}/job-spec/facts`, { category, value });
  }

  confirmReview(interactionId: string): Observable<JobSpecFit> {
    return this.http.post<JobSpecFit>(`${this.apiUrl}/${interactionId}/job-spec/review`, {});
  }

  pollUntilSettled(interactionId: string): Observable<JobSpecAnalysis> {
    return timer(60_000, 60_000).pipe(
      switchMap(() => this.getCurrent(interactionId)),
      takeWhile(analysis => analysis?.status === 'PENDING', true),
      take(30),
      filter((analysis): analysis is JobSpecAnalysis => analysis !== null)
    );
  }

  remove(interactionId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${interactionId}/job-spec`);
  }

  private isNotFound(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
  }
}
